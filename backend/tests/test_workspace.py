import json
import time

import httpx
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.providers import Live


def wait_until_finished(client, session_id, headers=None):
    url = f"/research/{session_id}"
    for _ in range(200):
        status = client.get(url, headers=headers).json()["status"]
        if status in {"completed", "failed", "cancelled"}:
            return status
        time.sleep(0.02)
    raise AssertionError("Research did not finish")


@pytest.mark.parametrize("mode", ["quick", "deep", "expert"])
def test_workspace_modes(mode, tmp_path):
    config = Settings(_env_file=None, providers="fake", database_url=f"sqlite+aiosqlite:///{tmp_path}/test.db")
    with TestClient(create_app(config)) as client:
        created = client.post("/research", json={"query": "How is evidence assessed?", "mode": mode})
        assert created.status_code == 202
        session = created.json()
        assert session["mode"] == mode and session["provider"] == "fake"
        rid = session["id"]
        assert wait_until_finished(client, rid) == "completed"
        feed = client.get(f"/research/{rid}/events").text
        for event in ("plan.created", "source.discovered", "claim.assessed", "report.delta",
                      "graph.generated", "research.completed"):
            assert f"event: {event}\n" in feed
        assert "## Executive summary" in client.get(f"/research/{rid}/report").json()["report"]
        assert client.get(f"/research/{rid}/sources").json()["sources"]
        assert client.get(f"/research/{rid}/claims").json()["claims"]
        assert client.get(f"/research/{rid}/graph").json()["graph"]["edges"]


def test_library_metadata_and_follow_up_survive_restart(tmp_path):
    config = Settings(_env_file=None, providers="fake", auth_mode="apikey", api_keys="a:key-a,b:key-b",
                      database_url=f"sqlite+aiosqlite:///{tmp_path}/test.db")
    headers, other = {"X-API-Key": "key-a"}, {"X-API-Key": "key-b"}
    with TestClient(create_app(config), headers=headers) as client:
        session = client.post("/research", json={"query": "First question"}).json()
        path = f"/research/{session['id']}"
        assert client.patch(path, headers=other, json={"title": "Other owner"}).status_code == 404
        assert client.patch(path, json={"title": "  "}).status_code == 422
        response = client.patch(path, json={"title": "Evidence notes", "bookmarked": True})
        assert response.json()["title"] == "Evidence notes"
        assert wait_until_finished(client, session["id"]) == "completed"
        body = {"query": "A follow-up question", "parent_id": session["id"]}
        assert client.post("/research", headers=other, json=body).status_code == 404
        follow_up = client.post("/research", json=body)
        assert follow_up.status_code == 202
        assert follow_up.json()["parent_id"] == session["id"]
        assert wait_until_finished(client, follow_up.json()["id"]) == "completed"

    with TestClient(create_app(config), headers=headers) as client:
        restored = client.get(path).json()
        assert restored["title"] == "Evidence notes" and restored["bookmarked"]
        assert len(client.get("/research").json()) == 2
        assert client.delete(path).status_code == 204
        assert client.get(f"{path}/events").status_code == 404


def test_live_pipeline_with_mock_http(tmp_path, monkeypatch):
    original = Live.__init__
    roles = []

    def handle(request):
        body = json.loads(request.content)
        if request.url.host == "api.tavily.com":
            return httpx.Response(200, json={"results": [
                {"url": "https://example.com/evidence", "title": "Evidence",
                 "content": "Evidence", "score": 1},
            ]})
        role = body["model"]
        roles.append(role)
        answers = {
            "planner": {"queries": ["evidence review"]},
            "verifier": {"claims": [
                {"claim": "Evidence is available", "status": "supported", "source_ids": ["S1"]},
            ]},
            "synthesizer": dict.fromkeys(
                ("executive_summary", "key_findings", "analysis",
                 "perspectives", "limitations", "conclusion"),
                "Summary from evidence [S1].",
            ),
        }
        return httpx.Response(200, json={"choices": [{"message": {"content": json.dumps(answers[role])}}],
                                         "usage": {"prompt_tokens": 8, "completion_tokens": 4}})

    def setup(self, config):
        original(self, config)
        self.client = httpx.AsyncClient(transport=httpx.MockTransport(handle))

    monkeypatch.setattr(Live, "__init__", setup)
    config = Settings(_env_file=None, providers="live", database_url=f"sqlite+aiosqlite:///{tmp_path}/live.db",
                      planner_model="planner", verifier_model="verifier", synthesizer_model="synthesizer",
                      openrouter_api_key="mock", tavily_api_key="mock")
    with TestClient(create_app(config)) as client:
        body = {"query": "How can we review evidence?", "mode": "expert"}
        session = client.post("/research", json=body).json()
        assert wait_until_finished(client, session["id"]) == "completed"
        assert roles == ["planner", "verifier", "synthesizer"]
        detail = client.get(f"/research/{session['id']}").json()
        assert detail["provider"] == "live"
        assert detail["usage"] == {"input": 24, "output": 12}
