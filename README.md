# Axiom

Axiom is a research workspace with a Next.js frontend and a FastAPI backend. Submit a question and follow planning, evidence collection, claim assessment, and report writing. The application saves backend sessions and bookmarks in the configured database. Browser storage holds appearance settings and sessions started from the homepage sample.

## Run locally

Use Node.js 22 or newer, pnpm 11, Python 3.12 or newer, and uv.

```powershell
# Terminal 1, starting at the project root
cd backend
Copy-Item .env.example .env
uv sync --locked
uv run uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8000
```

```powershell
# Terminal 2, starting at the project root
pnpm install --frozen-lockfile
pnpm dev --hostname 127.0.0.1
```

Open [the workspace](http://127.0.0.1:3000). Submit a question for a backend run or select **Run this demo** for the illustrated homepage sample. The default backend example uses SQLite and the offline provider, so the complete pipeline runs without external API keys. The reports label the sample evidence.

The composer accepts typing and voice dictation on the homepage and the new research page. Use the microphone button and stop dictation to review or edit the draft before submitting. Dictation uses the browser’s [SpeechRecognition API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition). The backend receives the submitted text.

To use live research, set `PROVIDERS=live` in `backend/.env` and supply the OpenRouter and Tavily credentials and model names listed there. For a separate backend URL or API-key authentication, copy the root `.env.example` to `.env.local` and configure the server-side connection. Keep the workspace on a trusted interface. Public deployments need frontend user authentication and a way to map users to upstream identities.

## Verification

```bash
pnpm lint
pnpm build
pnpm typecheck
cd backend
uv run ruff check
uv run pytest
```

The release archive includes browser screenshots and verification results in `screenshots/` and `VERIFICATION.md`.

## Components and styles

- `app/` contains the Next.js App Router pages and shared styles in `app/globals.css`.
- `components/ui/` holds shadcn-compatible primitives and the supplied `box-loader.tsx`. The `@/components/ui` alias lets shadcn registry components import shared primitives consistently. The Box Loader takes no props and needs only React and its colocated stylesheet.
- `components.json` configures the shadcn CLI and points to Tailwind CSS 4's global stylesheet. This project is already initialized. Use `pnpm dlx shadcn@latest add <component>` to add a primitive.

For a fresh app, run `pnpm create next-app@latest my-app --typescript --tailwind --app --no-src-dir --import-alias "@/*"`, then run `pnpm dlx shadcn@latest init` from that app. To add Tailwind 4 manually, install `tailwindcss`, `@tailwindcss/postcss`, and `postcss`, register `@tailwindcss/postcss` in `postcss.config.mjs`, and import `tailwindcss` at the top of `app/globals.css`. The [shadcn Next.js guide](https://ui.shadcn.com/docs/installation/next) and [Tailwind Next.js guide](https://tailwindcss.com/docs/installation/framework-guides/nextjs) cover both setups.

## FastAPI integration

The browser calls the same-origin Next.js route at `/api/axiom`. It forwards requests to FastAPI and keeps the upstream API key on the server. The workspace reads the event stream as research progresses and loads the saved report, sources, claims, and graph when the run finishes. Follow-ups create a linked session. The backend supports cancellation and retry, and the local homepage sample also supports pause and resume.

## Design credits

- [Box Loader by Jatin Yadav](https://21st.dev/@jatin-yadav05/components/box-loader), adapted to the Axiom palette.
- [Notion theme reference](https://21st.dev/community/sites/www.notion.com?section=theme), used for spacing, neutral surfaces, and pill controls.
- [Attio design reference](https://21st.dev/community/sites/www.attio.com), used for the updated spacing, navigation, and product presentation.
- [PocketBase hero and navigation](https://21st.dev/community/sites/pocketbase.io?section=01-section), used as a reference for the centered introduction, feature strip, and interactive Axiom workspace preview.
- [Glyph Mound Voice Input by Kedhareswer](https://21st.dev/@kedhareswer/components/glyph-mound-voice-input), adapted to support typing and live browser dictation.
- 21st.dev references for the original local implementations include [Animated Tabs](https://21st.dev/@ibelick/components/animated-tabs), [AI Search Hero](https://21st.dev/@abushaidislam7/components/ai-search-hero), and [Dashboard Shell](https://21st.dev/@isaiahbjork/components/app-dashboard-shell). The registry's code allowance blocked source downloads.
- [Forest photograph by Luca Bravo](https://unsplash.com/photos/misty-forest-landscape-with-evergreen-trees-1ityuURfcQQ) via Unsplash.
- `public/axiom-optic.webp` was generated with built-in ImageGen for the updated homepage. Prompt below.

> Use case: stylized-concept. Asset type: original hero artwork for a premium research software website, square crop. An optical instrument made of very thin clear glass fins and brushed aluminum forming a single large off-axis torus, like a precision interferometer revealing invisible patterns. One continuous ring with layered concentric grooves and subtle diffraction ridges, floating just above a seamless deep cobalt blue studio background. Large sculptural subject centered slightly right and a little above center, fully legible silhouette with space at edges. Deep midnight-indigo shadows, saturated electric cobalt behind the object, icy silver-blue specular reflections, slight fine-film grain. High-end experimental product photography, off-angle macro camera view, clean editorial composition and carefully controlled directional lighting. Strong sculptural geometry, restrained color; no nebula, no floating UI cards, no orbs, no text, no symbols, no logo, no watermark.
