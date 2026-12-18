// ── TTS ──────────────────────────────────────────────────────────────────────

export type TTSAction = 'play' | 'pause' | 'resume' | 'stop'
export type TTSState = 'idle' | 'playing' | 'paused'

// ── Settings ──────────────────────────────────────────────────────────────────

export type ReadingLevel = 3 | 5 | 8
export type LLMProviderName = 'openai' | 'anthropic' | 'ollama' | 'webease' | 'none'
export type SymbolDensity = 'key' | 'all'

export type ReaderFont = 'system' | 'serif' | 'sans' | 'dyslexic'
export type ReaderTheme = 'light' | 'dark' | 'sepia' | 'contrast'
export type ReaderColumnWidth = 'narrow' | 'medium' | 'wide'

export interface Settings {
  ttsVoice: string
  ttsRate: number // 0.5 – 2.0
  ttsPitch: number // 0.5 – 2.0
  llmProvider: LLMProviderName
  apiKey: string
  ollamaUrl: string
  ollamaModel: string
  webeaseApiUrl: string
  readingLevel: ReadingLevel
  proactiveEnabled: boolean
  symbolsEnabled: boolean
  symbolDensity: SymbolDensity
  vocabEnabled: boolean
  // Reading Mode
  readerFont: ReaderFont
  readerFontSize: number // 16 | 18 | 20 | 22 | 24
  readerLineHeight: number // 1.5 | 1.75 | 2.0 | 2.5
  readerTheme: ReaderTheme
  readerColumnWidth: ReaderColumnWidth
  // Focus Tools
  rulerEnabled: boolean
  rulerColor: string // hex color
  focusEnabled: boolean
  complexityEnabled: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  ttsVoice: '',
  ttsRate: 1.0,
  ttsPitch: 1.0,
  llmProvider: 'none',
  apiKey: '',
  ollamaUrl: 'http://localhost:11434',
  ollamaModel: 'llama3.2',
  webeaseApiUrl: 'http://localhost:3000',
  readingLevel: 5,
  proactiveEnabled: true,
  symbolsEnabled: false,
  symbolDensity: 'key',
  vocabEnabled: false,
  // Reading Mode
  readerFont: 'system',
  readerFontSize: 18,
  readerLineHeight: 1.75,
  readerTheme: 'light',
  readerColumnWidth: 'medium',
  // Focus Tools
  rulerEnabled: false,
  rulerColor: '#FFD700',
  focusEnabled: false,
  complexityEnabled: false,
}

// ── Profiles ──────────────────────────────────────────────────────────────────

export interface Profile {
  id: string
  name: string
  settings: Partial<Settings>
  createdAt: number
}

// ── WebEase Snapshots & Task Guidance ─────────────────────────────────────────

export interface InteractiveElementInfo {
  id: string
  tag: string
  role: string
  label: string
  type?: string
  href?: string
  required?: boolean
}

export interface PageSnapshot {
  title: string
  url: string
  headings: string[]
  textExcerpt: string
  elements: InteractiveElementInfo[]
}

export interface ElementSnapshot {
  tag: string
  role: string
  label: string
  type?: string
  placeholder?: string
  required?: boolean
  disabled?: boolean
  href?: string
  sectionContext?: string
}

export interface TaskStep {
  stepNumber: number
  instruction: string
  explanation: string
  elementId: string | null
}

export interface TaskGuideResult {
  summary: string
  steps: TaskStep[]
}

export type WebEaseMode = 'understand' | 'explain' | 'guide'

// ── Messages ──────────────────────────────────────────────────────────────────

export type Message =
  | { type: 'TTS_SPEAK'; payload: { text: string } }
  | { type: 'TTS_SPEAK_SELECTION' }
  | { type: 'TTS_SPEAK_PAGE' }
  | { type: 'TTS_ACTION'; payload: { action: TTSAction } }
  | { type: 'TTS_STATE_CHANGED'; payload: { state: TTSState } }
  | { type: 'GET_TTS_STATE' }
  | { type: 'SIMPLIFY_TEXT'; payload: { text: string; level: ReadingLevel } }
  | { type: 'SIMPLIFY_LOADING' }
  | { type: 'SIMPLIFY_RESULT'; payload: { simplified: string } }
  | { type: 'SIMPLIFY_ERROR'; payload: { error: string } }
  | { type: 'TOGGLE_READING_MODE' }
  | { type: 'GET_READER_STATE' }
  | { type: 'READER_STATE_CHANGED'; payload: { enabled: boolean } }
  | { type: 'SUMMARIZE_PAGE' }
  | { type: 'TOGGLE_RULER' }
  | { type: 'TOGGLE_FOCUS' }
  | { type: 'TOGGLE_COMPLEXITY' }
  | { type: 'GET_FOCUS_TOOLS_STATE' }
  | { type: 'FOCUS_TOOLS_STATE_CHANGED'; payload: { rulerEnabled: boolean; focusEnabled: boolean; complexityEnabled: boolean } }
  | { type: 'TOGGLE_SYMBOLS' }
  | { type: 'GET_SYMBOLS_STATE' }
  | { type: 'SYMBOLS_STATE_CHANGED'; payload: { symbolsEnabled: boolean; symbolDensity: SymbolDensity } }
  | { type: 'TOGGLE_VOCAB' }
  | { type: 'GET_VOCAB_STATE' }
  | { type: 'VOCAB_STATE_CHANGED'; payload: { vocabEnabled: boolean } }
  | { type: 'OPEN_WEBEASE'; payload?: { mode?: WebEaseMode } }
  | { type: 'WEBEASE_UNDERSTAND_PAGE'; payload: { snapshot: PageSnapshot } }
  | { type: 'WEBEASE_EXPLAIN_ELEMENT'; payload: { element: ElementSnapshot } }
  | { type: 'WEBEASE_GUIDE_TASK'; payload: { goal: string; snapshot: PageSnapshot } }
  | { type: 'WEBEASE_FOLLOW_UP'; payload: { question: string; context: string } }

export type MessageResponse<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string }
