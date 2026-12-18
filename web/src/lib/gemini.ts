import { GoogleGenAI } from '@google/genai'
import type {
  AssistRequest,
  ElementSnapshot,
  PageSnapshot,
  TaskGuideResult,
} from './types'

const DEFAULT_MODEL = 'gemini-3.5-flash-lite'
const GEMINI_TIMEOUT_MS = 30_000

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

export function buildPrompt(req: AssistRequest): string {
  switch (req.operation) {
    case 'understand_page': {
      const s = req.snapshot
      return [
        'You are WebEase, a patient, respectful accessibility assistant helping someone use the web independently.',
        'Explain this webpage or supplied content in simple, plain English based ONLY on the provided content. Do not invent requirements.',
        'Include these short sections:',
        '- Page purpose: What is this page about?',
        '- Important information: Key details the user should know.',
        '- Instructions: What the user needs to understand.',
        '- Important sections: What the main sections contain.',
        '- Available actions: What the user can do here.',
        '- Suggested next step: One practical next step.',
        '',
        `Title: ${s.title}`,
        s.url ? `URL: ${s.url}` : null,
        `Headings: ${s.headings.join(' | ') || '(none)'}`,
        `Interactive controls:\n${formatElements(s)}`,
        `Visible text excerpt:\n${s.textExcerpt}`,
      ]
        .filter(Boolean)
        .join('\n')
    }

    case 'explain_element': {
      const el: ElementSnapshot = req.element
      const details = [
        `Tag: <${el.tag}>`,
        `Role: ${el.role}`,
        `Label/Text: ${el.label || '(unlabeled)'}`,
        el.type ? `Input type: ${el.type}` : null,
        el.placeholder ? `Placeholder: ${el.placeholder}` : null,
        el.required ? 'Required: yes' : null,
        el.disabled ? 'Disabled: yes' : null,
        el.href ? `Link target: ${el.href}` : null,
        el.sectionContext ? `Section context: ${el.sectionContext}` : null,
      ]
        .filter(Boolean)
        .join('\n')

      return [
        'You are WebEase, a patient, respectful accessibility assistant.',
        'Explain this webpage element or selected text in simple, concise plain English (2–4 short sentences).',
        'Cover: (1) what this element or text means, (2) what it does or what happens if activated, and (3) what information is expected if it is a form field.',
        'Do not use technical jargon. If something is unclear, say so honestly.',
        '',
        details,
      ].join('\n')
    }

    case 'guide_task': {
      const s = req.snapshot
      return [
        'You are WebEase, a patient accessibility assistant helping a user complete a task step by step.',
        'The user performs every action manually — never claim to click or submit anything for them.',
        'Based ONLY on the webpage or content snapshot below, create a practical sequence of steps for the user goal.',
        'Respond with ONLY valid JSON matching this exact schema:',
        '{"summary":"short 1-sentence overview","steps":[{"stepNumber":1,"instruction":"clear action for the user","explanation":"short why/tip","elementId":"we-1 or null"}]}',
        'Rules:',
        '- Use an elementId ONLY from the [we-X] list below. If no matching element exists, set elementId to null and explain honestly.',
        '- Keep instructions simple, short, and numbered starting at 1.',
        '',
        `User goal: ${req.goal}`,
        `Title: ${s.title}`,
        `Headings: ${s.headings.join(' | ') || '(none)'}`,
        `Interactive controls:\n${formatElements(s)}`,
        `Visible text excerpt:\n${s.textExcerpt}`,
      ].join('\n')
    }

    case 'ask_follow_up':
      return [
        'You are WebEase, a patient, respectful accessibility assistant.',
        'Answer the user question concisely in plain English using the current assistance context.',
        'If you cannot tell from the context, say so honestly.',
        '',
        `Context:\n${req.context}`,
        '',
        `User question: ${req.question}`,
      ].join('\n')

    case 'simplify_text':
      return `You are a plain language expert. Rewrite the following text so it is easy to understand for someone reading at a grade ${req.level ?? 5} level.\nRules: short sentences (max 15 words), common words, same meaning, active voice, no jargon.\nRespond with ONLY the simplified text. No preamble.\n\n${req.text}`
  }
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
    // Graceful fallback if model responds with prose
  }

  const fallback = raw.trim() || 'I could not generate steps for this content.'
  return {
    summary: fallback,
    steps: [{ stepNumber: 1, instruction: fallback, explanation: '', elementId: null }],
  }
}

export async function runAssist(
  req: AssistRequest,
  clientOverride?: { models: { generateContent: (args: { model: string; contents: string }) => Promise<{ text?: string }> } },
): Promise<string | TaskGuideResult> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!clientOverride && !apiKey) {
    throw new Error('Server Gemini API key is not configured.')
  }

  const ai = clientOverride ?? new GoogleGenAI({ apiKey })
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL
  const prompt = buildPrompt(req)

  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error('AI request timed out. Please try again.')), GEMINI_TIMEOUT_MS)
  })

  const response = await Promise.race([
    ai.models.generateContent({ model, contents: prompt }),
    timeoutPromise,
  ])

  const text = response.text?.trim()
  if (!text) {
    throw new Error('The AI returned an empty response. Please try again.')
  }

  if (req.operation === 'guide_task') {
    const validIds = new Set(req.snapshot.elements.map((e) => e.id))
    return parseTaskGuideResponse(text, validIds)
  }

  return text
}
