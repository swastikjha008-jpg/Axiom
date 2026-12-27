import asyncio
import json
import logging
import secrets
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, select, update
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from .config import Settings
from .db import Base, Event, Research, ResearchMetadata
from .pipeline import build_graph
from .providers import Fake, Live

DONE = {"completed", "failed", "cancelled"}
STAGE = {"planner": "planning", "researcher": "researching", "verifier": "verifying",
         "synthesizer": "synthesizing"}
log = logging.getLogger("axiom")


class NewResearch(BaseModel):
    query: str = Field(min_length=3, max_length=2000)
    mode: Literal["quick", "deep", "expert"] = "quick"
    parent_id: str | None = Field(default=None, max_length=36)


class MetadataUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=1000, pattern=r"\S")
    bookmarked: bool | None = None


def view(r: Research, meta: ResearchMetadata | None, provider: str) -> dict:
    return {"id": r.id, "query": r.query, "mode": r.mode, "status": r.status, "error": r.error,
            "created_at": r.created_at.isoformat(), "usage": (r.result or {}).get("usage"),
            "title": meta.title if meta and meta.title else r.query,
            "bookmarked": bool(meta and meta.bookmarked),
            "parent_id": meta.parent_id if meta else None,
            "provider": meta.provider if meta else provider}


def create_app(settings: Settings | None = None) -> FastAPI:
    s = settings or Settings()
    s.check()
    engine = create_async_engine(s.database_url, pool_pre_ping=True)
    db = async_sessionmaker(engine, expire_on_commit=False)
    providers = Fake() if s.providers == "fake" else Live(s)
    jobs: dict[str, asyncio.Task] = {}  # cancellable pipeline tasks
    supervisors: set[asyncio.Task] = set()  # record the outcome; never cancelled by the API
    gate = asyncio.Lock()

    async def set_status(rid, **values):
        async with db() as x:
            await x.execute(update(Research).where(Research.id == rid).values(**values))
            await x.commit()

    async def add_event(rid, kind, payload):
        async with db() as x:
            last = await x.scalar(select(func.max(Event.sequence)).where(Event.session_id == rid))
            x.add(Event(session_id=rid, sequence=(last or 0) + 1, type=kind, payload=payload))
            await x.commit()

    async def pipeline(rid, query, mode, usage):
        async def emit(kind, payload):
            if kind == "agent.started":
                await set_status(rid, status=STAGE[payload["agent"]])
            await add_event(rid, kind, payload)

        await add_event(rid, "research.started", {})
        start = {"query": query, "mode": mode, "sources": [], "claims": [], "warnings": [],
                 "searched": 0, "iteration": 0}
        async with db() as x:
            meta = await x.get(ResearchMetadata, rid)
            parent = await x.get(Research, meta.parent_id) if meta and meta.parent_id else None
            if parent:
                start["parent_query"] = parent.query
        async with asyncio.timeout(s.max_research_duration):
            return await build_graph(providers, emit, usage).ainvoke(start)

    async def supervise(rid, job, usage):
        error = None
        try:
            out = await job
            result = {k: out[k] for k in ("sources", "claims", "report", "graph", "warnings")}
            status, kind = "completed", "research.completed"
        except asyncio.CancelledError:
            status, kind, result = "cancelled", "research.cancelled", None
        except Exception as e:
            log.error("research %s failed: %s", rid, type(e).__name__)
            status, kind, result = "failed", "research.error", {}
            error = "Research failed: " + type(e).__name__
        jobs.pop(rid, None)
        await add_event(rid, kind, {"error": error})
        if result is not None:
            result["usage"] = usage
        await set_status(rid, status=status, error=error, result=result)

    def start(r: Research):
        usage = {"input": 0, "output": 0}
        jobs[r.id] = asyncio.create_task(pipeline(r.id, r.query, r.mode, usage))
        supervisor = asyncio.create_task(supervise(r.id, jobs[r.id], usage))
        supervisors.add(supervisor)
        supervisor.add_done_callback(supervisors.discard)

    def check_capacity():
        if len(jobs) >= s.max_concurrent_research:
            raise HTTPException(429, "Too many research sessions are running")

    @asynccontextmanager
    async def lifespan(_):
        async with engine.begin() as c:
            await c.run_sync(Base.metadata.create_all)
        async with db() as x:
            await x.execute(update(Research).where(Research.status.not_in(DONE))
                            .values(status="failed", error="Interrupted by a restart"))
            await x.commit()
        yield
        for job in list(jobs.values()):
            job.cancel()
        await asyncio.gather(*list(supervisors), return_exceptions=True)
        await providers.close()
        await engine.dispose()

    app = FastAPI(title="Axiom", lifespan=lifespan)
    app.add_middleware(CORSMiddleware, allow_origins=[s.frontend_url], allow_methods=["*"],
                       allow_headers=["*"])

    def owner(request: Request, x_api_key: str = Header("")) -> str:
        if s.auth_mode == "local":
            if request.client and request.client.host in {"127.0.0.1", "::1", "testclient"}:
                return "local"
        else:
            for pair in s.api_keys.split(","):
                name, _, key = pair.partition(":")
                if key and secrets.compare_digest(key.encode(), x_api_key.encode()):
                    return name
        raise HTTPException(401, "Unauthorized")

    async def owned(rid: str, who: str = Depends(owner)) -> Research:
        async with db() as x:
            r = await x.get(Research, rid)
        if not r or r.owner_id != who:
            raise HTTPException(404, "Research not found")
        return r

    @app.get("/health")
    async def health():
        return {"status": "ok", "provider": s.providers}

    @app.post("/research", status_code=202)
    async def create(body: NewResearch, who: str = Depends(owner)):
        async with gate:
            check_capacity()
            async with db() as x:
                if body.parent_id:
                    parent = await x.get(Research, body.parent_id)
                    if not parent or parent.owner_id != who:
                        raise HTTPException(404, "Parent research not found")
                    if parent.status != "completed":
                        raise HTTPException(409, "Complete the parent research before starting a follow-up")
                r = Research(owner_id=who, query=body.query, mode=body.mode)
                x.add(r)
                await x.flush()
                meta = ResearchMetadata(session_id=r.id, parent_id=body.parent_id, provider=s.providers)
                x.add(meta)
                await x.commit()
            start(r)
        return view(r, meta, s.providers)

    @app.get("/research")
    async def history(limit: int = 20, offset: int = 0, who: str = Depends(owner)):
        q = (select(Research, ResearchMetadata)
             .outerjoin(ResearchMetadata, ResearchMetadata.session_id == Research.id)
             .where(Research.owner_id == who).order_by(Research.created_at.desc(), Research.id)
             .limit(min(max(limit, 1), 100)).offset(max(offset, 0)))
        async with db() as x:
            return [view(r, meta, s.providers) for r, meta in await x.execute(q)]

    @app.get("/research/{rid}")
    async def detail(r: Research = Depends(owned)):
        async with db() as x:
            return view(r, await x.get(ResearchMetadata, r.id), s.providers)

    @app.patch("/research/{rid}")
    async def edit(body: MetadataUpdate, r: Research = Depends(owned)):
        async with gate, db() as x:
            current = await x.get(Research, r.id)
            if not current:
                raise HTTPException(404, "Research not found")
            meta = await x.get(ResearchMetadata, r.id)
            if not meta:
                meta = ResearchMetadata(session_id=r.id, provider=s.providers)
                x.add(meta)
            if body.title is not None:
                meta.title = body.title.strip()
            if body.bookmarked is not None:
                meta.bookmarked = body.bookmarked
            await x.commit()
            return view(current, meta, s.providers)

    @app.get("/research/{rid}/{part}")
    async def result(part: Literal["report", "sources", "claims", "graph", "events"],
                     r: Research = Depends(owned), last_event_id: int = Header(0)):
        if part != "events":
            if r.status != "completed":
                raise HTTPException(409, f"Research is {r.status}")
            return {part: r.result[part]}

        async def stream():
            seq, idle = last_event_id, 0
            if not seq:  # a new connection replays only the latest attempt
                async with db() as x:
                    seq = await x.scalar(select(func.max(Event.sequence)).where(
                        Event.session_id == r.id, Event.type == "research.retried")) or 0
            while True:
                async with db() as x:
                    status = await x.scalar(select(Research.status).where(Research.id == r.id))
                    rows = list(await x.scalars(select(Event).where(
                        Event.session_id == r.id, Event.sequence > seq).order_by(Event.sequence)))
                for e in rows:
                    seq = e.sequence
                    data = {"id": e.id, "session_id": r.id, "sequence": seq, "type": e.type,
                            "timestamp": e.created_at.isoformat(), "payload": e.payload}
                    yield f"id: {seq}\nevent: {e.type}\ndata: {json.dumps(data)}\n\n"
                if status in DONE or status is None:
                    return
                idle = 0 if rows else idle + 1
                if idle % 30 == 29:
                    yield ": heartbeat\n\n"
                await asyncio.sleep(0.5)

        return StreamingResponse(stream(), media_type="text/event-stream",
                                 headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})

    @app.post("/research/{rid}/cancel", status_code=202)
    async def cancel(r: Research = Depends(owned)):
        job = jobs.get(r.id)
        if not job or job.done():
            raise HTTPException(409, "Research is not running")
        if not job.cancelling():
            job.cancel()
        return {"id": r.id, "status": "cancelling"}

    @app.post("/research/{rid}/retry", status_code=202)
    async def retry(r: Research = Depends(owned)):
        async with gate:
            check_capacity()
            async with db() as x:
                claimed = await x.execute(update(Research).where(
                    Research.id == r.id, Research.status.in_(["failed", "cancelled"]))
                    .values(status="queued", error=None, result=None))
                if not claimed.rowcount:
                    raise HTTPException(409, "Only failed or cancelled research can be retried")
                await x.commit()
            await add_event(r.id, "research.retried", {})  # sequence numbers keep increasing
            start(r)
        return {"id": r.id, "status": "queued"}

    @app.delete("/research/{rid}", status_code=204)
    async def remove(r: Research = Depends(owned)):
        async with gate, db() as x:
            if await x.scalar(select(Research.status).where(Research.id == r.id)) not in DONE:
                raise HTTPException(409, "Cancel the research before deleting it")
            await x.execute(delete(Event).where(Event.session_id == r.id))
            await x.execute(delete(ResearchMetadata).where(ResearchMetadata.session_id == r.id))
            await x.execute(delete(Research).where(Research.id == r.id))
            await x.commit()

    return app
