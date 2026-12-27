<div align="center">

# A X I O M

### Research beyond answers.

**An autonomous AI research engine that transforms curiosity into structured, evidence-backed intelligence.**

[![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![LangGraph](https://img.shields.io/badge/LangGraph-1C3C3C?style=for-the-badge&logo=langchain&logoColor=white)](https://www.langchain.com/langgraph)

[![GitHub Stars](https://img.shields.io/github/stars/swastikjha008-jpg/Axiom?style=flat-square&color=black)](https://github.com/swastikjha008-jpg/Axiom/stargazers)
[![GitHub Forks](https://img.shields.io/github/forks/swastikjha008-jpg/Axiom?style=flat-square&color=black)](https://github.com/swastikjha008-jpg/Axiom/forks)

[Overview](#overview) ·
[Features](#features) ·
[Architecture](#system-architecture) ·
[Screenshots](#screenshots) ·
[Getting Started](#getting-started)

<br/>

<img src="screenshots/01-landing-light.png" alt="Axiom landing page" width="100%"/>

</div>

---

## Overview

Most AI chatbots provide answers.

**Axiom investigates the question itself.**

Axiom is an autonomous research workspace powered by a multi-stage AI agent workflow. Given a natural-language query, it plans research, gathers relevant information, assesses claims against collected evidence, and synthesizes its findings into a structured report with citations.

Instead of hiding the research process, Axiom makes it visible through live agent execution, discovered sources, claim assessments and interactive knowledge graphs.

> Ask a question. Follow the investigation. Explore the evidence.

---

## Features

| Capability | Description |
| :--- | :--- |
| **Agentic Research** | Specialized agents collaborate to investigate complex questions. |
| **Web Research** | Discover relevant information through Tavily when live mode is enabled. |
| **Claim Assessment** | Identify supported, contradicted and insufficiently supported claims. |
| **Live Execution** | Follow the research pipeline through real-time Server-Sent Events. |
| **Cited Reports** | Generate structured Markdown reports linked to collected sources. |
| **Knowledge Graphs** | Visually explore relationships between claims and supporting evidence. |
| **Follow-up Research** | Continue investigating a topic through linked research sessions. |
| **Research Library** | Save, rename, bookmark and revisit previous investigations. |
| **Voice Input** | Compose research queries using supported browser speech recognition. |
| **Export Reports** | Copy findings, download Markdown or save reports as PDF. |
| **Adaptive Interface** | Light and dark themes with responsive desktop and mobile layouts. |
| **Offline Mode** | Explore the complete research workflow without external API credentials. |

---

## System Architecture

Axiom combines a modern research interface with a graph-based Python backend.

<p align="center">
  <img src="screenshots/AXIOM%20autonomous%20research%20system%20flow.png" alt="Axiom autonomous research system architecture" width="100%"/>
</p>

The frontend communicates with FastAPI through a same-origin Next.js API proxy. LangGraph coordinates the research stages, while Server-Sent Events stream execution updates back to the workspace.

> **Architecture note:** The diagram also illustrates the planned pgvector-based retrieval layer. The current implementation stores collected evidence and session results in the database and passes relevant source excerpts directly to the research agents.

### The Research Agents

| Agent | Responsibility |
| :--- | :--- |
| **Planner** | Interprets the question and generates targeted research queries. |
| **Researcher** | Performs searches, collects evidence, ranks results and removes duplicates. |
| **Verifier** | Assesses claims against available evidence and identifies research gaps. |
| **Synthesizer** | Combines evidence and claim assessments into a readable, cited research report. |

The knowledge graph generation stage then connects the original research query, claims and sources into an interactive visualization.

### Research Workflow

```mermaid
flowchart TD
    A[Research Query] --> B[Planner]
    B --> C[Researcher]
    C --> D[Collect Evidence]
    D --> E[Verifier]
    E --> F{More evidence needed?}
    F -->|Yes, within budget| C
    F -->|No or budget exhausted| G[Synthesizer]
    G --> H[Cited Research Report]
    H --> I[Knowledge Graph]
    I --> J[Research Workspace]
```

The conditional research loop allows Axiom to investigate gaps rather than immediately producing the first available answer. Research budgets prevent uncontrolled execution.

### Research Modes

| Mode | Search Queries | Sources | Research Rounds |
| :--- | :---: | :---: | :---: |
| Quick | Up to 3 | Up to 8 | 1 |
| Deep | Up to 8 | Up to 20 | 3 |
| Expert | Up to 15 | Up to 35 | 4 |

---

## Screenshots

### A research workspace designed for curiosity

<table>
  <tr>
    <td width="50%">
      <img src="screenshots/01-landing-light.png" alt="Light mode landing page"/>
      <p align="center"><b>Light Mode</b></p>
    </td>
    <td width="50%">
      <img src="screenshots/02-landing-dark.png" alt="Dark mode landing page"/>
      <p align="center"><b>Dark Mode</b></p>
    </td>
  </tr>
</table>

### Explore Axiom

<img src="screenshots/03-about.png" alt="Axiom product overview" width="100%"/>

### Start an investigation

Submit a question, select a research depth and let the research pipeline begin.

<img src="screenshots/04-research-composer.png" alt="Research composer" width="100%"/>

### Follow the research in real time

Observe agent activity, execution progress and newly discovered sources as the investigation unfolds.

<img src="screenshots/05-research-in-progress.png" alt="Real-time research execution" width="100%"/>

### From evidence to intelligence

Explore structured findings and inspect the sources associated with each citation.

<img src="screenshots/06-report-and-sources.png" alt="Research report and citations" width="100%"/>

### Interactive knowledge graph

Understand relationships between the original question, individual claims and supporting sources through an interactive graph.

<img src="screenshots/07-knowledge-graph.png" alt="Interactive research knowledge graph" width="100%"/>

### Your personal research library

<table>
  <tr>
    <td width="50%">
      <img src="screenshots/10-library.png" alt="Research library"/>
      <p align="center"><b>Research Library</b></p>
    </td>
    <td width="50%">
      <img src="screenshots/11-settings-dark.png" alt="Workspace settings"/>
      <p align="center"><b>Workspace Settings</b></p>
    </td>
  </tr>
</table>

### Research anywhere

<p align="center">
  <img src="screenshots/08-mobile-landing.png" alt="Mobile landing page" width="35%"/>
  &nbsp;&nbsp;
  <img src="screenshots/09-mobile-source-drawer.png" alt="Mobile citation drawer" width="35%"/>
</p>

> Report and research-workspace screenshots demonstrate the offline backend using explicitly identified sample evidence.

---

## Use Cases

### Academic Research

Explore unfamiliar subjects, compare different perspectives and organize relevant sources before beginning a literature review.

### Software Engineering

Investigate architectural decisions, emerging technologies, framework comparisons and technical documentation.

### Technology Analysis

Research developments in artificial intelligence, blockchain, distributed systems and other rapidly evolving fields.

### Independent Learning

Transform complex questions into structured explanations, findings and visual knowledge graphs.

### Exploratory Research

Investigate a topic systematically, identify unanswered questions and use follow-up sessions to deepen the investigation.

---

## Tech Stack

### Frontend

![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000000?style=flat-square&logo=shadcnui&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-433E38?style=flat-square)
![Motion](https://img.shields.io/badge/Motion-FFF42B?style=flat-square&logoColor=black)
![React Flow](https://img.shields.io/badge/React_Flow-FF0072?style=flat-square)
![pnpm](https://img.shields.io/badge/pnpm-F69220?style=flat-square&logo=pnpm&logoColor=white)

### Backend & AI

![Python](https://img.shields.io/badge/Python_3.12+-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![LangGraph](https://img.shields.io/badge/LangGraph-1C3C3C?style=flat-square&logo=langchain&logoColor=white)
![OpenRouter](https://img.shields.io/badge/OpenRouter-6467F2?style=flat-square)
![Tavily](https://img.shields.io/badge/Tavily-Web_Search-2563EB?style=flat-square)
![Pydantic](https://img.shields.io/badge/Pydantic-E92063?style=flat-square&logo=pydantic&logoColor=white)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-D71F00?style=flat-square)
![uv](https://img.shields.io/badge/uv-DE5FE9?style=flat-square)

### Database & Communication

![SQLite](https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![SSE](https://img.shields.io/badge/Server--Sent_Events-18181B?style=flat-square)
![REST](https://img.shields.io/badge/REST_API-009688?style=flat-square)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)

| Layer | Technology |
| :--- | :--- |
| Frontend Framework | Next.js 16, React 19 |
| UI & Styling | Tailwind CSS 4, shadcn-compatible components |
| State Management | Zustand |
| Animations | Motion |
| Knowledge Visualization | React Flow |
| Backend | Python, FastAPI |
| Agent Orchestration | LangGraph |
| Model Inference | OpenRouter |
| Web Search | Tavily |
| Persistence | SQLite or PostgreSQL |
| Data Validation | Pydantic |
| ORM | SQLAlchemy |
| Real-time Updates | Server-Sent Events |
| Package Managers | pnpm, uv |

---

## Project Structure

```text
Axiom/
│
├── app/                       # Next.js App Router
│   ├── (workspace)/           # Research, library and settings
│   ├── api/axiom/             # Same-origin backend proxy
│   └── page.tsx               # Landing page
│
├── components/
│   ├── agents/                # Agent execution timeline
│   ├── graph/                 # Interactive knowledge graph
│   ├── landing/               # Landing page components
│   ├── reports/               # Research report viewer
│   ├── research/              # Research workspace
│   ├── sources/               # Evidence and citation panel
│   └── ui/                    # Reusable UI primitives
│
├── hooks/                     # Research and voice hooks
├── services/                  # API and research services
├── stores/                    # Zustand state management
├── types/                     # TypeScript data models
├── public/                    # Public visual assets
│
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI application and routes
│   │   ├── pipeline.py        # LangGraph research workflow
│   │   ├── providers.py       # OpenRouter and Tavily providers
│   │   ├── config.py          # Application configuration
│   │   └── db.py              # Database models
│   ├── tests/                 # Backend test suite
│   ├── Dockerfile
│   ├── pyproject.toml
│   └── uv.lock
│
├── screenshots/               # Product and architecture images
├── VERIFICATION.md            # Integration verification
├── package.json
└── README.md
```

---

## Getting Started

Axiom supports an offline research mode, so you can explore the application without purchasing API credits or provisioning cloud infrastructure.

### Prerequisites

- Node.js 22+
- pnpm 11
- Python 3.12+
- uv

### 1. Clone the Repository

```bash
git clone https://github.com/swastikjha008-jpg/Axiom.git
cd Axiom
```

### 2. Start the Backend

Open a terminal from the repository root:

```bash
cd backend
cp .env.example .env
uv sync --locked

uv run uvicorn app.main:create_app --factory \
  --host 127.0.0.1 --port 8000
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
uv run uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8000
```

The default environment uses SQLite and the offline research provider.

Backend API:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Start the Frontend

Open a second terminal from the repository root:

```bash
pnpm install --frozen-lockfile
pnpm dev --hostname 127.0.0.1
```

Open Axiom in your browser:

**http://127.0.0.1:3000**

---

## Enable Live AI Research

Axiom integrates OpenRouter for model inference and Tavily for web search.

Obtain API credentials from:

- [OpenRouter](https://openrouter.ai/)
- [Tavily](https://tavily.com/)

Update `backend/.env`:

```env
PROVIDERS=live

OPENROUTER_API_KEY=your_openrouter_api_key
TAVILY_API_KEY=your_tavily_api_key

PLANNER_MODEL=your_model_id
VERIFIER_MODEL=your_model_id
SYNTHESIZER_MODEL=your_model_id

FRONTEND_URL=http://localhost:3000

APP_ENV=development
AUTH_MODE=local

MAX_CONCURRENT_RESEARCH=2
MAX_RESEARCH_DURATION=600
MAX_SESSION_TOKENS=100000
```

Choose compatible OpenRouter models that support the structured JSON output required by the research agents.

### Optional PostgreSQL Configuration

SQLite is used by default. To configure PostgreSQL, add your database connection string:

```env
DATABASE_URL=postgresql://username:password@host/database?sslmode=require
```

A hosted PostgreSQL database can be provisioned through [Neon](https://neon.tech/).

### Frontend Configuration

For a separate backend address or server-to-server authentication, copy the root `.env.example` to `.env.local`.

```env
AXIOM_BACKEND_URL=http://127.0.0.1:8000
AXIOM_BACKEND_API_KEY=
```

> Keep API keys server-side. Never commit your environment files or expose provider credentials to the browser. Live providers may incur usage costs.

On Vercel, visitors can start research without an account. New sessions appear in the browser that created them. The library holds up to 24 sessions, and browser access to each session lasts for 90 days. The same access rules apply when the frontend uses a shared backend API key.

---

## API Reference

The FastAPI backend exposes the following endpoints:

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Backend health check |
| `POST` | `/research` | Create a research session |
| `GET` | `/research` | List research sessions |
| `GET` | `/research/{id}` | Retrieve session details |
| `PATCH` | `/research/{id}` | Rename or bookmark a session |
| `GET` | `/research/{id}/events` | Stream research events |
| `GET` | `/research/{id}/report` | Retrieve the research report |
| `GET` | `/research/{id}/sources` | Retrieve collected sources |
| `GET` | `/research/{id}/claims` | Retrieve claim assessments |
| `GET` | `/research/{id}/graph` | Retrieve knowledge graph data |
| `POST` | `/research/{id}/cancel` | Cancel an active investigation |
| `POST` | `/research/{id}/retry` | Retry an unsuccessful investigation |
| `DELETE` | `/research/{id}` | Delete a research session |

Follow-up research is created through `POST /research` using the optional `parent_id` field.

Complete interactive API documentation is available at `/docs` when the backend is running.

---

## Engineering Highlights

- Graph-based orchestration with conditional research loops.
- Asynchronous search execution and concurrent evidence discovery.
- Structured, schema-validated model responses.
- Source deduplication and citation identifier validation.
- Configurable research budgets and execution limits.
- Persistent research sessions and event replay.
- Cancellation, retry and interrupted-session recovery.
- Server-side API proxy that protects upstream credentials.
- Deterministic offline providers for development and testing.
- Explicit claim assessment and uncertainty reporting.

---

## Testing & Verification

### Frontend

```bash
pnpm lint
pnpm typecheck
pnpm build
```

### Backend

```bash
cd backend
uv run ruff check .
uv run pytest
```

The repository's [verification report](VERIFICATION.md) documents:

- Passing frontend lint, TypeScript and production build checks.
- Passing Python lint checks.
- 16 passing backend tests.
- Desktop and mobile browser integration checks.
- Research execution, persistence, cancellation and retry.
- Event streaming, reports, citations and graph rendering.

Automated integration verification uses offline and mocked-provider responses. Actual external API calls, PostgreSQL and Docker deployment were outside the documented verification environment.

---

## Roadmap

- [ ] Semantic retrieval with pgvector and embeddings
- [ ] Database migrations with Alembic
- [ ] Durable background job execution
- [ ] Token-level report streaming
- [ ] Backend pause and resume
- [ ] Expanded research evaluation and source-quality scoring
- [ ] Multi-user authentication for public deployment
- [ ] Distributed rate limiting

The current backend runs research jobs in-process. A single application worker is recommended for the existing architecture.

---

## Design Credits

Axiom's interface combines original implementations with design references and adapted components from the developer community.

- [21st.dev](https://21st.dev/) — UI component inspiration
- [Box Loader by Jatin Yadav](https://21st.dev/@jatin-yadav05/components/box-loader)
- [Glyph Mound Voice Input by Kedhareswer](https://21st.dev/@kedhareswer/components/glyph-mound-voice-input)
- [Forest photography by Luca Bravo](https://unsplash.com/photos/misty-forest-landscape-with-evergreen-trees-1ityuURfcQQ)

---

## Author

<div align="center">

### Swastik Jha

Full-Stack Developer · Agentic AI · Web3

[![GitHub](https://img.shields.io/badge/GitHub-swastikjha008--jpg-181717?style=for-the-badge&logo=github)](https://github.com/swastikjha008-jpg)

**Always Building. Always Learning.**

</div>

---

<div align="center">

### Curiosity is the beginning of intelligence.

**Axiom — Research beyond answers.**

If you find this project interesting, consider giving the repository a star ⭐

</div>
