# TESTING.md — WebEase Testing Documentation

> **Rule:** Only record test results actually observed from running commands. Never invent or extrapolate results.

---

## 1. Environment Requirements

- **OS:** Windows (current workspace) or Linux/macOS (CI runs `ubuntu-latest`)
- **Node.js:** 18+ (CI uses Node 20)
- **Package Manager:** `pnpm` (CI uses pnpm 10)
- **Browser (for manual testing):** Chrome / Edge / Brave (MV3); Firefox (post-v1.0 target)

---

## 2. Installation & Setup

```powershell
# From workspace root (d:\MY space\devpost hackathon 1)
pnpm --dir clearpath-extension install
```

*(Note: In CI, `pnpm install --frozen-lockfile` is used inside `clearpath-extension/`.)*

---

## 3. Development & Build Commands

| Purpose | Command (from workspace root) |
|---|---|
| Dev build (Chrome, hot reload) | `pnpm --dir clearpath-extension dev` |
| Dev build (Firefox) | `pnpm --dir clearpath-extension dev:firefox` |
| Production build (Chrome → `dist/`) | `pnpm --dir clearpath-extension build` |
| Production build (Firefox → `dist-firefox/`) | `pnpm --dir clearpath-extension build:firefox` |
| Format code (Prettier) | `pnpm --dir clearpath-extension format` |

---

## 4. Automated Test & Quality Commands

| Check | Command (from workspace root) |
|---|---|
| ESLint | `pnpm --dir clearpath-extension lint` |
| TypeScript check | `pnpm --dir clearpath-extension typecheck` |
| Unit tests (Vitest + jsdom + jest-axe) | `pnpm --dir clearpath-extension test` |
| Watch mode | `pnpm --dir clearpath-extension test:watch` |
| Coverage report (v8) | `pnpm --dir clearpath-extension test:coverage` |

**Test Setup Notes:** `clearpath-extension/tests/setup.ts` mocks `chrome.storage` (`sync`, `local`, `onChanged`), `chrome.runtime`, `chrome.contextMenus`, `chrome.tabs`, and `SpeechSynthesisUtterance`, and registers `jest-axe`'s `toHaveNoViolations` matcher.

---

## 5. Actual Verified Results

### Run: 2026-12-18 (`DEMO-001`: Hackathon Website & `/demo` Extension Simulator)
- **`pnpm --dir web typecheck`** → **PASSED** (exit code `0`)
- **`pnpm --dir web lint`** → **PASSED** (exit code `0`, `No ESLint warnings or errors`)
- **`pnpm --dir web test`** → **PASSED** (exit code `0`, 1 test file, 4 tests passed)
- **`pnpm --dir web build`** → **PASSED** (exit code `0`, `next build` generated 8 routes including `/demo`)

### Run: 2026-12-18 (`WEB-001`: Gemini Migration + `web/` Platform)
- **`pnpm --dir web typecheck`** → **PASSED** (exit code `0`)
- **`pnpm --dir web test`** → **PASSED** (exit code `0`, 1 test file, 4 tests passed)
- **`pnpm --dir web build`** → **PASSED** (exit code `0`, `next build` generated 7 routes)
- **`pnpm --dir clearpath-extension lint`** → **PASSED** (exit code `0`)
- **`pnpm --dir clearpath-extension typecheck`** → **PASSED** (exit code `0`)
- **`pnpm --dir clearpath-extension test`** → **PASSED** (exit code `0`, **21 test files passed, 472 tests passed**, `50.85s`)
- **`pnpm --dir clearpath-extension build`** → **PASSED** (exit code `0`, `dist/` built in `3.56s`)
- **Secret scan:** Confirmed `GEMINI_API_KEY` is absent from `clearpath-extension/dist/` and `web/.next/static/`.

### Run: 2026-12-18 (WebEase MVP Implementation: `AI-001`, `MVP-001`)
- **`pnpm --dir clearpath-extension lint`** → **PASSED** (exit code `0`)
- **`pnpm --dir clearpath-extension typecheck`** → **PASSED** (exit code `0`)
- **`pnpm --dir clearpath-extension test`** → **PASSED** (exit code `0`, **21 test files passed, 471 tests passed**, `41.63s`)
  - Includes new test suites: `extractor.test.ts` (2), `picker.test.ts` (3), `assistant.test.ts` (4), plus 4 new tests in `llm.test.ts`.
- **`pnpm --dir clearpath-extension build`** → **PASSED** (exit code `0`, `dist/` built in `1.84s`)

### Run: 2026-12-18 (Baseline Verification, `clearpath-extension/` v0.7.0)
- **`pnpm --dir clearpath-extension lint`**
  - Result: **PASSED** (exit code `0`, 0 errors)
- **`pnpm --dir clearpath-extension typecheck`**
  - Result: **PASSED** (exit code `0`, 0 errors)
- **`pnpm --dir clearpath-extension test`**
  - Result: **PASSED** (exit code `0`)
  - Scope: **18 test files passed, 458 tests passed**, duration `41.60s`.
  - Test files: `Popup.test.tsx` (85), `complexity.test.ts`, `content-index.test.ts`, `focus.test.ts`, `highlighter.test.ts`, `llm.test.ts` (17), `logo.test.ts` (2), `overlay.test.ts`, `profiles.test.ts`, `reader.test.ts`, `ruler.test.ts` (14), `service-worker.test.ts`, `storage.test.ts`, `symbolData.test.ts` (6), `symbols.test.ts`, `toolbar.test.ts`, `tts.test.ts`, `vocab.test.ts`.
  - Non-fatal environment warning: `[WARN] Issue while reading "C:\Users\Samir\.npmrc". Access is denied. (os error 5)`.

### Not Yet Verified in This Session
- `pnpm --dir clearpath-extension test:coverage` *(upstream `README.md` reports 93% statement / 99.7% branch coverage for v0.7.0, not yet re-run here)*.
- `pnpm --dir clearpath-extension build` *(not yet run here)*.
- Manual Chrome extension E2E verification *(not yet run here)*.

---

## 6. Manual Test Procedures (Chrome)

1. Build the extension: `pnpm --dir clearpath-extension build`
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `clearpath-extension/dist`.
3. Verify **Read Aloud**: Select text → right-click → **Read Aloud**; confirm Shadow DOM toolbar appears, pause/resume/stop work, and popup reflects state.
4. Verify **Reading Mode & Word Highlighting**: Toggle Reading Mode from popup or context menu; verify Escape closes it, focus stays trapped while open, and Read Aloud highlights words in sync.
5. Verify **Focus Tools**: Toggle Reading Ruler (must render above Reading Mode), Paragraph Focus, and Word Complexity (hover and keyboard focus tooltip).
6. Verify **Symbol Overlay & Vocabulary**: Toggle Symbol Overlay (`key` and `all` density); double-click words with Vocabulary Support enabled to confirm offline tooltip appears and Escape dismisses it.
7. Verify **Profiles**: Save a profile, export JSON, confirm `apiKey` is NOT in the exported JSON, and import it back.
8. Verify **Simplify (if LLM configured)**: Select text → right-click → **Simplify**; confirm Shadow DOM overlay displays loading state, result, and copy button.

---

## 7. Known Test Failures
- None in the automated unit test suite as of 2026-12-18.

---

## 8. Regression Testing Requirements
Before completing any task or PR:
1. Run `pnpm --dir clearpath-extension lint`
2. Run `pnpm --dir clearpath-extension typecheck`
3. Run `pnpm --dir clearpath-extension test`
4. For UI changes, verify keyboard navigation and `jest-axe` accessibility checks.
5. For LLM or storage changes, verify `apiKey` is never written to `chrome.storage.sync` or exported profiles.
