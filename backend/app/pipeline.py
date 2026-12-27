import asyncio
import json
import re
from typing import TypedDict
from urllib.parse import urlsplit, urlunsplit

from langgraph.graph import END, START, StateGraph

from .config import MODES
from .providers import Plan, Report, Verdict


class State(TypedDict, total=False):
    query: str
    parent_query: str
    mode: str
    queries: list[str]
    searched: int
    iteration: int
    sources: list[dict]
    claims: list[dict]
    report: str
    graph: dict
    warnings: list[str]


def canonical(url: str) -> str:
    p = urlsplit(url)
    query = "&".join(x for x in p.query.split("&") if x and not x.startswith("utm_"))
    return urlunsplit((p.scheme.lower(), p.netloc.lower(), p.path.rstrip("/"), query, ""))


def clean_citations(text: str, sources: list[dict]) -> str:
    """Drop citation ids and URLs that do not belong to a collected source."""
    ids, urls = {x["id"] for x in sources}, {x["url"] for x in sources}

    def cite(m):
        return "".join(f"[{i}]" for i in re.findall(r"S\d+", m[0]) if i in ids)

    text = re.sub(r"\[\s*S\d+(?:\s*[,;]\s*S\d+)*\s*\]", cite, text)

    def link(m):
        return m[0] if canonical(m[0].rstrip(".,;")) in urls else ""

    return re.sub(r"https?://[^\s)\]>]+", link, text)


def evidence(sources: list[dict]) -> str:
    body = json.dumps([{k: s[k] for k in ("id", "title", "content")} for s in sources])
    return f"<sources>{body.replace('<', ' ')}</sources>"


def build_graph(providers, emit, usage: dict):
    def question(s: State) -> str:
        if parent := s.get("parent_query"):
            return f"{s['query']}\nThis follows an earlier question: {parent}"
        return s["query"]

    async def planner(s: State):
        await emit("agent.started", {"agent": "planner"})
        max_queries, _, iterations = MODES[s["mode"]]
        # keep part of the search budget for follow-up rounds
        n = (max_queries + 1) // 2 if iterations > 1 else max_queries
        plan = await providers.llm("planner", Plan, f"Write up to {n} web searches for: {question(s)}", usage)
        await emit("plan.created", {"queries": plan.queries[:n]})
        return {"queries": plan.queries[:n]}

    async def researcher(s: State):
        await emit("agent.started", {"agent": "researcher"})
        max_queries, max_sources, iterations = MODES[s["mode"]]
        rounds_left = iterations - s["iteration"]
        remaining = max_queries - s["searched"]
        allowance = remaining if rounds_left == 1 else (remaining + 1) // 2
        batch = s["queries"][:allowance]
        results = await asyncio.gather(*(providers.search(q) for q in batch), return_exceptions=True)
        warnings = list(s["warnings"])
        sources = list(s["sources"])
        seen = {x["url"] for x in sources} | {x["content"] for x in sources}
        found = []
        for q, r in zip(batch, results, strict=True):
            if isinstance(r, BaseException):
                warnings.append(f"Search failed: {q}")
            else:
                found += r
        # later rounds keep a share of the source budget free for follow-up evidence
        cap = max_sources if rounds_left == 1 else len(sources) + (max_sources - len(sources)) * 2 // 3
        for item in sorted(found, key=lambda x: x.get("score", 0), reverse=True):
            url = canonical(item.get("url") or "")
            content = (item.get("content") or "").replace("\x00", "")[:2000]
            if len(sources) >= cap or not url.startswith("http") or url in seen or content in seen:
                continue
            seen |= {url, content}
            source = {"id": f"S{len(sources) + 1}", "title": (item.get("title") or url).replace("\x00", ""),
                      "url": url, "content": content}
            sources.append(source)
            await emit("source.discovered", {k: source[k] for k in ("id", "title", "url")})
        if not sources:
            raise RuntimeError("No sources found")
        return {"sources": sources, "warnings": warnings, "searched": s["searched"] + len(batch),
                "iteration": s["iteration"] + 1}

    async def verifier(s: State):
        await emit("agent.started", {"agent": "verifier"})
        try:
            verdict = await providers.llm(
                "verifier", Verdict,
                f"Question: {question(s)}\nAssess the main claims. Suggest follow-up searches only if "
                f"evidence is lacking.\n{evidence(s['sources'])}", usage)
        except Exception as e:
            warning = f"Claims could not be verified ({type(e).__name__})"
            await emit("research.warning", {"message": warning})
            return {"queries": [], "warnings": [*s["warnings"], warning]}
        known = {x["id"] for x in s["sources"]}
        claims = []
        for c in verdict.claims:
            c.source_ids = [i for i in c.source_ids if i in known]
            if not c.source_ids:
                c.status = "insufficient_evidence"
            claims.append(c.model_dump())
            await emit("claim.assessed", {"id": f"C{len(claims)}", "round": s["iteration"], **claims[-1]})
        return {"claims": claims, "queries": verdict.follow_up_queries}

    def next_step(s: State):
        max_queries, _, iterations = MODES[s["mode"]]
        more = s["queries"] and s["iteration"] < iterations and s["searched"] < max_queries
        return "researcher" if more else "synthesizer"

    async def synthesizer(s: State):
        await emit("agent.started", {"agent": "synthesizer"})
        report = await providers.llm(
            "synthesizer", Report,
            f"Question: {question(s)}\nClaims: {json.dumps(s['claims'])}\nWarnings: {s['warnings']}\n"
            f"Write the report sections in Markdown with citations.\n{evidence(s['sources'])}", usage)
        parts = []
        for name, text in report.model_dump().items():
            text = clean_citations(text, s["sources"])
            parts.append(f"## {name.replace('_', ' ').capitalize()}\n\n{text}\n\n")
        refs = "\n".join(f"- [{x['id']}] {x['title']}: {x['url']}" for x in s["sources"])
        parts.append(f"## References\n\n{refs}\n")
        for part in parts:
            await emit("report.delta", {"text": part})
        return {"report": "".join(parts)}

    async def knowledge_graph(s: State):
        def node(i, kind, label, ids):
            return {"id": i, "type": kind, "data": {"label": label, "source_ids": ids}}

        nodes = [node("query", "query", s["query"], [])]
        nodes += [node(x["id"], "source", x["title"], [x["id"]]) for x in s["sources"]]
        edges = []
        for n, c in enumerate(s["claims"], 1):
            cid = f"C{n}"
            nodes.append(node(cid, "claim", c["claim"], c["source_ids"]))
            edges.append({"id": f"query-{cid}", "source": "query", "target": cid, "label": "explores"})
            label = "contradicts" if c["status"] == "contradicted" else "supports"
            edges += [{"id": f"{i}-{cid}", "source": i, "target": cid, "label": label}
                      for i in dict.fromkeys(c["source_ids"])]
        graph = {"nodes": nodes, "edges": edges}
        await emit("graph.generated", {"nodes": len(nodes), "edges": len(edges)})
        return {"graph": graph}

    g = StateGraph(State)
    for f in (planner, researcher, verifier, synthesizer, knowledge_graph):
        g.add_node(f.__name__, f)
    g.add_edge(START, "planner")
    g.add_edge("planner", "researcher")
    g.add_edge("researcher", "verifier")
    g.add_conditional_edges("verifier", next_step, ["researcher", "synthesizer"])
    g.add_edge("synthesizer", "knowledge_graph")
    g.add_edge("knowledge_graph", END)
    return g.compile()
