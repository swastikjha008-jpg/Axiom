# Axiom backend

    uv sync --locked
    cp .env.example .env
    uv run pytest
    uv run uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8000

API docs: http://localhost:8000/docs

## Endpoints
`GET /health`, `POST|GET /research`, `GET|PATCH|DELETE /research/{id}`,
`GET /research/{id}/{events|report|sources|claims|graph}`, `POST /research/{id}/{cancel|retry}`

Use the optional `parent_id` in a create request to start a follow-up to a completed session. Use `PATCH /research/{id}` to rename or bookmark a session. The metadata table is created at startup alongside the existing session and event tables.

## Limits
- The Docker image starts only with `API_KEYS` set.
- If the token budget runs out before the report is written, the run fails.
- There are no per-agent timeouts, only an overall one.
- Run one worker: jobs live in-process and are marked failed after a restart.
- The token budget is checked before each model call, so one call can overshoot it.
- `AUTH_MODE=apikey` is for server-to-server use (e.g. a Next.js proxy). Never put the key in the browser.
- Tables are created at startup; there are no migrations yet.

## Not built yet
pgvector/embeddings, Alembic, backend pause/resume, token-level report streaming, request rate limiting, and separate source, claim, and usage tables. Reports stream one section at a time.
