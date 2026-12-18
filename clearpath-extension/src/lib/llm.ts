import type {
  Settings,
  ReadingLevel,
  PageSnapshot,
  ElementSnapshot,
  TaskGuideResult,
} from '../shared/types'

// ── Interface ─────────────────────────────────────────────────────────────────

export interface LLMProvider {
  simplify(text: string, level: ReadingLevel): Promise<string>
  summarize(text: string): Promise<string>
  understandPage(snapshot: PageSnapshot): Promise<string>
  explainElement(element: ElementSnapshot): Promise<string>
  guideTask(goal: string, snapshot: PageSnapshot): Promise<TaskGuideResult>
  askFollowUp(question: string, context: string): Promise<string>
}

// ── Prompts ───────────────────────────────────────────────────────────────────

function simplifyPrompt(text: string, level: ReadingLevel): string {
  return `You are a plain language expert. Rewrite the following text so it is easy to understand for someone reading at a grade ${level} level.\nRules: short sentences (max 15 words), common words, same meaning, active voice, no jargon.\nRespond with ONLY the simplified text. No preamble.\n\n${text}`
}

function summarizePrompt(text: string): string {
  return `Summarize the following webpage content in plain English.\nRules: 3–5 sentences max, Grade 5 reading level, facts only, no opinions.\nRespond with ONLY the summary. No preamble.\n\n${text}`
}

function formatElements(snapshot: PageSnapshot): string {
  if (snapshot.elements.length === 0) return '(none detected)'
  return snapshot.elements
    .map((el) => {
      const parts = [`[${el.id}] <${el.tag}> role=${el.role}`]
      if (el.type) parts.push(`type=${el.type}`)
      if (el.label) parts.push(`label="${el.label}"`)
      if (el.required) parts.push('required')
      return parts.join(' ')
    })
    .join('\n')
}

function understandPagePrompt(snapshot: PageSnapshot): string {
  return [
    'You are WebEase, a patient, respectful accessibility assistant helping someone use the web independently.',
    'Explain this webpage in simple, plain English based ONLY on the provided content. Do not invent requirements.',
    'Include these short sections:',
    '- Page purpose: What is this page about?',
    '- Important information: Key details the user should know.',
    '- Instructions: What the user needs to understand.',
    '- Important sections: What the main sections contain.',
    '- Available actions: What the user can do here.',
    '- Suggested next step: One practical next step.',
    '',
    `Title: ${snapshot.title}`,
    `URL: ${snapshot.url}`,
    `Headings: ${snapshot.headings.join(' | ') || '(none)'}`,
    `Interactive controls:\n${formatElements(snapshot)}`,
    `Visible text excerpt:\n${snapshot.textExcerpt}`,
  ].join('\n')
}

function explainElementPrompt(element: ElementSnapshot): string {
  const details = [
    `Tag: <${element.tag}>`,
    `Role: ${element.role}`,
    `Label/Text: ${element.label || '(unlabeled)'}`,
    element.type ? `Input type: ${element.type}` : null,
    element.placeholder ? `Placeholder: ${element.placeholder}` : null,
    element.required ? 'Required: yes' : null,
    element.disabled ? 'Disabled: yes' : null,
    element.href ? `Link target: ${element.href}` : null,
    element.sectionContext ? `Section context: ${element.sectionContext}` : null,
  ]
    .filter(Boolean)
    .join('\n')

  return [
    'You are WebEase, a patient, respectful accessibility assistant.',
    'Explain this webpage element in simple, concise plain English (2–4 short sentences).',
    'Cover: (1) what this element is, (2) what it does or what happens if activated, and (3) what information is expected if it is a form field.',
    'Do not use technical jargon. If something is unclear, say so honestly.',
    '',
    details,
  ].join('\n')
}

function guideTaskPrompt(goal: string, snapshot: PageSnapshot): string {
  return [
    'You are WebEase, a patient accessibility assistant helping a user complete a task step by step.',
    'The user performs every action manually — never claim to click or submit anything for them.',
    'Based ONLY on the webpage snapshot below, create a practical sequence of steps for the user goal.',
    'Respond with ONLY valid JSON matching this exact schema:',
    '{"summary":"short 1-sentence overview","steps":[{"stepNumber":1,"instruction":"clear action for the user","explanation":"short why/tip","elementId":"we-1 or null"}]}',
    'Rules:',
    '- Use an elementId ONLY from the [we-X] list below. If no matching element exists on this page, set elementId to null and explain honestly.',
    '- Keep instructions simple, short, and numbered starting at 1.',
    '',
    `User goal: ${goal}`,
    `Title: ${snapshot.title}`,
    `Headings: ${snapshot.headings.join(' | ') || '(none)'}`,
    `Interactive controls:\n${formatElements(snapshot)}`,
    `Visible text excerpt:\n${snapshot.textExcerpt}`,
  ].join('\n')
}

function followUpPrompt(question: string, context: string): string {
  return [
    'You are WebEase, a patient, respectful accessibility assistant.',
    'Answer the user question concisely in plain English using the current assistance context.',
    'If you cannot tell from the context, say so honestly.',
    '',
    `Context:\n${context}`,
    '',
    `User question: ${question}`,
  ].join('\n')
}

export function parseTaskGuideResponse(raw: string, validIds: Set<string>): TaskGuideResult {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
  try {
    const parsed = JSON.parse(cleaned) as {
      summary?: unknown
      steps?: Array<{
        stepNumber?: unknown
        instruction?: unknown
        explanation?: unknown
        elementId?: unknown
      }>
    }
    if (parsed && Array.isArray(parsed.steps) && parsed.steps.length > 0) {
      return {
        summary: typeof parsed.summary === 'string' ? parsed.summary : 'Follow these steps:',
        steps: parsed.steps.map((s, idx) => {
          const rawId = typeof s.elementId === 'string' ? s.elementId : null
          return {
            stepNumber: typeof s.stepNumber === 'number' ? s.stepNumber : idx + 1,
            instruction:
              typeof s.instruction === 'string' ? s.instruction : 'Review this part of the page.',
            explanation: typeof s.explanation === 'string' ? s.explanation : '',
            elementId: rawId && validIds.has(rawId) ? rawId : null,
          }
        }),
      }
    }
  } catch {
    // Fall back to plain-text single step if the model did not return valid JSON
  }
  const fallback = raw.trim() || 'I could not generate steps for this page.'
  return {
    summary: fallback,
    steps: [{ stepNumber: 1, instruction: fallback, explanation: '', elementId: null }],
  }
}

// ── HTTP helper ───────────────────────────────────────────────────────────────

const LLM_TIMEOUT_MS = 30_000

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function checkResponse(res: Response): Promise<void> {
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`HTTP ${res.status}: ${body}`)
  }
}

// ── Providers ─────────────────────────────────────────────────────────────────

abstract class BaseLLMProvider implements LLMProvider {
  protected abstract call(prompt: string): Promise<string>

  abstract simplify(text: string, level: ReadingLevel): Promise<string>
  abstract summarize(text: string): Promise<string>

  understandPage(snapshot: PageSnapshot): Promise<string> {
    return this.call(understandPagePrompt(snapshot))
  }

  explainElement(element: ElementSnapshot): Promise<string> {
    return this.call(explainElementPrompt(element))
  }

  async guideTask(goal: string, snapshot: PageSnapshot): Promise<TaskGuideResult> {
    const raw = await this.call(guideTaskPrompt(goal, snapshot))
    const validIds = new Set(snapshot.elements.map((e) => e.id))
    return parseTaskGuideResponse(raw, validIds)
  }

  askFollowUp(question: string, context: string): Promise<string> {
    return this.call(followUpPrompt(question, context))
  }
}

class NoProvider implements LLMProvider {
  private rejectNoConfig(): Promise<never> {
    return Promise.reject(
      new Error('No LLM provider configured. Add an API key in the ClearPath popup.'),
    )
  }
  simplify(): Promise<string> {
    return this.rejectNoConfig()
  }
  summarize(): Promise<string> {
    return this.rejectNoConfig()
  }
  understandPage(): Promise<string> {
    return this.rejectNoConfig()
  }
  explainElement(): Promise<string> {
    return this.rejectNoConfig()
  }
  guideTask(): Promise<TaskGuideResult> {
    return this.rejectNoConfig()
  }
  askFollowUp(): Promise<string> {
    return this.rejectNoConfig()
  }
}

class OpenAIProvider extends BaseLLMProvider {
  constructor(private apiKey: string) {
    super()
  }

  simplify(text: string, level: ReadingLevel): Promise<string> {
    console.debug('[ClearPath] LLM (OpenAI): simplify — level:', level, 'chars:', text.length)
    return this.call(simplifyPrompt(text, level))
  }

  summarize(text: string): Promise<string> {
    console.debug('[ClearPath] LLM (OpenAI): summarize — chars:', text.length)
    return this.call(summarizePrompt(text))
  }

  protected async call(prompt: string): Promise<string> {
    const res = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 1000,
      }),
    })
    await checkResponse(res)
    const data = (await res.json()) as { choices: Array<{ message: { content: string } }> }
    return data.choices[0].message.content
  }
}

class AnthropicProvider extends BaseLLMProvider {
  constructor(private apiKey: string) {
    super()
  }

  simplify(text: string, level: ReadingLevel): Promise<string> {
    console.debug('[ClearPath] LLM (Anthropic): simplify — level:', level, 'chars:', text.length)
    return this.call(simplifyPrompt(text, level))
  }

  summarize(text: string): Promise<string> {
    console.debug('[ClearPath] LLM (Anthropic): summarize — chars:', text.length)
    return this.call(summarizePrompt(text))
  }

  protected async call(prompt: string): Promise<string> {
    const res = await fetchWithTimeout('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1024,
        messages: [{ role: 'user', content: prompt }],
      }),
    })
    await checkResponse(res)
    const data = (await res.json()) as { content: Array<{ text: string }> }
    return data.content[0].text
  }
}

class OllamaProvider extends BaseLLMProvider {
  constructor(
    private ollamaUrl: string,
    private model: string,
  ) {
    super()
  }

  simplify(text: string, level: ReadingLevel): Promise<string> {
    console.debug('[ClearPath] LLM (Ollama): simplify — model:', this.model, 'level:', level, 'chars:', text.length)
    return this.call(simplifyPrompt(text, level))
  }

  summarize(text: string): Promise<string> {
    console.debug('[ClearPath] LLM (Ollama): summarize — model:', this.model, 'chars:', text.length)
    return this.call(summarizePrompt(text))
  }

  protected async call(prompt: string): Promise<string> {
    const res = await fetchWithTimeout(`${this.ollamaUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        messages: [{ role: 'user', content: prompt }],
        stream: false,
      }),
    })
    await checkResponse(res)
    const data = (await res.json()) as { message: { content: string } }
    return data.message.content
  }
}

class WebEaseAPIProvider implements LLMProvider {
  constructor(private baseUrl: string) {}

  private async post<T>(payload: Record<string, unknown>): Promise<T> {
    const url = `${this.baseUrl.replace(/\/+$/, '')}/api/assist`
    const res = await fetchWithTimeout(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    await checkResponse(res)
    const json = (await res.json()) as { ok: boolean; data?: T; error?: string }
    if (!json.ok) {
      throw new Error(json.error || 'WebEase API request failed.')
    }
    return json.data as T
  }

  simplify(text: string, level: ReadingLevel): Promise<string> {
    console.debug('[WebEase] API: simplify_text — level:', level, 'chars:', text.length)
    return this.post<string>({ operation: 'simplify_text', text, level })
  }

  summarize(text: string): Promise<string> {
    console.debug('[WebEase] API: summarize — chars:', text.length)
    return this.post<string>({
      operation: 'understand_page',
      snapshot: { title: 'Page Summary', url: '', headings: [], textExcerpt: text, elements: [] },
    })
  }

  understandPage(snapshot: PageSnapshot): Promise<string> {
    console.debug('[WebEase] API: understand_page')
    return this.post<string>({ operation: 'understand_page', snapshot })
  }

  explainElement(element: ElementSnapshot): Promise<string> {
    console.debug('[WebEase] API: explain_element')
    return this.post<string>({ operation: 'explain_element', element })
  }

  guideTask(goal: string, snapshot: PageSnapshot): Promise<TaskGuideResult> {
    console.debug('[WebEase] API: guide_task')
    return this.post<TaskGuideResult>({ operation: 'guide_task', goal, snapshot })
  }

  askFollowUp(question: string, context: string): Promise<string> {
    console.debug('[WebEase] API: ask_follow_up')
    return this.post<string>({ operation: 'ask_follow_up', question, context })
  }
}

// ── Factory ───────────────────────────────────────────────────────────────────

export function createProvider(settings: Settings): LLMProvider {
  switch (settings.llmProvider) {
    case 'openai':
      return new OpenAIProvider(settings.apiKey)
    case 'anthropic':
      return new AnthropicProvider(settings.apiKey)
    case 'ollama':
      return new OllamaProvider(settings.ollamaUrl, settings.ollamaModel ?? 'llama3.2')
    case 'webease':
      return new WebEaseAPIProvider(settings.webeaseApiUrl || 'http://localhost:3000')
    default:
      return new NoProvider()
  }
}
