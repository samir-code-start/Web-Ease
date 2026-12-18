import { extractPageSnapshot } from './extractor'
import * as picker from './picker'
import * as tts from './tts'
import type { Message, MessageResponse, TaskGuideResult, WebEaseMode } from '../shared/types'

const HOST_ID = 'webease-assistant-host'

interface ChatMessage {
  role: 'user' | 'assistant' | 'error'
  text: string
}

let host: HTMLElement | null = null
let shadow: ShadowRoot | null = null
let panelEl: HTMLElement | null = null
let pillEl: HTMLElement | null = null
let messagesEl: HTMLElement | null = null
let stepCardEl: HTMLElement | null = null
let inputEl: HTMLInputElement | null = null
let sendBtn: HTMLButtonElement | null = null

let panelOpen = false
let proactiveEnabled = true
let proactiveDismissed = false
let activeMode: WebEaseMode | null = null
let awaitingGoal = false
let isBusy = false
let sessionContext = ''
let chatHistory: ChatMessage[] = []
let currentGuide: TaskGuideResult | null = null
let currentStepIndex = 0
let keydownHandler: ((e: KeyboardEvent) => void) | null = null

const CSS = `
  :host {
    all: initial;
    position: fixed;
    bottom: 20px;
    left: 20px;
    z-index: 2147483647;
    font-family: system-ui, -apple-system, sans-serif;
    color: #0F172A;
  }

  *, *::before, *::after { box-sizing: border-box; }

  button:focus-visible, input:focus-visible {
    outline: 2px solid #2563EB;
    outline-offset: 2px;
  }

  .we-pill {
    display: flex;
    align-items: center;
    gap: 8px;
    background: #0D1F3C;
    color: #F8FAFC;
    border: 1px solid rgba(91, 155, 248, 0.4);
    border-radius: 9999px;
    padding: 8px 12px 8px 14px;
    box-shadow: 0 6px 24px rgba(0, 0, 0, 0.28);
    font-size: 13px;
  }

  .we-pill-open {
    background: #5B9BF8;
    color: #0D1F3C;
    border: none;
    border-radius: 9999px;
    padding: 4px 10px;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
  }

  .we-pill-dismiss {
    background: transparent;
    color: #CBD5E1;
    border: none;
    font-size: 16px;
    line-height: 1;
    cursor: pointer;
    padding: 2px 6px;
    border-radius: 9999px;
  }

  .we-panel {
    width: 380px;
    max-width: calc(100vw - 32px);
    max-height: min(560px, calc(100vh - 40px));
    background: #FFFFFF;
    border: 1px solid #CBD5E1;
    border-radius: 14px;
    box-shadow: 0 12px 36px rgba(15, 23, 42, 0.24);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .we-header {
    background: #0D1F3C;
    color: #F8FAFC;
    padding: 12px 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .we-title {
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.01em;
  }

  .we-subtitle {
    font-size: 11px;
    color: #93C5FD;
    margin-left: 6px;
    font-weight: 500;
  }

  .we-close {
    background: transparent;
    border: none;
    color: #CBD5E1;
    font-size: 18px;
    cursor: pointer;
    padding: 2px 6px;
    border-radius: 6px;
  }

  .we-close:hover { color: #FFFFFF; background: rgba(255, 255, 255, 0.1); }

  .we-actions {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    padding: 10px 12px;
    background: #F1F5F9;
    border-bottom: 1px solid #E2E8F0;
  }

  .we-action-btn {
    background: #FFFFFF;
    color: #0F172A;
    border: 1px solid #CBD5E1;
    border-radius: 8px;
    padding: 8px 6px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    text-align: center;
    line-height: 1.25;
  }

  .we-action-btn:hover { background: #EFF6FF; border-color: #2563EB; }
  .we-action-btn[aria-pressed="true"] {
    background: #1D4ED8;
    color: #FFFFFF;
    border-color: #1D4ED8;
  }

  .we-body {
    flex: 1;
    overflow-y: auto;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .we-msg {
    padding: 10px 12px;
    border-radius: 10px;
    font-size: 13px;
    line-height: 1.5;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .we-msg-user {
    background: #EFF6FF;
    color: #1E3A8A;
    align-self: flex-end;
    max-width: 90%;
  }

  .we-msg-assistant {
    background: #F8FAFC;
    border: 1px solid #E2E8F0;
    color: #0F172A;
  }

  .we-msg-error {
    background: #FEF2F2;
    border: 1px solid #FECACA;
    color: #991B1B;
  }

  .we-speak-btn {
    margin-top: 6px;
    background: #E2E8F0;
    color: #0F172A;
    border: none;
    border-radius: 6px;
    padding: 4px 8px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
  }

  .we-step-card {
    background: #EFF6FF;
    border: 1px solid #93C5FD;
    border-radius: 10px;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .we-step-badge {
    font-size: 11px;
    font-weight: 700;
    color: #1D4ED8;
    text-transform: uppercase;
  }

  .we-step-instruction {
    font-size: 13px;
    font-weight: 600;
    color: #0F172A;
  }

  .we-step-explanation {
    font-size: 12px;
    color: #334155;
  }

  .we-step-controls {
    display: flex;
    gap: 8px;
    margin-top: 4px;
  }

  .we-btn-primary {
    background: #1D4ED8;
    color: #FFFFFF;
    border: none;
    border-radius: 6px;
    padding: 6px 12px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }

  .we-btn-secondary {
    background: #FFFFFF;
    color: #0F172A;
    border: 1px solid #CBD5E1;
    border-radius: 6px;
    padding: 6px 10px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }

  .we-footer {
    padding: 10px 12px;
    border-top: 1px solid #E2E8F0;
    display: flex;
    gap: 8px;
    background: #F8FAFC;
  }

  .we-input {
    flex: 1;
    border: 1px solid #CBD5E1;
    border-radius: 8px;
    padding: 7px 10px;
    font-size: 13px;
    color: #0F172A;
    background: #FFFFFF;
  }

  .we-send {
    background: #0D1F3C;
    color: #FFFFFF;
    border: none;
    border-radius: 8px;
    padding: 7px 14px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }

  .we-send:disabled { opacity: 0.5; cursor: not-allowed; }
`

function sendAIMessage<T>(message: Message): Promise<T> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response: MessageResponse<T> | undefined) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message))
        return
      }
      if (!response) {
        reject(new Error('No response from WebEase background worker.'))
        return
      }
      if (!response.ok) {
        reject(new Error(response.error))
        return
      }
      resolve(response.data)
    })
  })
}

function appendMessage(role: ChatMessage['role'], text: string): void {
  chatHistory.push({ role, text })
  renderMessages()
}

function renderMessages(): void {
  if (!messagesEl) return
  messagesEl.innerHTML = ''

  if (chatHistory.length === 0 && !isBusy) {
    const empty = document.createElement('div')
    empty.className = 'we-msg we-msg-assistant'
    empty.textContent =
      'Choose an option above: Understand This Page, Explain This Element, or Guide Me Through a Task.'
    messagesEl.appendChild(empty)
  }

  for (const msg of chatHistory) {
    const div = document.createElement('div')
    div.className = `we-msg we-msg-${msg.role}`
    div.textContent = msg.text
    if (msg.role === 'assistant') {
      const speakBtn = document.createElement('button')
      speakBtn.type = 'button'
      speakBtn.className = 'we-speak-btn'
      speakBtn.textContent = 'Read aloud'
      speakBtn.addEventListener('click', () => {
        void tts.speak(msg.text)
      })
      div.appendChild(document.createElement('br'))
      div.appendChild(speakBtn)
    }
    messagesEl.appendChild(div)
  }

  if (isBusy) {
    const loading = document.createElement('div')
    loading.className = 'we-msg we-msg-assistant'
    loading.textContent = 'Thinking…'
    messagesEl.appendChild(loading)
  }

  messagesEl.scrollTop = messagesEl.scrollHeight
}

function renderStepCard(): void {
  if (!stepCardEl) return
  if (!currentGuide || currentStepIndex >= currentGuide.steps.length) {
    stepCardEl.style.display = 'none'
    stepCardEl.innerHTML = ''
    return
  }

  const step = currentGuide.steps[currentStepIndex]
  stepCardEl.style.display = 'flex'
  stepCardEl.innerHTML = ''

  const badge = document.createElement('div')
  badge.className = 'we-step-badge'
  badge.textContent = `Step ${step.stepNumber} of ${currentGuide.steps.length}`

  const instr = document.createElement('div')
  instr.className = 'we-step-instruction'
  instr.textContent = step.instruction

  stepCardEl.appendChild(badge)
  stepCardEl.appendChild(instr)

  if (step.explanation) {
    const expl = document.createElement('div')
    expl.className = 'we-step-explanation'
    expl.textContent = step.explanation
    stepCardEl.appendChild(expl)
  }

  if (step.elementId) {
    const found = picker.highlightElementById(step.elementId, `Step ${step.stepNumber}`)
    if (!found) {
      const note = document.createElement('div')
      note.className = 'we-step-explanation'
      note.textContent = 'Could not highlight this element on the current view.'
      stepCardEl.appendChild(note)
    }
  } else {
    picker.clearHighlight()
  }

  const controls = document.createElement('div')
  controls.className = 'we-step-controls'

  const doneBtn = document.createElement('button')
  doneBtn.type = 'button'
  doneBtn.className = 'we-btn-primary'
  doneBtn.textContent =
    currentStepIndex + 1 < currentGuide.steps.length ? 'Done — Next step' : 'Finish task'
  doneBtn.addEventListener('click', () => {
    currentStepIndex++
    if (currentGuide && currentStepIndex >= currentGuide.steps.length) {
      picker.clearHighlight()
      appendMessage('assistant', 'Task guidance complete. Let me know if you need anything else.')
      currentGuide = null
    }
    renderStepCard()
  })

  const askBtn = document.createElement('button')
  askBtn.type = 'button'
  askBtn.className = 'we-btn-secondary'
  askBtn.textContent = 'Ask about step'
  askBtn.addEventListener('click', () => {
    if (inputEl) {
      inputEl.value = `About step ${step.stepNumber}: `
      inputEl.focus()
    }
  })

  controls.appendChild(doneBtn)
  controls.appendChild(askBtn)
  stepCardEl.appendChild(controls)
}

function updateActionPressedStates(): void {
  if (!shadow) return
  shadow.querySelectorAll<HTMLButtonElement>('.we-action-btn').forEach((btn) => {
    btn.setAttribute('aria-pressed', btn.dataset.mode === activeMode ? 'true' : 'false')
  })
}

export async function runUnderstandPage(): Promise<void> {
  activeMode = 'understand'
  awaitingGoal = false
  currentGuide = null
  picker.stopPicking()
  picker.clearHighlight()
  renderStepCard()
  updateActionPressedStates()

  isBusy = true
  renderMessages()
  try {
    const snapshot = extractPageSnapshot()
    const explanation = await sendAIMessage<string>({
      type: 'WEBEASE_UNDERSTAND_PAGE',
      payload: { snapshot },
    })
    sessionContext = `Page: ${snapshot.title}\nExplanation:\n${explanation}`
    appendMessage('assistant', explanation)
  } catch (e) {
    appendMessage('error', e instanceof Error ? e.message : String(e))
  } finally {
    isBusy = false
    renderMessages()
  }
}

export function startExplainElement(): void {
  activeMode = 'explain'
  awaitingGoal = false
  currentGuide = null
  renderStepCard()
  updateActionPressedStates()
  appendMessage('assistant', 'Click any button, link, heading, or form field on the page to explain it (press Escape to cancel).')

  picker.startPicking(
    (element) => {
      void (async () => {
        isBusy = true
        renderMessages()
        try {
          const explanation = await sendAIMessage<string>({
            type: 'WEBEASE_EXPLAIN_ELEMENT',
            payload: { element },
          })
          sessionContext = `Element: <${element.tag}> "${element.label}"\nExplanation:\n${explanation}`
          appendMessage('assistant', explanation)
        } catch (e) {
          appendMessage('error', e instanceof Error ? e.message : String(e))
        } finally {
          isBusy = false
          renderMessages()
        }
      })()
    },
    () => {
      appendMessage('assistant', 'Element selection cancelled.')
    },
  )
}

export function startGuideTask(): void {
  activeMode = 'guide'
  awaitingGoal = true
  picker.stopPicking()
  picker.clearHighlight()
  updateActionPressedStates()
  appendMessage('assistant', 'What would you like to do on this page? Type your goal below.')
  inputEl?.focus()
}

async function handleSend(): Promise<void> {
  if (!inputEl || isBusy) return
  const text = inputEl.value.trim()
  if (!text) return
  inputEl.value = ''
  appendMessage('user', text)

  isBusy = true
  if (sendBtn) sendBtn.disabled = true
  renderMessages()

  try {
    if (awaitingGoal) {
      awaitingGoal = false
      const snapshot = extractPageSnapshot()
      const guide = await sendAIMessage<TaskGuideResult>({
        type: 'WEBEASE_GUIDE_TASK',
        payload: { goal: text, snapshot },
      })
      currentGuide = guide
      currentStepIndex = 0
      sessionContext = `Goal: ${text}\nSummary: ${guide.summary}`
      appendMessage('assistant', guide.summary)
      renderStepCard()
    } else {
      const ctx = sessionContext || `Page: ${document.title}`
      const answer = await sendAIMessage<string>({
        type: 'WEBEASE_FOLLOW_UP',
        payload: { question: text, context: ctx },
      })
      sessionContext = `${ctx}\nQ: ${text}\nA: ${answer}`
      appendMessage('assistant', answer)
    }
  } catch (e) {
    appendMessage('error', e instanceof Error ? e.message : String(e))
  } finally {
    isBusy = false
    if (sendBtn) sendBtn.disabled = false
    renderMessages()
  }
}

function renderVisibility(): void {
  if (!panelEl || !pillEl) return
  panelEl.style.display = panelOpen ? 'flex' : 'none'
  const showPill = !panelOpen && proactiveEnabled && !proactiveDismissed
  pillEl.style.display = showPill ? 'flex' : 'none'
}

function buildDOM(): void {
  if (host) return
  host = document.createElement('div')
  host.id = HOST_ID
  shadow = host.attachShadow({ mode: 'open' })

  const style = document.createElement('style')
  style.textContent = CSS
  shadow.appendChild(style)

  // Proactive pill
  pillEl = document.createElement('div')
  pillEl.className = 'we-pill'
  pillEl.setAttribute('role', 'region')
  pillEl.setAttribute('aria-label', 'WebEase suggestion')

  const pillText = document.createElement('span')
  pillText.textContent = 'Need help understanding this page?'

  const pillOpenBtn = document.createElement('button')
  pillOpenBtn.type = 'button'
  pillOpenBtn.className = 'we-pill-open'
  pillOpenBtn.textContent = 'Open WebEase'
  pillOpenBtn.addEventListener('click', () => open())

  const pillDismissBtn = document.createElement('button')
  pillDismissBtn.type = 'button'
  pillDismissBtn.className = 'we-pill-dismiss'
  pillDismissBtn.setAttribute('aria-label', 'Dismiss WebEase suggestion')
  pillDismissBtn.textContent = '×'
  pillDismissBtn.addEventListener('click', () => {
    proactiveDismissed = true
    renderVisibility()
  })

  pillEl.appendChild(pillText)
  pillEl.appendChild(pillOpenBtn)
  pillEl.appendChild(pillDismissBtn)

  // Assistant panel
  panelEl = document.createElement('div')
  panelEl.className = 'we-panel'
  panelEl.setAttribute('role', 'dialog')
  panelEl.setAttribute('aria-label', 'WebEase Assistant')

  const header = document.createElement('div')
  header.className = 'we-header'
  const titleWrap = document.createElement('div')
  const title = document.createElement('span')
  title.className = 'we-title'
  title.textContent = 'WebEase'
  const sub = document.createElement('span')
  sub.className = 'we-subtitle'
  sub.textContent = 'Use the web independently'
  titleWrap.appendChild(title)
  titleWrap.appendChild(sub)

  const closeBtn = document.createElement('button')
  closeBtn.type = 'button'
  closeBtn.className = 'we-close'
  closeBtn.setAttribute('aria-label', 'Close WebEase Assistant')
  closeBtn.textContent = '×'
  closeBtn.addEventListener('click', () => close())

  header.appendChild(titleWrap)
  header.appendChild(closeBtn)

  const actions = document.createElement('div')
  actions.className = 'we-actions'

  const btnUnderstand = document.createElement('button')
  btnUnderstand.type = 'button'
  btnUnderstand.className = 'we-action-btn'
  btnUnderstand.dataset.mode = 'understand'
  btnUnderstand.textContent = 'Understand This Page'
  btnUnderstand.addEventListener('click', () => void runUnderstandPage())

  const btnExplain = document.createElement('button')
  btnExplain.type = 'button'
  btnExplain.className = 'we-action-btn'
  btnExplain.dataset.mode = 'explain'
  btnExplain.textContent = 'Explain This Element'
  btnExplain.addEventListener('click', () => startExplainElement())

  const btnGuide = document.createElement('button')
  btnGuide.type = 'button'
  btnGuide.className = 'we-action-btn'
  btnGuide.dataset.mode = 'guide'
  btnGuide.textContent = 'Guide Me Through a Task'
  btnGuide.addEventListener('click', () => startGuideTask())

  actions.appendChild(btnUnderstand)
  actions.appendChild(btnExplain)
  actions.appendChild(btnGuide)

  const body = document.createElement('div')
  body.className = 'we-body'

  stepCardEl = document.createElement('div')
  stepCardEl.className = 'we-step-card'
  stepCardEl.style.display = 'none'

  messagesEl = document.createElement('div')
  messagesEl.setAttribute('aria-live', 'polite')
  messagesEl.style.display = 'flex'
  messagesEl.style.flexDirection = 'column'
  messagesEl.style.gap = '8px'

  body.appendChild(stepCardEl)
  body.appendChild(messagesEl)

  const footer = document.createElement('form')
  footer.className = 'we-footer'
  footer.addEventListener('submit', (e) => {
    e.preventDefault()
    void handleSend()
  })

  inputEl = document.createElement('input')
  inputEl.type = 'text'
  inputEl.className = 'we-input'
  inputEl.placeholder = 'Describe your goal or ask a question…'
  inputEl.setAttribute('aria-label', 'Describe your goal or ask a question')

  sendBtn = document.createElement('button')
  sendBtn.type = 'submit'
  sendBtn.className = 'we-send'
  sendBtn.textContent = 'Send'

  footer.appendChild(inputEl)
  footer.appendChild(sendBtn)

  panelEl.appendChild(header)
  panelEl.appendChild(actions)
  panelEl.appendChild(body)
  panelEl.appendChild(footer)

  shadow.appendChild(pillEl)
  shadow.appendChild(panelEl)
  document.body.appendChild(host)

  renderMessages()
  renderVisibility()
}

export function open(mode?: WebEaseMode): void {
  buildDOM()
  panelOpen = true
  renderVisibility()

  if (!keydownHandler) {
    keydownHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && panelOpen && !picker.isPicking()) {
        close()
      }
    }
    document.addEventListener('keydown', keydownHandler)
  }

  if (mode === 'understand') {
    void runUnderstandPage()
  } else if (mode === 'explain') {
    startExplainElement()
  } else if (mode === 'guide') {
    startGuideTask()
  }
}

export function close(): void {
  panelOpen = false
  picker.stopPicking()
  picker.clearHighlight()
  if (keydownHandler) {
    document.removeEventListener('keydown', keydownHandler)
    keydownHandler = null
  }
  renderVisibility()
}

export function isOpen(): boolean {
  return panelOpen
}

export function setProactiveEnabled(enabled: boolean): void {
  proactiveEnabled = enabled
  buildDOM()
  renderVisibility()
}

export function init(): void {
  close()
  proactiveDismissed = false
  activeMode = null
  awaitingGoal = false
  isBusy = false
  sessionContext = ''
  chatHistory = []
  currentGuide = null
  currentStepIndex = 0
  if (host) {
    host.remove()
    host = null
    shadow = null
    panelEl = null
    pillEl = null
    messagesEl = null
    stepCardEl = null
    inputEl = null
    sendBtn = null
  }
}
