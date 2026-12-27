import type {
  KnowledgeGraph, ReportSection, ResearchEvent, ResearchMode, ResearchQuery, ResearchSession, ResearchSource,
} from "@/types/research";

type Provider = "fake" | "live";
type RecordStatus = "queued" | "planning" | "researching" | "verifying" | "synthesizing" | "completed" | "failed" | "cancelled";
type ResearchRecord = {
  id: string;
  query: string;
  mode: ResearchMode;
  status: RecordStatus;
  error: string | null;
  created_at: string;
  title: string;
  bookmarked: boolean;
  parent_id: string | null;
  provider: Provider;
};
type CollectedSource = { id: string; title: string; url: string; content?: string };
type Claim = { claim: string; status: string; source_ids: string[]; explanation: string };
type BackendGraph = {
  nodes: { id: string; type: "query" | "claim" | "source"; data: { label: string; source_ids: string[] } }[];
  edges: { source: string; target: string; label: string }[];
};
type BackendEvent = {
  sequence: number;
  timestamp: string;
} & (
  | { type: "agent.started"; payload: { agent: keyof typeof progressByAgent } }
  | { type: "source.discovered"; payload: CollectedSource }
  | { type: "report.delta"; payload: { text: string } }
  | { type: "research.warning"; payload: { message: string } }
  | { type: "claim.assessed"; payload: Claim }
  | { type: "plan.created"; payload: { queries: string[] } }
  | { type: "graph.generated"; payload: { nodes: number; edges: number } }
  | { type: "research.started" | "research.completed" | "research.cancelled" | "research.error"; payload: unknown }
);

const progressByAgent = { planner: 12, researcher: 35, verifier: 60, synthesizer: 83 };
const messageByAgent = {
  planner: "Planning the inquiry.",
  researcher: "Collecting evidence.",
  verifier: "Assessing claims against the evidence.",
  synthesizer: "Writing the report.",
};
const progressByStatus = { queued: 0, planning: 12, researching: 35, verifying: 60, synthesizing: 83, completed: 100, failed: 0, cancelled: 0 };
const api = "/api/axiom";

export class BackendError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export function errorMessage(error: unknown) {
  return error instanceof BackendError ? error.message : "Could not connect to Axiom. Check that both services are running.";
}

async function request(path: string, init?: RequestInit) {
  const response = await fetch(`${api}${path}`, init);
  if (response.ok) return response;
  const payload = await response.json().catch(() => null) as { detail?: unknown } | null;
  throw new BackendError(typeof payload?.detail === "string" ? payload.detail : "Axiom could not complete the request.", response.status);
}

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  return (await request(path, init)).json();
}

function dateFromServer(value: string) {
  return Date.parse(/(?:Z|[+-]\d\d:\d\d)$/.test(value) ? value : `${value}Z`);
}

export function sessionFromBackend(record: ResearchRecord): ResearchSession {
  const createdAt = dateFromServer(record.created_at);
  const status = record.status === "completed" ? "complete" : record.status === "cancelled" || record.status === "failed" ? record.status : "running";
  return {
    id: record.id,
    question: record.query,
    title: record.title,
    mode: record.mode,
    status,
    createdAt,
    startedAt: status === "running" ? createdAt : null,
    elapsedMs: 0,
    bookmarked: record.bookmarked,
    parentId: record.parent_id ?? undefined,
    events: [],
    backend: {
      provider: record.provider,
      progress: progressByStatus[record.status],
      message: record.error ?? undefined,
      sources: [],
      sections: [],
    },
  };
}

function jsonBody(method: "POST" | "PATCH", body: unknown): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

export const backend = {
  create: (query: ResearchQuery) => json<ResearchRecord>("/research", jsonBody("POST", {
    query: query.question, mode: query.mode, parent_id: query.parentId,
  })),
  async history(signal: AbortSignal) {
    const records: ResearchRecord[] = [];
    const limit = 100;
    while (true) {
      const batch = await json<ResearchRecord[]>(`/research?limit=${limit}&offset=${records.length}`, { signal });
      records.push(...batch);
      if (batch.length < limit) return records;
    }
  },
  detail: (id: string, signal: AbortSignal) => json<ResearchRecord>(`/research/${id}`, { signal }),
  edit: (id: string, metadata: { title?: string; bookmarked?: boolean }) =>
    json<ResearchRecord>(`/research/${id}`, jsonBody("PATCH", metadata)),
  remove: (id: string) => request(`/research/${id}`, { method: "DELETE" }),
  control: (id: string, action: "cancel" | "retry") => request(`/research/${id}/${action}`, { method: "POST" }),
};

function mapSource(source: CollectedSource, provider: Provider): ResearchSource {
  const parsed = URL.canParse(source.url) ? new URL(source.url) : undefined;
  const url = parsed && ["https:", "http:"].includes(parsed.protocol) ? parsed : undefined;
  return {
    id: source.id, title: source.title, url: url?.href, domain: url?.hostname ?? "Source",
    type: "Website", verification: provider === "fake" ? "Illustrative" : "Collected",
    excerpt: source.content || "Source details are available after research completes.",
  };
}

function reportSections(markdown: string): ReportSection[] {
  const headings = [...markdown.matchAll(/^## (Executive summary|Key findings|Analysis|Perspectives|Limitations|Conclusion|References)\s*$/gm)];
  return headings.map((match, index) => ({
    id: match[1].toLowerCase().replaceAll(" ", "-"),
    title: match[1],
    markdown: markdown.slice(match.index + match[0].length, headings[index + 1]?.index).trim()
      .replace(/\[(S\d+)\](?!\()/g, "[$1](#source-$1)"),
  }));
}

function layoutGraph(graph: BackendGraph, claims: Claim[], sources: ResearchSource[]): KnowledgeGraph {
  const groups = [graph.nodes.filter((node) => node.type === "query"), graph.nodes.filter((node) => node.type === "source"), graph.nodes.filter((node) => node.type === "claim")];
  return {
    nodes: groups.flatMap((group, row) => group.map((node, index) => {
      const claim = node.type === "claim" ? claims[Number(node.id.slice(1)) - 1] : undefined;
      const sourceId = node.type === "source" ? node.id : node.data.source_ids[0];
      const source = sources.find((entry) => entry.id === sourceId);
      const description = claim ? [claim.status.replaceAll("_", " "), claim.explanation].filter(Boolean).join(" · ") : node.type === "source" ? source?.excerpt ?? "" : "The submitted research question.";
      return {
        id: node.id, label: node.data.label, type: node.type === "claim" ? "Claim" : node.type === "source" ? "Source" : "Query",
        x: (index - (group.length - 1) / 2) * (row === 1 && group.length === 2 ? 310 : 210),
        y: row * 155, description, sourceId,
      };
    })),
    edges: graph.edges.map((edge) => ({ from: edge.source, to: edge.target, label: edge.label })),
  };
}

export async function completedResearch(session: ResearchSession, signal: AbortSignal) {
  const base = `/research/${session.id}`;
  const [report, evidence, claims, graph] = await Promise.all([
    json<{ report: string }>(`${base}/report`, { signal }),
    json<{ sources: CollectedSource[] }>(`${base}/sources`, { signal }),
    json<{ claims: Claim[] }>(`${base}/claims`, { signal }),
    json<{ graph: BackendGraph }>(`${base}/graph`, { signal }),
  ]);
  const sources = evidence.sources.map((source) => mapSource(source, session.backend?.provider ?? "fake"));
  return { sections: reportSections(report.report), sources, graph: layoutGraph(graph.graph, claims.claims, sources) };
}

export async function streamResearch(id: string, after: number, signal: AbortSignal, onEvent: (event: BackendEvent) => void) {
  const response = await request(`/research/${id}/events`, {
    signal, headers: after > 0 ? { "Last-Event-ID": String(after) } : undefined,
  });
  const reader = response.body?.pipeThrough(new TextDecoderStream()).getReader();
  if (!reader) throw new BackendError("Research activity could not be opened.", 502);
  let buffer = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      buffer += chunk.value;
      let boundary = buffer.indexOf("\n\n");
      while (boundary !== -1) {
        const frame = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        const data = frame.split("\n").find((line) => line.startsWith("data: "));
        if (data) onEvent(JSON.parse(data.slice(6)) as BackendEvent);
        boundary = buffer.indexOf("\n\n");
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export function projectResearch(session: ResearchSession) {
  const initial = session.backend!;
  const sources: ResearchSource[] = [];
  const events: ResearchEvent[] = [];
  let markdown = "";
  let sections: ReportSection[] = [];
  let progress = initial.progress;
  let startedAt = session.createdAt;
  let finalAt: number | undefined;
  let sequence = 0;

  return {
    get sequence() { return sequence; },
    apply(event: BackendEvent) {
      if (event.sequence <= sequence) return;
      sequence = event.sequence;
      const at = Math.max(0, dateFromServer(event.timestamp) - startedAt);
      switch (event.type) {
        case "research.started":
          startedAt = dateFromServer(event.timestamp);
          break;
        case "agent.started":
          progress = Math.max(progress, progressByAgent[event.payload.agent]);
          events.push({ type: event.type, at, agentId: event.payload.agent, message: messageByAgent[event.payload.agent] });
          break;
        case "source.discovered":
          sources.push(mapSource(event.payload, initial.provider));
          events.push({ type: event.type, at, sourceId: event.payload.id });
          break;
        case "report.delta":
          markdown += event.payload.text;
          sections = reportSections(markdown);
          progress = Math.max(92, progress);
          break;
        case "plan.created":
          events.push({ type: "pipeline.activity", at, message: `Planned ${event.payload.queries.length} searches.` });
          break;
        case "claim.assessed":
          events.push({ type: "pipeline.activity", at, message: `Claim assessed: ${event.payload.claim}` });
          break;
        case "research.warning":
          events.push({ type: "pipeline.activity", at, message: event.payload.message });
          break;
        case "graph.generated":
          progress = Math.max(97, progress);
          events.push({ type: "pipeline.activity", at, message: `Linked ${event.payload.nodes} nodes in the knowledge graph.` });
          break;
        case "research.completed":
          events.push({ type: "session.completed", at });
          finalAt = at;
          break;
        case "research.error":
        case "research.cancelled":
          finalAt = at;
          break;
      }
    },
    snapshot(current: ResearchSession): ResearchSession {
      return {
        ...current, startedAt: current.status === "running" && finalAt === undefined ? startedAt : null,
        elapsedMs: finalAt ?? 0, events: [...events],
        backend: { ...initial, ...current.backend, sources: [...sources], sections, progress: current.status === "complete" ? 100 : progress },
      };
    },
  };
}
