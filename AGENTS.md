# AGENTS.md — AI Agent Instructions for WebEase

> **Mandatory:** Every AI coding agent (Nemotron, Claude Code, Gemini, or others) and human contributor MUST read this document before starting any development work on WebEase.

---

## 1. Mandatory Development Continuity Protocol

### Before Starting Development
1. Read [AGENTS.md](AGENTS.md) (this file).
2. Read [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) to understand product scope and implemented vs. planned features.
3. Read [CURRENT_STATUS.md](CURRENT_STATUS.md) for the latest verified state, blockers, and immediate next task.
4. Inspect relevant source files directly — never rely on memory or assumptions.
5. Check [TASKS.md](TASKS.md) for the current task, its dependencies, and its acceptance criteria.

### During Development
1. Work strictly within the scope of the assigned task.
2. Update [TASKS.md](TASKS.md) when task status changes (`NOT STARTED` → `IN PROGRESS` → `BLOCKED` / `COMPLETED` → `VERIFIED`).
3. Record important architectural or design decisions in [DECISIONS.md](DECISIONS.md).
4. Run appropriate checks (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`) after changes.
5. Preserve existing functionality, comments, and documentation unless explicitly part of the task.

### Before Ending a Development Session
1. Update [LOG.md](LOG.md) with a chronological entry for the work performed.
2. Update [CURRENT_STATUS.md](CURRENT_STATUS.md) with the latest verified state.
3. Update [TASKS.md](TASKS.md) with accurate statuses (never mark `COMPLETED` or `VERIFIED` without evidence).
4. Update [TESTING.md](TESTING.md) with actual commands run and observed results.
5. Update [DECISIONS.md](DECISIONS.md) if significant architectural decisions were made.
6. Record the exact next development task in [CURRENT_STATUS.md](CURRENT_STATUS.md) and [LOG.md](LOG.md).

**A development session is NOT complete until all documentation updates are saved.**

---

## 2. Repository Structure & Conventions

### Workspace Layout
- Root directory (`/`): Holds WebEase project-level engineering documentation (`AGENTS.md`, `PROJECT_CONTEXT.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `TASKS.md`, `LOG.md`, `CURRENT_STATUS.md`, `DECISIONS.md`, `TESTING.md`).
- Extension codebase (`clearpath-extension/`): The Manifest V3 browser extension (currently at ClearPath v0.7.0 baseline).
  - `clearpath-extension/src/background/` — Background service worker.
  - `clearpath-extension/src/content/` — Content script modules injected into webpages.
  - `clearpath-extension/src/popup/` — React + Tailwind CSS extension popup UI.
  - `clearpath-extension/src/lib/` — Shared logic (`llm.ts`, `storage.ts`, `profiles.ts`).
  - `clearpath-extension/src/shared/` — Shared TypeScript types (`types.ts`) and SVG logo (`logo.ts`).
  - `clearpath-extension/tests/unit/` — Vitest unit tests and `tests/setup.ts`.
  - `clearpath-extension/public/` — Static assets (icons, fonts, ARASAAC symbols, `dictionary.json`).
  - `clearpath-extension/scripts/` — Data build scripts (`build-dictionary.js`, `fetch-symbols.js`).
  - `clearpath-extension/docs/` — Upstream ClearPath documentation (`docs/ARCHITECTURE.md`, `docs/badges/`).

### Coding Standards
- **Language:** TypeScript 5 (`strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`). No plain `.js` files in `src/`.
- **Formatting & Linting:** ESLint (`pnpm lint`) and Prettier (`pnpm format`). Follow `.eslintrc.cjs` and `.prettierrc`.
- **Naming:** PascalCase for React component files (`Popup.tsx`), camelCase for utility/content modules (`storage.ts`, `reader.ts`).
- **UI Isolation:** All UI injected into webpages by content scripts MUST use **Shadow DOM** (`attachShadow({ mode: 'open' })`). Never inject global styles directly into the host page DOM (except scoped minimal classes where explicitly designed, such as `symbols.ts` / `complexity.ts`).
- **Accessibility (Required):** All extension UI (popup, reader, overlays, tooltips) must support keyboard navigation, appropriate ARIA attributes, screen reader announcements (`aria-live`), `prefers-reduced-motion`, and WCAG 2.1 AA contrast ratios.
- **Sanitization:** Any HTML extracted from webpages and rendered in extension UI (e.g., Reading Mode) MUST be sanitized with `DOMPurify`.
- **Version:** `clearpath-extension/manifest.json` is the single source of truth for the extension version (`__APP_VERSION__` is injected by Vite).

---

## 3. Rules for Inspecting Code Before Modifying

1. **Read before editing:** Always read the target file and its corresponding unit test file in `clearpath-extension/tests/unit/` before making changes.
2. **Trace message flows:** Because MV3 separates `popup`, `background`, and `content` contexts, verify message types in `src/shared/types.ts` and handlers in both `src/background/service-worker.ts` and `src/content/index.ts`.
3. **Check storage boundaries:** Always use `src/lib/storage.ts` wrappers (`getSettings`, `setSettings`) rather than calling `chrome.storage` directly.

---

## 4. Security & Privacy Requirements

1. **No server / no telemetry:** WebEase/ClearPath collects zero analytics, telemetry, or browsing history.
2. **API key isolation:** User LLM API keys MUST only be stored in `chrome.storage.local` (device-only), NEVER in `chrome.storage.sync`, NEVER in exported profiles (`src/lib/profiles.ts`), and NEVER hardcoded in source code or documentation.
3. **Secrets in docs & code:** Never commit or write actual API keys, master keys, or tokens into any file. Always refer to environment variable names (e.g., `LITELLM_API_KEY`, `NVIDIA_API_KEY`) or user-configured local storage fields.
4. **Minimal permissions:** `manifest.json` currently requests only `storage` and `contextMenus`. Do not add permissions (e.g., `tabs`, `scripting`, `activeTab`, host permissions) without explicit architectural justification and documentation in [DECISIONS.md](DECISIONS.md).
5. **LLM calls in service worker:** All network calls to LLM providers must run in the background service worker (`src/background/service-worker.ts` via `src/lib/llm.ts`), never from content scripts, to respect host page CSPs and isolate credentials.

---

## 5. Testing Expectations

- Every change in `clearpath-extension/src/` must have corresponding unit tests in `clearpath-extension/tests/unit/`.
- Run `pnpm lint`, `pnpm typecheck`, and `pnpm test` in `clearpath-extension/` before considering any code change complete.
- Never invent, extrapolate, or falsify test results. Report exact command outputs in [TESTING.md](TESTING.md) and [LOG.md](LOG.md).

---

## 6. Dependency Management Rules

- Package manager: **pnpm** (CI uses pnpm 10, Node 20). Do not mix `npm` or `yarn` lockfiles.
- Do not install, upgrade, or remove dependencies unless required by an approved task and recorded in [DECISIONS.md](DECISIONS.md).
- Keep bundle size and offline-first capability in mind; prefer zero-dependency or already-bundled utilities where possible.

---

## 7. Git & Version-Control Precautions

- **Nested Git Repository Warning:** The workspace root (`d:\MY space\devpost hackathon 1\`) has a `.git` directory (currently with no commits), AND `clearpath-extension/` has its own `.git` directory pointing to `clearpath-ext/clearpath-extension`.
  - Be careful which repository you run `git` commands in (`git status` at root vs. `git -C clearpath-extension status`).
  - Do not accidentally commit secrets, `.env` files, `dist/`, or `node_modules/`.
- Use conventional commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`) when committing changes.

---

## 8. Working With Multiple AI Coding Agents

- **Single source of truth:** Never rely on prior chat history or model-specific memory. All state lives in the repository's markdown docs and source code.
- **No silent overwrites:** Append to [LOG.md](LOG.md) and [DECISIONS.md](DECISIONS.md); never delete historical entries.
- **Honest status reporting:** Distinguish clearly between **Implemented**, **Partially Implemented**, and **Planned** features. If something is untested or unknown, label it explicitly.
