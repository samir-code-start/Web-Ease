# DECISIONS.md — WebEase Technical Decision Record

> Record significant architectural, security, and workflow decisions here. Avoid trivial implementation details.

---

### DEC-001: Root-Level Documentation System Above `clearpath-extension/`
- **Date:** 2026-12-18
- **Decision:** Place the 9 WebEase engineering documentation files (`AGENTS.md`, `PROJECT_CONTEXT.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `TASKS.md`, `LOG.md`, `CURRENT_STATUS.md`, `DECISIONS.md`, `TESTING.md`) in the workspace root (`/`), while preserving all existing files inside `clearpath-extension/`.
- **Context and Problem:** The workspace root contained only `.git` and `clearpath-extension/` (an upstream ClearPath v0.7.0 repository). WebEase requires a unified documentation system for multiple AI coding agents without altering or deleting existing upstream files.
- **Alternatives Considered:** Placing docs inside `clearpath-extension/docs/` or overwriting `clearpath-extension/README.md`.
- **Reason for Choosing Solution:** Root-level docs keep WebEase project governance clearly separated from the upstream `clearpath-extension/` codebase and avoid merge conflicts or silent overwrites of existing ClearPath docs.
- **Consequences and Trade-offs:** Agents must be aware that source code lives in `clearpath-extension/` and that `clearpath-extension/docs/ARCHITECTURE.md` is an older upstream snapshot superseded by root `ARCHITECTURE.md`.

---

### DEC-002: Explicit Separation of Implemented Baseline vs. Planned WebEase / Nemotron Features
- **Date:** 2026-12-18
- **Decision:** Document ClearPath v0.7.0 features as **Implemented**, `SUMMARIZE_PAGE` as **Partially Implemented**, and WebEase branding + NVIDIA Nemotron/LiteLLM integration as **Planned**.
- **Context and Problem:** Local AI proxy infrastructure (LiteLLM at `http://127.0.0.1:4000` with `nemotron`) exists in the development environment, and the project is named WebEase, but neither is wired into `clearpath-extension/src/` yet.
- **Alternatives Considered:** Assuming LiteLLM or WebEase branding is already active in code.
- **Reason for Choosing Solution:** Prevents future agents from making false assumptions about `src/lib/llm.ts` or `manifest.json` capabilities.
- **Consequences and Trade-offs:** Requires updating `PROJECT_CONTEXT.md`, `ARCHITECTURE.md`, and `CURRENT_STATUS.md` as soon as `AI-001` and `INFRA-001` are implemented.

---

### DEC-003: Service-Worker-Only LLM Calls & Device-Local API Key Storage
- **Date:** 2026-12-18 (Codifying existing v0.7.0 architecture for future WebEase/LiteLLM work)
- **Decision:** All LLM network requests (including future LiteLLM/Nemotron integration) MUST execute inside `src/background/service-worker.ts` via `src/lib/llm.ts`, and API keys MUST be stored exclusively in `chrome.storage.local` (never `chrome.storage.sync`, exported profiles, or source/docs).
- **Context and Problem:** Content scripts run inside untrusted webpage origins subject to page CSPs; `chrome.storage.sync` replicates data to browser cloud accounts; profiles are exported as plain JSON.
- **Alternatives Considered:** Calling LLM endpoints directly from content scripts or storing keys in `chrome.storage.sync`.
- **Reason for Choosing Solution:** Isolates credentials from host webpages, avoids CSP blocks, and prevents accidental key leakage during profile sharing.
- **Consequences and Trade-offs:** Popup and content scripts must route LLM actions through the service worker via `chrome.runtime` / `chrome.tabs` messaging.
