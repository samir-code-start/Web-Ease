# PROJECT_CONTEXT.md — WebEase Product Context

## 1. Vision & Purpose

**WebEase** is an open-source, privacy-first browser extension designed to make any webpage accessible, readable, and easier to understand.

This workspace builds WebEase on top of the **ClearPath Extension** (`clearpath-extension` v0.7.0) codebase. While the underlying codebase currently carries the ClearPath name and branding, WebEase's goal is to evolve this foundation into a reliable, AI-assisted accessibility companion — including planned integration with local/self-hosted AI infrastructure (NVIDIA Nemotron via LiteLLM) alongside existing browser-native and direct-API capabilities.

---

## 2. Problems WebEase Solves

Modern webpages are frequently built for fast readers with strong working memory and high visual tolerance. This creates barriers for people with:
- Dyslexia, low vision, or visual crowding sensitivity
- Cognitive disabilities, ADHD, or reading fatigue
- Limited vocabulary or non-native language proficiency
- AAC (Augmentative and Alternative Communication) needs

WebEase adapts any webpage on the fly — without requiring accounts, tracking, or central servers.

---

## 3. Target Users

- **End users / readers:** People with dyslexia, cognitive or learning disabilities, ADHD, low vision, or language learners who need calmer, simpler, or spoken web content.
- **Caregivers & educators:** Speech-Language Pathologists (SLPs), AAC specialists, teachers, and family members who configure and share accessibility profiles for clients or loved ones.

---

## 4. Core Capabilities & Implementation Status

### Implemented (ClearPath v0.7.0 Baseline in `clearpath-extension/`)
1. **Read Aloud (`v0.1.0`):** Speaks selected text or full webpage content using the browser's Web Speech API. Includes floating Shadow DOM playback toolbar (pause/resume/stop), configurable voice, rate (`0.5–2.0`), and pitch (`0.5–2.0`). Works offline.
2. **LLM Text Simplification (`v0.2.0`):** Right-click selected text → **Simplify** rewrites text at Grade 3, 5, or 8 reading level via `src/lib/llm.ts` and displays the result in a Shadow DOM overlay (`src/content/overlay.ts`) with copy support and screen-reader live-region announcements. Supports OpenAI (`gpt-4o-mini`), Anthropic (`claude-haiku-4-5-20251001`), and local Ollama (`llama3.2` default).
3. **Reading Mode (`v0.3.0`):** Extracts main article content with `@mozilla/readability`, sanitizes HTML with `DOMPurify`, and renders a full-viewport Shadow DOM reader (`src/content/reader.ts`) with 4 themes (`light`, `dark`, `sepia`, `contrast`), 4 font families (`system`, `serif`, `sans`, `dyslexic` / bundled OpenDyslexic), font size (`16–24px`), line height (`1.5–2.5`), column width (`narrow`, `medium`, `wide`), keyboard focus trapping, and synchronized word-by-word TTS highlighting (`src/content/highlighter.ts`).
4. **Focus Tools (`v0.4.0`):**
   - **Reading Ruler (`src/content/ruler.ts`):** Configurable-color horizontal band following the cursor (renders above Reading Mode).
   - **Paragraph Focus (`src/content/focus.ts`):** Dims non-hovered paragraphs inside Reading Mode.
   - **Word Complexity (`src/content/complexity.ts`):** Underlines complex words using a plainlanguage.gov map and shows simpler alternatives on hover or keyboard focus.
5. **Symbol Overlay (`v0.5.0`):** Places ARASAAC AAC pictogram PNGs above matching words on any page (`src/content/symbols.ts`, `src/content/symbolData.ts`), with `key` (~36 words) and `all` (~100 words) density modes.
6. **Accessibility Profiles (`v0.5.0`):** Save, load, delete, export (JSON), and import up to 10 named profiles (`src/lib/profiles.ts`). API keys are stripped and never exported.
7. **Vocabulary Support (`v0.6.0`):** Double-click any word to view a plain-English definition in a Shadow DOM tooltip (`src/content/vocab.ts`) backed by a bundled 21,881-entry offline `dictionary.json` (derived from Simple English Wiktionary).
8. **Accessibility & Privacy Polish (`v0.7.0`):** Keyboard Escape handling, focus management, ARIA announcements, WCAG AA contrast across popup and reader themes, device-only `apiKey` storage in `chrome.storage.local`, and reduced manifest permissions (`storage`, `contextMenus`).

### Partially Implemented / Stubbed
- **Page Summarization:** `LLMProvider.summarize()` is implemented in `src/lib/llm.ts` and `SUMMARIZE_PAGE` is declared in `src/shared/types.ts`, **but** `SUMMARIZE_PAGE` is not wired up in `src/background/service-worker.ts`, `src/content/index.ts`, or `src/popup/Popup.tsx`.
- **Options Page:** Referenced in `clearpath-extension/docs/ARCHITECTURE.md` (`src/options/index.tsx`), **not** present in `src/` or `manifest.json`.
- **Per-site Preferences:** Mentioned as planned in `clearpath-extension/docs/ARCHITECTURE.md` (`sitePreferences`), **not** in `Settings` in `src/shared/types.ts`.

### Planned (Not Yet Implemented)
- **WebEase Branding & Product Identity:** Updating extension name, icons, UI copy, storage keys, and documentation from ClearPath to WebEase (if desired as part of the Devpost hackathon / WebEase roadmap).
- **NVIDIA Nemotron via LiteLLM Integration:** Adding a LiteLLM / OpenAI-compatible custom endpoint provider in `src/lib/llm.ts` and UI controls in `src/popup/Popup.tsx` to connect to the local LiteLLM proxy (`http://127.0.0.1:4000/v1/chat/completions`, model alias `nemotron`).
- **Onboarding (`v0.8.0` milestone):** First-run welcome screen introducing tools and optional LLM setup.
- **Security Audit & Final Polish (`v0.9.0` milestone):** Comprehensive security review prior to store submission.
- **Store Launch (`v1.0.0` & post-v1.0):** Chrome Web Store listing, followed by Firefox Add-ons support.

---

## 5. Technology Stack

| Layer | Technology |
|---|---|
| Platform | Chrome Extension Manifest V3 (Firefox target planned post-v1.0) |
| Language | TypeScript 5.4.5 (strict mode) |
| Build Tooling | Vite 5.2.12 + `@crxjs/vite-plugin` 2.0.0 |
| Popup UI | React 18.3.1 + Tailwind CSS 3.4.4 |
| Content UI | Vanilla TypeScript DOM + Shadow DOM |
| Article Extraction & Sanitization | `@mozilla/readability` 0.6.0 + `dompurify` 3.4.17 |
| Text-to-Speech | Browser Web Speech API (`speechSynthesis`) |
| LLM Providers (Implemented) | OpenAI (`gpt-4o-mini`), Anthropic (`claude-haiku-4-5-20251001`), Ollama (local) |
| LLM Infrastructure (Configured Externally, Not Yet Integrated) | NVIDIA Nemotron via LiteLLM local proxy (`http://127.0.0.1:4000`) |
| Testing | Vitest 1.6.0 + jsdom + `@testing-library/react` + `jest-axe` |
| Package Manager | pnpm |

---

## 6. Current Maturity & Development Stage

- **Codebase Maturity:** Feature-rich v0.7.0 MVP (`clearpath-extension`) with 458 passing unit tests across 18 test files, clean ESLint, and clean TypeScript compilation.
- **Documentation & Hackathon Stage:** Root-level WebEase engineering documentation is now initialized. The next engineering phase is aligning on WebEase branding/roadmap priorities and integrating NVIDIA Nemotron via LiteLLM + completing v0.8.0+ milestones.
