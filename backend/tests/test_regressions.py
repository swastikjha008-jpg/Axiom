import asyncio

import httpx

from app.config import Settings
from app.main import create_app
from app.providers import Fake, Plan


def run(tmp_path, scenario, **kw):
    cfg = Settings(_env_file=None, providers="fake",
                   database_url=f"sqlite+aiosqlite:///{tmp_path}/r.db", **kw)

    async def go():
        app = create_app(cfg)
        async with app.router.lifespan_context(app):
            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(transport=transport, base_url="http://t") as c:
                await asyncio.wait_for(scenario(c), 30)

    asyncio.run(go())


async def hang(self, query):
    await asyncio.sleep(60)


async def settled(c, rid):
    for _ in range(300):
        status = (await c.get(f"/research/{rid}")).json()["status"]
        if status in {"completed", "failed", "cancelled"}:
            return status
        await asyncio.sleep(0.02)
    return "stuck"


async def new(c, mode="quick"):
    return (await c.post("/research", json={"query": "abc", "mode": mode})).json().get("id")


def test_concurrency_limit_holds_for_simultaneous_requests(tmp_path, monkeypatch):
    monkeypatch.setattr(Fake, "search", hang)

    async def scenario(c):
        replies = await asyncio.gather(*(c.post("/research", json={"query": "abc"}) for _ in range(6)))
        assert [r.status_code for r in replies].count(202) == 2

    run(tmp_path, scenario)


def test_double_cancel_and_resume_after_retry(tmp_path, monkeypatch):
    monkeypatch.setattr(Fake, "search", hang)

    async def scenario(c):
        rid = await new(c)
        await asyncio.sleep(0.2)
        await asyncio.gather(*(c.post(f"/research/{rid}/cancel") for _ in range(4)))
        assert await settled(c, rid) == "cancelled"
        last = (await c.get(f"/research/{rid}/events")).text.count("\nevent: ")
        monkeypatch.undo()
        assert (await c.post(f"/research/{rid}/retry")).status_code == 202
        assert await settled(c, rid) == "completed"
        resumed = await c.get(f"/research/{rid}/events", headers={"Last-Event-ID": str(last)})
        assert "event: research.started" in resumed.text
        fresh = await c.get(f"/research/{rid}/events")
        assert "research.cancelled" not in fresh.text

    run(tmp_path, scenario)


def test_live_sized_plan_still_allows_follow_up(tmp_path, monkeypatch):
    original = Fake.llm

    async def llm(self, role, schema, task, usage):
        out = await original(self, role, schema, task, usage)
        if schema is Plan:
            out.queries = [f"q{i}" for i in range(20)]
        if role == "verifier":
            out.follow_up_queries = [f"more{i}" for i in range(20)]
        if role == "synthesizer":
            out.analysis = "Grouped [S1, S99] [S98] https://made-up.example/x"
        return out

    monkeypatch.setattr(Fake, "llm", llm)

    async def scenario(c):
        rid = await new(c, "deep")
        assert await settled(c, rid) == "completed"
        assert (await c.get(f"/research/{rid}/events")).text.count('"agent": "researcher"') > 1
        report = (await c.get(f"/research/{rid}/report")).json()["report"]
        assert "Grouped [S1]" in report
        assert "S99" not in report and "S98" not in report and "made-up" not in report

    run(tmp_path, scenario)


def test_fenced_json_and_verifier_failure(tmp_path, monkeypatch):
    from app.providers import extract_json

    assert extract_json('```json\n{"a": 1}\n```') == '{"a": 1}'
    original = Fake.llm

    async def llm(self, role, schema, task, usage):
        if role == "verifier":
            raise ValueError("bad output")
        return await original(self, role, schema, task, usage)

    monkeypatch.setattr(Fake, "llm", llm)

    async def scenario(c):
        rid = await new(c)
        assert await settled(c, rid) == "completed"
        assert "research.warning" in (await c.get(f"/research/{rid}/events")).text

    run(tmp_path, scenario)
