import asyncio
import time

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.providers import Fake


def settings(tmp_path, **kw):
    return Settings(_env_file=None, providers="fake",
                    database_url=f"sqlite+aiosqlite:///{tmp_path}/t.db", **kw)


def wait(c, rid, headers=None):
    for _ in range(200):
        status = c.get(f"/research/{rid}", headers=headers).json()["status"]
        if status in {"completed", "failed", "cancelled"}:
            return status
        time.sleep(0.02)
    raise AssertionError("timed out")


def create(c, headers=None):
    return c.post("/research", json={"query": "test topic"}, headers=headers).json()["id"]


def test_pipeline_citations_and_sse(tmp_path):
    with TestClient(create_app(settings(tmp_path))) as c:
        rid = create(c)
        assert wait(c, rid) == "completed"
        report = c.get(f"/research/{rid}/report").json()["report"]
        assert "[S1]" in report and "[S99]" not in report
        claims = c.get(f"/research/{rid}/claims").json()["claims"]
        assert claims[0]["source_ids"] == ["S1"] and claims[1]["status"] == "insufficient_evidence"
        assert len(c.get(f"/research/{rid}/sources").json()["sources"]) == 2
        graph = c.get(f"/research/{rid}/graph").json()["graph"]
        ids = {n["id"] for n in graph["nodes"]}
        assert all(e["source"] in ids and e["target"] in ids for e in graph["edges"])
        events = c.get(f"/research/{rid}/events").text
        assert "event: research.completed" in events
        resumed = c.get(f"/research/{rid}/events", headers={"Last-Event-ID": "2"}).text
        assert resumed.startswith("id: 3\n")
        assert c.delete(f"/research/{rid}").status_code == 204
        assert c.get(f"/research/{rid}").status_code == 404


def test_cancel_retry_and_concurrency(tmp_path, monkeypatch):
    async def slow(self, query):
        await asyncio.sleep(30)

    monkeypatch.setattr(Fake, "search", slow)
    with TestClient(create_app(settings(tmp_path, max_concurrent_research=1))) as c:
        rid = create(c)
        assert c.post("/research", json={"query": "another"}).status_code == 429
        time.sleep(0.2)
        assert c.post(f"/research/{rid}/cancel").status_code == 202
        assert wait(c, rid) == "cancelled"
        assert c.post(f"/research/{rid}/retry").status_code == 202


def test_provider_failure(tmp_path, monkeypatch):
    async def broken(self, query):
        raise ConnectionError("secret detail")

    monkeypatch.setattr(Fake, "search", broken)
    with TestClient(create_app(settings(tmp_path))) as c:
        rid = create(c)
        assert wait(c, rid) == "failed"
        assert "secret" not in c.get(f"/research/{rid}").text


def test_ownership(tmp_path):
    cfg = settings(tmp_path, auth_mode="apikey", api_keys="a:key-a,b:key-b")
    with TestClient(create_app(cfg)) as c:
        rid = create(c, {"X-API-Key": "key-a"})
        assert c.get(f"/research/{rid}").status_code == 401
        assert c.get(f"/research/{rid}", headers={"X-API-Key": "key-b"}).status_code == 404
        assert wait(c, rid, {"X-API-Key": "key-a"}) == "completed"


def test_config_guards():
    with pytest.raises(RuntimeError):
        Settings(_env_file=None, providers="fake", app_env="production").check()
    url = Settings(_env_file=None, database_url="postgresql://u:p@h/db?sslmode=require").database_url
    assert url == "postgresql+asyncpg://u:p@h/db?ssl=require"


def test_follow_up_research_loop_is_bounded(tmp_path, monkeypatch):
    original = Fake.llm

    async def always_wants_more(self, role, schema, task, usage):
        out = await original(self, role, schema, task, usage)
        if role == "verifier":
            out.follow_up_queries = ["more"]
        return out

    monkeypatch.setattr(Fake, "llm", always_wants_more)
    with TestClient(create_app(settings(tmp_path))) as c:
        rid = c.post("/research", json={"query": "test topic", "mode": "deep"}).json()["id"]
        assert wait(c, rid) == "completed"
        events = c.get(f"/research/{rid}/events").text
        assert events.count('"agent": "researcher"') == 3  # deep mode maximum
