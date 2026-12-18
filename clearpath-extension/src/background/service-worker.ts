import type { Message } from '../shared/types'
import { getSettings } from '../lib/storage'
import { createProvider } from '../lib/llm'

const MENU_READ_ALOUD = 'clearpath-read-aloud'
const MENU_SIMPLIFY = 'clearpath-simplify'
const MENU_READING_MODE = 'clearpath-reading-mode'
const MENU_RULER = 'clearpath-ruler'
const MENU_FOCUS = 'clearpath-focus'
const MENU_COMPLEXITY = 'clearpath-complexity'
const MENU_SYMBOLS = 'clearpath-symbols'
const MENU_VOCAB = 'clearpath-vocab'
const MENU_WEBEASE = 'webease-open'

function sendToTab(tabId: number, message: Message): void {
  try {
    const result = chrome.tabs.sendMessage(tabId, message) as unknown
    if (result && typeof (result as Promise<unknown>).catch === 'function') {
      void (result as Promise<unknown>).catch(() => {
        // Tab may not have a content script (e.g., chrome:// pages) — ignore
      })
    }
  } catch {
    // Ignore synchronous sendMessage errors in restricted contexts
  }
}

// ── Install ───────────────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(() => {
  console.debug('[ClearPath] Service worker: onInstalled — registering context menus')
  // Remove first to avoid duplicate-ID errors on extension update
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_READ_ALOUD,
      title: 'Read Aloud',
      contexts: ['selection'],
    })
    chrome.contextMenus.create({
      id: MENU_SIMPLIFY,
      title: 'Simplify',
      contexts: ['selection'],
    })
    chrome.contextMenus.create({
      id: MENU_READING_MODE,
      title: 'Toggle Reading Mode',
      contexts: ['page', 'selection'],
    })
    chrome.contextMenus.create({
      id: MENU_RULER,
      title: 'Toggle Reading Ruler',
      contexts: ['page', 'selection'],
    })
    chrome.contextMenus.create({
      id: MENU_FOCUS,
      title: 'Toggle Paragraph Focus',
      contexts: ['page', 'selection'],
    })
    chrome.contextMenus.create({
      id: MENU_COMPLEXITY,
      title: 'Toggle Word Complexity',
      contexts: ['page', 'selection'],
    })
    chrome.contextMenus.create({
      id: MENU_SYMBOLS,
      title: 'Toggle Symbol Overlay',
      contexts: ['page', 'selection'],
    })
    chrome.contextMenus.create({
      id: MENU_VOCAB,
      title: 'Toggle Vocabulary Definitions',
      contexts: ['page', 'selection'],
    })
    chrome.contextMenus.create({
      id: MENU_WEBEASE,
      title: 'Open WebEase Assistant',
      contexts: ['page', 'selection'],
    })
  })
})

// ── Context menu ──────────────────────────────────────────────────────────────

chrome.contextMenus.onClicked.addListener((info, tab) => {
  console.debug('[ClearPath] Context menu clicked:', info.menuItemId, 'tab:', tab?.id)

  if (info.menuItemId === MENU_READ_ALOUD && tab?.id != null) {
    sendToTab(tab.id, { type: 'TTS_SPEAK_SELECTION' })
  }

  if (info.menuItemId === MENU_READING_MODE && tab?.id != null) {
    sendToTab(tab.id, { type: 'TOGGLE_READING_MODE' })
  }

  if (info.menuItemId === MENU_RULER && tab?.id != null) {
    sendToTab(tab.id, { type: 'TOGGLE_RULER' })
  }

  if (info.menuItemId === MENU_FOCUS && tab?.id != null) {
    sendToTab(tab.id, { type: 'TOGGLE_FOCUS' })
  }

  if (info.menuItemId === MENU_COMPLEXITY && tab?.id != null) {
    sendToTab(tab.id, { type: 'TOGGLE_COMPLEXITY' })
  }

  if (info.menuItemId === MENU_SYMBOLS && tab?.id != null) {
    sendToTab(tab.id, { type: 'TOGGLE_SYMBOLS' })
  }

  if (info.menuItemId === MENU_VOCAB && tab?.id != null) {
    sendToTab(tab.id, { type: 'TOGGLE_VOCAB' })
  }

  if (info.menuItemId === MENU_WEBEASE && tab?.id != null) {
    sendToTab(tab.id, { type: 'OPEN_WEBEASE' })
  }

  if (info.menuItemId === MENU_SIMPLIFY && tab?.id != null) {
    const tabId = tab.id
    const text = info.selectionText?.trim()
    if (!text) return

    sendToTab(tabId, { type: 'SIMPLIFY_LOADING' })

    void (async () => {
      try {
        const settings = await getSettings()
        const simplified = await createProvider(settings).simplify(text, settings.readingLevel)
        sendToTab(tabId, {
          type: 'SIMPLIFY_RESULT',
          payload: { simplified },
        })
      } catch (e) {
        sendToTab(tabId, {
          type: 'SIMPLIFY_ERROR',
          payload: { error: String(e) },
        })
      }
    })()
  }
})

// ── Message routing ───────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener(
  (message: Message, _sender, sendResponse) => {
    console.debug('[ClearPath] Service worker: message received —', message.type)

    // Popup → content script: TTS control
    if (
      message.type === 'TTS_ACTION' ||
      message.type === 'TTS_SPEAK_PAGE' ||
      message.type === 'TTS_SPEAK'
    ) {
      forwardToActiveTab(message, sendResponse)
      return true
    }

    // Popup → content script: get current TTS state
    if (message.type === 'GET_TTS_STATE') {
      forwardToActiveTab(message, sendResponse)
      return true
    }

    // Popup → content script: toggle / query reading mode
    if (message.type === 'TOGGLE_READING_MODE' || message.type === 'GET_READER_STATE') {
      forwardToActiveTab(message, sendResponse)
      return true
    }

    // Popup → content script: focus tools
    if (
      message.type === 'TOGGLE_RULER' ||
      message.type === 'TOGGLE_FOCUS' ||
      message.type === 'TOGGLE_COMPLEXITY' ||
      message.type === 'GET_FOCUS_TOOLS_STATE'
    ) {
      forwardToActiveTab(message, sendResponse)
      return true
    }

    // Popup → content script: symbol overlay
    if (message.type === 'TOGGLE_SYMBOLS' || message.type === 'GET_SYMBOLS_STATE') {
      forwardToActiveTab(message, sendResponse)
      return true
    }

    // Popup → content script: vocabulary
    if (message.type === 'TOGGLE_VOCAB' || message.type === 'GET_VOCAB_STATE') {
      forwardToActiveTab(message, sendResponse)
      return true
    }

    // Popup → content script: open WebEase assistant
    if (message.type === 'OPEN_WEBEASE') {
      forwardToActiveTab(message, sendResponse)
      return true
    }

    // Content script → service worker: WebEase AI workflows
    if (
      message.type === 'WEBEASE_UNDERSTAND_PAGE' ||
      message.type === 'WEBEASE_EXPLAIN_ELEMENT' ||
      message.type === 'WEBEASE_GUIDE_TASK' ||
      message.type === 'WEBEASE_FOLLOW_UP'
    ) {
      void handleWebEaseAI(message, sendResponse)
      return true
    }

    // Content script → popup: TTS state changed
    if (message.type === 'TTS_STATE_CHANGED') {
      chrome.runtime.sendMessage(message).catch(() => {
        // Popup may not be open — ignore
      })
    }

    // Content script → popup: reader state changed
    if (message.type === 'READER_STATE_CHANGED') {
      chrome.runtime.sendMessage(message).catch(() => {
        // Popup may not be open — ignore
      })
    }

    // Content script → popup: focus tools state changed
    if (message.type === 'FOCUS_TOOLS_STATE_CHANGED') {
      chrome.runtime.sendMessage(message).catch(() => {
        // Popup may not be open — ignore
      })
    }

    // Content script → popup: symbol overlay state changed
    if (message.type === 'SYMBOLS_STATE_CHANGED') {
      chrome.runtime.sendMessage(message).catch(() => {
        // Popup may not be open — ignore
      })
    }

    // Content script → popup: vocabulary state changed
    if (message.type === 'VOCAB_STATE_CHANGED') {
      chrome.runtime.sendMessage(message).catch(() => {
        // Popup may not be open — ignore
      })
    }
  },
)

async function handleWebEaseAI(
  message: Extract<
    Message,
    {
      type:
        | 'WEBEASE_UNDERSTAND_PAGE'
        | 'WEBEASE_EXPLAIN_ELEMENT'
        | 'WEBEASE_GUIDE_TASK'
        | 'WEBEASE_FOLLOW_UP'
    }
  >,
  sendResponse: (response: unknown) => void,
): Promise<void> {
  try {
    const settings = await getSettings()
    const provider = createProvider(settings)
    let data: unknown
    if (message.type === 'WEBEASE_UNDERSTAND_PAGE') {
      data = await provider.understandPage(message.payload.snapshot)
    } else if (message.type === 'WEBEASE_EXPLAIN_ELEMENT') {
      data = await provider.explainElement(message.payload.element)
    } else if (message.type === 'WEBEASE_GUIDE_TASK') {
      data = await provider.guideTask(message.payload.goal, message.payload.snapshot)
    } else {
      data = await provider.askFollowUp(message.payload.question, message.payload.context)
    }
    sendResponse({ ok: true, data })
  } catch (e) {
    sendResponse({ ok: false, error: e instanceof Error ? e.message : String(e) })
  }
}

async function forwardToActiveTab(
  message: Message,
  sendResponse: (response: unknown) => void,
): Promise<void> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (tab?.id == null) {
    sendResponse({ ok: false, error: 'No active tab' })
    return
  }
  chrome.tabs.sendMessage(tab.id, message, (response) => {
    if (chrome.runtime.lastError) {
      sendResponse({ ok: false, error: chrome.runtime.lastError.message })
    } else {
      sendResponse(response)
    }
  })
}
