# ARCHITECTURE.md — WebEase Technical Architecture

> Based on direct inspection of `clearpath-extension/` (v0.7.0). See also [clearpath-extension/docs/ARCHITECTURE.md](clearpath-extension/docs/ARCHITECTURE.md) (note: that upstream doc reflects an earlier v0.2–v0.3 snapshot; this document reflects the actual current source code).

---

## 1. High-Level Architecture

WebEase (built on `clearpath-extension`) is a **Manifest V3 (MV3) browser extension**. MV3 enforces strict process and memory isolation across three JavaScript contexts that communicate exclusively via `chrome.runtime` / `chrome.tabs` message passing and `chrome.storage`:

```mermaid
flowchart LR
    Popup["Popup UI<br/>(React 18 + Tailwind)<br/>src/popup/Popup.tsx"]
    SW["Background Service Worker<br/>(Message Hub + Context Menus + LLM)<br/>src/background/service-worker.ts"]
    CS["Content Script<br/>(DOM + Shadow DOM Modules)<br/>src/content/index.ts"]
    Storage["Chrome Storage<br/>sync: settings & profiles<br/>local: apiKey"]
    LLM["External / Local LLM APIs<br/>OpenAI | Anthropic | Ollama<br/>(Planned: LiteLLM -> Nemotron)"]

    Popup <-->|"chrome.runtime.sendMessage"| SW
    SW <-->|"chrome.tabs.sendMessage /<br/>chrome.runtime.onMessage"| CS
    Popup <-->|"getSettings / setSettings"| Storage
    CS <-->|"getSettings / setSettings"| Storage
    SW -->|"getSettings"| Storage
    SW -->|"fetch() via src/lib/llm.ts"| LLM
```

**Core architectural rule:** The Background Service Worker (`src/background/service-worker.ts`) is the central message hub. The Popup and Content Script do not message each other directly; requests from the Popup are routed via `forwardToActiveTab()`, and state change broadcasts from the Content Script pass through `chrome.runtime.sendMessage`.

---

## 2. Project Structure

```text
d:\MY space\devpost hackathon 1\
├── AGENTS.md, PROJECT_CONTEXT.md, ARCHITECTURE.md, ROADMAP.md,
│   TASKS.md, LOG.md, CURRENT_STATUS.md, DECISIONS.md, TESTING.md
└── clearpath-extension/
    ├── manifest.json                 # MV3 manifest (v0.7.0, storage + contextMenus)
    ├── package.json                  # Scripts & dependencies (pnpm)
    ├── vite.config.ts                # Vite + CRXJS build, injects __APP_VERSION__
    ├── vitest.config.ts              # Vitest + jsdom + tests/setup.ts
    ├── public/
    │   ├── dictionary.json           # 21,881-entry offline Wiktionary dictionary
    │   ├── fonts/                    # DMSans, DMSerifDisplay, OpenDyslexic (.woff2)
    │   ├── icons/                    # Extension icons (16, 32, 48, 128, SVG)
    │   └── symbols/                  # 99 ARASAAC PNGs + index.json
    ├── scripts/
    │   ├── build-dictionary.js       # Offline dictionary generator
    │   └── fetch-symbols.js          # ARASAAC symbol downloader
    ├── src/
    │   ├── background/
    │   │   └── service-worker.ts     # Context menus, message routing, LLM calls
    │   ├── content/
    │   │   ├── index.ts              # Coordinator, page text extractor, message listener
    │   │   ├── tts.ts                # Web Speech API controller
    │   │   ├── toolbar.ts            # Floating TTS playback toolbar (Shadow DOM)
    │   │   ├── overlay.ts            # Simplify result panel (Shadow DOM)
    │   │   ├── reader.ts             # Reading Mode (Readability + DOMPurify + Shadow DOM)
    │   │   ├── highlighter.ts        # Binary-search word-level TTS highlighting
    │   │   ├── ruler.ts              # Cursor-following reading ruler (Shadow DOM)
    │   │   ├── focus.ts              # Paragraph focus dimming inside Reading Mode
    │   │   ├── complexity.ts         # Complex word underlines + hover/keyboard tooltip
    │   │   ├── symbolData.ts         # Word-to-PNG mapping (key ~36 / all ~100 words)
    │   │   ├── symbols.ts            # DOM text-node wrapper for AAC pictograms
    │   │   └── vocab.ts              # Double-click offline dictionary tooltip (Shadow DOM)
    │   ├── lib/
    │   │   ├── llm.ts                # LLMProvider interface & provider implementations
    │   │   ├── profiles.ts           # Named profile CRUD + JSON export/import
    │   │   └── storage.ts            # chrome.storage.sync & chrome.storage.local wrappers
    │   ├── popup/
    │   │   ├── index.html, index.tsx, index.css
    │   │   └── Popup.tsx             # React popup UI
    │   ├── shared/
    │   │   ├── logo.ts               # Inline SVG logo builder
    │   │   └── types.ts              # Settings, Profile, Message union, defaults
    │   └── globals.d.ts              # __APP_VERSION__ type declaration
    └── tests/
        ├── setup.ts                  # Chrome API & SpeechSynthesisUtterance mocks
        └── unit/                     # 18 Vitest test files (458 tests)
```

---

## 3. Component Responsibilities

### Background Service Worker (`src/background/service-worker.ts`)
- Registers 8 context menu items on `chrome.runtime.onInstalled`: `clearpath-read-aloud`, `clearpath-simplify`, `clearpath-reading-mode`, `clearpath-ruler`, `clearpath-focus`, `clearpath-complexity`, `clearpath-symbols`, `clearpath-vocab`.
- Handles `clearpath-simplify` clicks: sends `SIMPLIFY_LOADING` to the tab, reads `Settings` via `getSettings()`, calls `createProvider(settings).simplify(text, settings.readingLevel)`, and sends `SIMPLIFY_RESULT` or `SIMPLIFY_ERROR` back to the tab.
- Routes popup-to-content messages (`TTS_*`, `TOGGLE_*`, `GET_*`) to the active tab via `forwardToActiveTab()`.
- Relays content-to-popup state broadcasts (`*_STATE_CHANGED`).

### Content Script (`src/content/index.ts` & Modules)
- Initializes all 10 feature modules at load time and restores persisted toggle states (`rulerEnabled`, `focusEnabled`, `complexityEnabled`, `symbolsEnabled`, `vocabEnabled`) from `getSettings()`.
- Isolates injected UI (`toolbar`, `overlay`, `reader`, `ruler`, `vocab` tooltip) inside **Shadow DOM** hosts with `z-index: 2147483647`.
- `reader.ts` clones the document, runs `@mozilla/readability`, sanitizes the extracted HTML with `DOMPurify`, manages `inert` siblings and keyboard focus trapping (Escape closes), and coordinates with `highlighter.ts`, `focus.ts`, and `complexity.ts`.
- `vocab.ts` lazily fetches `chrome.runtime.getURL('dictionary.json')` on the first double-click and caches the promise for the session.

### Popup (`src/popup/Popup.tsx`)
- React 18 UI (`index.tsx` mounts `Popup`).
- Queries current tab states (`GET_TTS_STATE`, `GET_READER_STATE`, `GET_FOCUS_TOOLS_STATE`, `GET_SYMBOLS_STATE`, `GET_VOCAB_STATE`) on open and subscribes to `*_STATE_CHANGED` messages.
- Persists user preferences via `setSettings()` and manages profiles via `src/lib/profiles.ts`.

---

## 4. Data & Communication Flow

### Simplify Flow (Context Menu → LLM → Overlay)
```mermaid
sequenceDiagram
    participant User
    participant SW as Service Worker
    participant LLM as LLM Provider (llm.ts)
    participant CS as Content Script (overlay.ts)

    User->>SW: Right-click selection -> "Simplify"
    SW->>CS: SIMPLIFY_LOADING
    CS-->>User: Show loading spinner in Shadow DOM
    SW->>SW: getSettings() (sync + local apiKey)
    SW->>LLM: createProvider(settings).simplify(text, level)
    alt Success
        LLM-->>SW: Simplified text
        SW->>CS: SIMPLIFY_RESULT { simplified }
        CS-->>User: Render result + aria-live announcement
    else Error
        LLM-->>SW: Error
        SW->>CS: SIMPLIFY_ERROR { error }
        CS-->>User: Render error message
    end
```

### Message Contract (`src/shared/types.ts`)
- **Implemented & wired:** `TTS_SPEAK`, `TTS_SPEAK_SELECTION`, `TTS_SPEAK_PAGE`, `TTS_ACTION`, `TTS_STATE_CHANGED`, `GET_TTS_STATE`, `SIMPLIFY_LOADING`, `SIMPLIFY_RESULT`, `SIMPLIFY_ERROR`, `TOGGLE_READING_MODE`, `GET_READER_STATE`, `READER_STATE_CHANGED`, `TOGGLE_RULER`, `TOGGLE_FOCUS`, `TOGGLE_COMPLEXITY`, `GET_FOCUS_TOOLS_STATE`, `FOCUS_TOOLS_STATE_CHANGED`, `TOGGLE_SYMBOLS`, `GET_SYMBOLS_STATE`, `SYMBOLS_STATE_CHANGED`, `TOGGLE_VOCAB`, `GET_VOCAB_STATE`, `VOCAB_STATE_CHANGED`.
- **Defined in `types.ts` but NOT wired up yet:** `SIMPLIFY_TEXT`, `SUMMARIZE_PAGE`.

---

## 5. AI / LLM Integration

### Currently Implemented (`src/lib/llm.ts`)
`LLMProvider` exposes `simplify(text, level)` and `summarize(text)`:
- `OpenAIProvider`: `POST https://api.openai.com/v1/chat/completions` (`gpt-4o-mini`, `Bearer` token).
- `AnthropicProvider`: `POST https://api.anthropic.com/v1/messages` (`claude-haiku-4-5-20251001`, `x-api-key` header).
- `OllamaProvider`: `POST ${ollamaUrl}/api/chat` (default `http://localhost:11434`, model `llama3.2`, `stream: false`).
- `NoProvider`: rejects with `'No LLM provider configured. Add an API key in the ClearPath popup.'`.

### External AI Infrastructure (Configured Locally, Not Yet Integrated)
The development environment has an external AI proxy configured for **NVIDIA Nemotron via LiteLLM**:
- **LLM Provider:** NVIDIA
- **Access Layer:** LiteLLM local proxy
- **Proxy Address:** `http://127.0.0.1:4000`
- **Endpoint:** `/v1/chat/completions` (OpenAI-compatible)
- **Model Alias:** `nemotron`

**Integration Status:** **NOT INTEGRATED.** `src/lib/llm.ts` and `src/shared/types.ts` do not yet have a `litellm` / `nemotron` / custom OpenAI-compatible provider option. When integrated, it must run in the background service worker, never hardcode API/master keys in extension source, and read any required token from `chrome.storage.local` (or local user configuration) via environment/runtime configuration without exposing secrets.

---

## 6. Storage, Auth & Security Boundaries

- **Authentication/Authorization:** None. There are no user accounts or backend servers.
- **Storage Split (`src/lib/storage.ts`):**
  - `chrome.storage.sync`: Stores `settings` (excluding `apiKey`) and `clearpath_profiles` (max 10 profiles, `apiKey` stripped).
  - `chrome.storage.local`: Stores `apiKey` only on the local device. Legacy `apiKey` values found in `sync` are automatically migrated to `local` and deleted from `sync` on first `getSettings()` call.
- **Manifest Permissions (`manifest.json`):** Only `storage` and `contextMenus`. Content scripts match `http://*/*` and `https://*/*`.
- **HTML Sanitization:** `reader.ts` passes Readability output through `DOMPurify.sanitize()` before injecting into the Shadow DOM.
