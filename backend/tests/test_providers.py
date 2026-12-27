import asyncio
import json

import httpx

from app.config import Settings
from app.providers import Live, Plan


def test_live_adapters_with_mock_http():
    calls = []

    def handler(req):
        calls.append(req)
        if "tavily" in req.url.host:
            return httpx.Response(200, json={"results": [{"url": "https://x.y", "content": "c"}]})
        content = "not json" if len(calls) == 2 else json.dumps({"queries": ["q"]})
        return httpx.Response(200, json={"choices": [{"message": {"content": content}}],
                                         "usage": {"prompt_tokens": 5, "completion_tokens": 2}})

    async def go():
        live = Live(Settings(_env_file=None, planner_model="m"))
        live.client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
        usage = {"input": 0, "output": 0}
        assert (await live.search("q"))[0]["content"] == "c"
        assert (await live.llm("planner", Plan, "t", usage)).queries == ["q"]
        assert usage == {"input": 10, "output": 4}  # malformed reply was retried and counted
        await live.close()

    asyncio.run(go())
