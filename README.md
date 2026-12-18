# WebEase — Use the Web Independently

WebEase is an accessibility-focused platform that helps people understand complex websites, navigate unfamiliar interfaces, and complete online tasks step by step.

## Architecture

- **`web/`** — Next.js + React + Tailwind CSS public website, functional WebEase Assistant (`/app`), and server-side Vercel API (`/api/assist`, `/api/health`) powered by Google Gemini (`@google/genai`).
- **`clearpath-extension/`** — Manifest V3 Chrome extension combining all ClearPath v0.7.0 accessibility tools (Read Aloud, Reading Mode, Focus Tools, Symbol Overlay, Vocabulary, Profiles) with WebEase's live page understanding, element selection/highlighting, step-by-step guidance, and optional proactive suggestion pill.

## Gemini & Vercel Setup

1. Create `web/.env.local` (never commit this file):
   ```bash
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
2. On Vercel, set Root Directory to `web` and add `GEMINI_API_KEY` (and optional `GEMINI_MODEL`) in **Project Settings → Environment Variables**.

## Local Development & Verification

```powershell
# Chrome extension
pnpm --dir clearpath-extension lint
pnpm --dir clearpath-extension typecheck
pnpm --dir clearpath-extension test
pnpm --dir clearpath-extension build

# Web app & Gemini API
pnpm --dir web install
pnpm --dir web typecheck
pnpm --dir web test
pnpm --dir web build
pnpm --dir web dev
```

Load `clearpath-extension/dist` in `chrome://extensions` (Developer mode → Load unpacked) and select **WebEase Cloud (Gemini)** in LLM Settings.

## Documentation

- [AGENTS.md](AGENTS.md) — AI agent instructions & continuity protocol
- [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) — Product vision & scope
- [ARCHITECTURE.md](ARCHITECTURE.md) — Technical architecture
- [CURRENT_STATUS.md](CURRENT_STATUS.md) — Latest verified state
- [TASKS.md](TASKS.md) — Task tracker
- [LOG.md](LOG.md) — Development log
- [TESTING.md](TESTING.md) — Test results & manual QA procedures
