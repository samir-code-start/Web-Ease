# TASKS.md — WebEase Engineering Task Tracker

**Allowed Statuses:** `NOT STARTED` | `IN PROGRESS` | `BLOCKED` | `COMPLETED` | `VERIFIED`

> **Rule:** Never mark a task `COMPLETED` or `VERIFIED` without concrete evidence (file paths, test output, or command verification).

---

## Active & Upcoming Tasks

| Task ID | Description | Priority | Status | Dependencies | Acceptance Criteria |
|---|---|---|---|---|---|
| **DOC-001** | Inspect workspace and initialize the 9 core WebEase engineering documentation files in the project root without modifying application code. | High | `VERIFIED` | None | All 9 docs (`AGENTS.md`, `PROJECT_CONTEXT.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `TASKS.md`, `LOG.md`, `CURRENT_STATUS.md`, `DECISIONS.md`, `TESTING.md`) exist in root, match actual source code, and existing files are preserved. |
| **INFRA-001** | Resolve repository layout & git strategy (root `.git` vs. nested `clearpath-extension/.git`) and establish WebEase branding scope. | High | `NOT STARTED` | DOC-001 | Decision recorded in `DECISIONS.md`; clean git tracking without nested-repo conflicts; branding plan confirmed. |
| **AI-001** | Add OpenAI-compatible / LiteLLM provider in `clearpath-extension/src/lib/llm.ts` and `src/shared/types.ts` for NVIDIA Nemotron (`http://127.0.0.1:4000/v1/chat/completions`, model alias `nemotron`). | High | `VERIFIED` | DOC-001 | Provider selectable in Popup LLM Settings; requests route through service worker; no hardcoded keys; unit tests in `tests/unit/llm.test.ts` pass. |
| **MVP-001** | Implement WebEase P0/P1 MVP: `getPublicSettings()` isolation, `extractor.ts`, `picker.ts`, `assistant.ts` (Understand This Page, Explain This Element, Guide Me Through a Task, follow-ups, proactive pill), and Popup integration. | High | `VERIFIED` | AI-001 | All 3 P0 flows + proactive pill implemented in Shadow DOM; `lint`, `typecheck`, `test` (471 tests), and `build` pass. |
| **WEB-001** | Build `web/` Next.js + Tailwind public website (`/`), functional WebEase Assistant (`/app`), and server-side Gemini API (`/api/assist`, `/api/health`) via `@google/genai`, and migrate extension from LiteLLM to `WebEaseAPIProvider`. | High | `VERIFIED` | MVP-001 | `web/` typecheck, tests (4/4), and `next build` pass; `clearpath-extension/` lint, typecheck, tests (472/472), and `vite build` pass; `GEMINI_API_KEY` absent from client/extension bundles. |
| **DEMO-001** | Reframe `/` for Hack4Service – AccessHack narrative and build interactive `/demo` Extension Simulator (University Exam Form + Understand/Explain/Guide + Read Aloud/Simplify/Reading Mode/Ruler/Paragraph Focus). | High | `VERIFIED` | WEB-001 | `web/` lint (`next lint`), `typecheck`, `test` (4/4), and `next build` (including `/demo`) pass; pushed to GitHub and deployed to Vercel. |
| **FEAT-001** | Wire up `SUMMARIZE_PAGE` message flow across `service-worker.ts`, `content/index.ts`, `overlay.ts`, and `Popup.tsx`. | Medium | `NOT STARTED` | AI-001 (recommended) | Clicking Summarize Page extracts clean page text, calls `LLMProvider.summarize()`, displays result in Shadow DOM overlay, and passes unit tests. |
| **FEAT-002** | Implement first-run onboarding welcome flow (v0.8.0 milestone). | Medium | `NOT STARTED` | INFRA-001 | Triggered on fresh install; introduces core tools and optional LLM setup; keyboard accessible and WCAG 2.1 AA compliant. |
| **QA-001** | Run production build (`pnpm build`), coverage (`pnpm test:coverage`), and manual Chrome extension verification across real webpages. | High | `NOT STARTED` | DOC-001 | Build succeeds in `clearpath-extension/dist/`; coverage and manual checklist results recorded in `TESTING.md`. |
| **SEC-001** | Perform pre-launch security audit (v0.9.0 milestone): permissions, CSP, DOMPurify, storage isolation, and LLM error handling. | High | `NOT STARTED` | AI-001, FEAT-001, FEAT-002 | Audit checklist completed with zero high/critical findings; documented in `TESTING.md` / `DECISIONS.md`. |

---

## Completed Baseline Reference (Inherited from `clearpath-extension` v0.7.0)

- **BASE-001** (`VERIFIED`): Read Aloud (`v0.1.0`), LLM Simplification (`v0.2.0`), Reading Mode (`v0.3.0`), Focus Tools (`v0.4.0`), Profiles & Symbol Overlay (`v0.5.0`), Vocabulary Support (`v0.6.0`), and Accessibility/Privacy Polish (`v0.7.0`) — verified via `pnpm lint`, `pnpm typecheck`, and `pnpm test` (18 files, 458 tests passing).
