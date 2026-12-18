# ROADMAP.md — WebEase Development Roadmap

This roadmap reflects the verified v0.7.0 baseline in `clearpath-extension/` and defines realistic next phases for WebEase.

---

## Completed Baseline Phases (ClearPath v0.1.0 – v0.7.0)

| Phase | Version | Scope | Status |
|---|---|---|---|
| Phase 1 | v0.1.0 | Read Aloud (Web Speech API, floating Shadow DOM toolbar, popup controls) | **Completed** |
| Phase 2 | v0.2.0 | LLM Simplification (OpenAI, Anthropic, Ollama; Shadow DOM overlay) | **Completed** |
| Phase 3 | v0.3.0 | Reading Mode (Readability, 4 themes, OpenDyslexic, word-level TTS highlight) | **Completed** |
| Phase 4 | v0.4.0 | Focus Tools (reading ruler, paragraph focus, word complexity underlines) | **Completed** |
| Phase 5 | v0.5.0 | Profiles (save/load/export/import, max 10) & Symbol Overlay (ARASAAC) | **Completed** |
| Phase 6 | v0.6.0 | Vocabulary Support (offline 21,881-entry Wiktionary dictionary tooltip) | **Completed** |
| Phase 7 | v0.7.0 | Polish (WCAG AA contrast, keyboard/focus trap, DOMPurify, local-only `apiKey`) | **Completed** |

---

## Upcoming Development Phases

### Phase 8: WebEase Foundation & Nemotron/LiteLLM Integration (Target: v0.8.0-alpha)
- **Priority:** High
- **Estimated Duration:** 3–5 days
- **Dependencies:** Phase 7 (v0.7.0 baseline), working local LiteLLM proxy (`http://127.0.0.1:4000`)
- **Features & Milestones:**
  1. **WebEase Brand & Repo Alignment:** Decide and apply WebEase naming/branding across manifest, popup, overlays, and repo root git structure (resolving nested `.git` if appropriate).
  2. **LiteLLM / NVIDIA Nemotron Provider:** Add an OpenAI-compatible custom/LiteLLM provider in `src/lib/llm.ts` supporting `http://127.0.0.1:4000/v1/chat/completions` with model alias `nemotron`, configurable in `Popup.tsx` without exposing secrets.
  3. **Wire Up `SUMMARIZE_PAGE`:** Connect the already-implemented `LLMProvider.summarize()` method and `SUMMARIZE_PAGE` message type to the service worker, content script, and popup/context menu.
- **Acceptance Criteria:**
  - Users can select LiteLLM/Nemotron in popup settings and simplify/summarize selected text or pages via the local proxy.
  - No API keys or master keys appear in source code, sync storage, or exported profiles.
  - `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` all pass with new unit tests covering the new provider and summarize flow.

### Phase 9: First-Run Onboarding (Target: v0.8.0)
- **Priority:** Medium
- **Estimated Duration:** 3–4 days
- **Dependencies:** Phase 8
- **Features & Milestones:**
  - First-run welcome page/modal introducing Read Aloud, Reading Mode, Focus Tools, Symbols, Vocabulary, and optional LLM setup.
  - Interactive quick-start accessibility preset selection.
- **Acceptance Criteria:**
  - Shown once on fresh install (`chrome.runtime.onInstalled` reason `'install'`), dismissible via keyboard (Escape), and WCAG 2.1 AA compliant.

### Phase 10: Security Audit & Pre-Launch Polish (Target: v0.9.0)
- **Priority:** High
- **Estimated Duration:** 3–5 days
- **Dependencies:** Phase 8, Phase 9
- **Features & Milestones:**
  - Full security review of permissions, CSP, Shadow DOM boundaries, `DOMPurify` config, storage migration, and LLM request/error handling.
  - Manual E2E verification across diverse real-world websites (news, docs, SPAs) in Chrome.
  - Fix any edge-case bugs found during E2E testing.
- **Acceptance Criteria:**
  - Zero critical/high security findings.
  - Manual regression checklist in [TESTING.md](TESTING.md) passes 100%.

### Phase 11: Chrome Web Store Launch & Post-v1.0 Firefox Support (Target: v1.0.0+)
- **Priority:** Medium
- **Estimated Duration:** 2–4 days (plus store review time)
- **Dependencies:** Phase 10
- **Features & Milestones:**
  - Prepare Chrome Web Store listing assets, privacy declarations, and release package.
  - Post-v1.0: Validate `pnpm build:firefox` (`dist-firefox`) and publish to Firefox Add-ons.
- **Acceptance Criteria:**
  - Production build passes CI, privacy policy matches `manifest.json` permissions and behavior, and store submission succeeds.
