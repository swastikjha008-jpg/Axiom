# Axiom integration verification

## Automated checks

| Check | Result |
| --- | --- |
| Frontend lint, production build, and TypeScript | Passed |
| Python lint | Passed |
| FastAPI and pipeline tests | 16 passed |
| Chrome desktop and mobile integration | Passed |
| Browser dictation and typed fallback | Passed with simulated speech events |

The backend suite covered Quick, Deep, and Expert research, owner isolation, event replay, concurrent run limits, cancellation and retry, failure recovery, citations, claims, graph links, metadata, follow-ups, and persistence after restart. It also ran the full live-provider code path with mocked Tavily and OpenRouter HTTP responses.

Chrome exercised the production Next.js build against FastAPI and SQLite through the same-origin proxy. Browser checks covered request failure and resubmission, event streaming and replay, sources and graph rendering, keyboard focus in the mobile citation drawer, clipboard, Markdown and PDF export, bookmarks, rename, follow-ups, deletion, and clearing history. A fresh browser context retrieved sessions and metadata from the backend. The mobile composer fit a 320-pixel viewport.

Actual Tavily and OpenRouter calls, microphone hardware, PostgreSQL, and a Docker deployment were outside the verified environment. The release is configured for local startup with SQLite and the offline provider. See [setup instructions](README.md).

## Screenshots

The `screenshots/` folder contains 11 Chrome captures of the landing page in both themes, About, the composer, an active backend run, the report with a selected citation, the knowledge graph, the mobile landing page and source drawer, library, and settings. The report and workspace screenshots use sample evidence from the offline backend.
