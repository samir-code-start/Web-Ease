import type { AssistRequest, ElementSnapshot, PageSnapshot } from './types'

const MAX_TEXT_LEN = 12_000
const MAX_ELEMENTS = 60

function isRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val)
}

function validatePageSnapshot(raw: unknown): PageSnapshot {
  if (!isRecord(raw)) throw new Error('Invalid snapshot object.')
  const title = typeof raw.title === 'string' ? raw.title.slice(0, 300) : 'Untitled'
  const url = typeof raw.url === 'string' ? raw.url.slice(0, 500) : ''
  const headings = Array.isArray(raw.headings)
    ? raw.headings.filter((h): h is string => typeof h === 'string').slice(0, 20).map((h) => h.slice(0, 200))
    : []
  const textExcerpt =
    typeof raw.textExcerpt === 'string' ? raw.textExcerpt.slice(0, MAX_TEXT_LEN) : ''
  const elements = Array.isArray(raw.elements)
    ? raw.elements
        .filter(isRecord)
        .slice(0, MAX_ELEMENTS)
        .map((el) => ({
          id: typeof el.id === 'string' ? el.id.slice(0, 40) : '',
          tag: typeof el.tag === 'string' ? el.tag.slice(0, 30) : 'div',
          role: typeof el.role === 'string' ? el.role.slice(0, 40) : 'generic',
          label: typeof el.label === 'string' ? el.label.slice(0, 200) : '',
          ...(typeof el.type === 'string' ? { type: el.type.slice(0, 40) } : {}),
          ...(typeof el.href === 'string' ? { href: el.href.slice(0, 300) } : {}),
          ...(typeof el.required === 'boolean' ? { required: el.required } : {}),
        }))
        .filter((el) => el.id.length > 0)
    : []

  if (!textExcerpt && headings.length === 0 && elements.length === 0) {
    throw new Error('Please provide page content to analyze.')
  }

  return { title, url, headings, textExcerpt, elements }
}

function validateElementSnapshot(raw: unknown): ElementSnapshot {
  if (!isRecord(raw)) throw new Error('Invalid element object.')
  const tag = typeof raw.tag === 'string' ? raw.tag.slice(0, 30) : 'element'
  const role = typeof raw.role === 'string' ? raw.role.slice(0, 40) : tag
  const label = typeof raw.label === 'string' ? raw.label.slice(0, 1000) : ''

  if (!label && typeof raw.placeholder !== 'string' && typeof raw.href !== 'string') {
    throw new Error('Please provide text or element details to explain.')
  }

  return {
    tag,
    role,
    label,
    ...(typeof raw.type === 'string' ? { type: raw.type.slice(0, 40) } : {}),
    ...(typeof raw.placeholder === 'string' ? { placeholder: raw.placeholder.slice(0, 200) } : {}),
    ...(typeof raw.required === 'boolean' ? { required: raw.required } : {}),
    ...(typeof raw.disabled === 'boolean' ? { disabled: raw.disabled } : {}),
    ...(typeof raw.href === 'string' ? { href: raw.href.slice(0, 300) } : {}),
    ...(typeof raw.sectionContext === 'string'
      ? { sectionContext: raw.sectionContext.slice(0, 200) }
      : {}),
  }
}

export function validateAssistRequest(body: unknown): AssistRequest {
  if (!isRecord(body) || typeof body.operation !== 'string') {
    throw new Error('Missing or invalid operation.')
  }

  switch (body.operation) {
    case 'understand_page':
      return {
        operation: 'understand_page',
        snapshot: validatePageSnapshot(body.snapshot),
      }
    case 'explain_element':
      return {
        operation: 'explain_element',
        element: validateElementSnapshot(body.element),
      }
    case 'guide_task': {
      const goal = typeof body.goal === 'string' ? body.goal.trim().slice(0, 500) : ''
      if (!goal) throw new Error('Please describe what you want to accomplish.')
      return {
        operation: 'guide_task',
        goal,
        snapshot: validatePageSnapshot(body.snapshot),
      }
    }
    case 'ask_follow_up': {
      const question = typeof body.question === 'string' ? body.question.trim().slice(0, 1000) : ''
      if (!question) throw new Error('Please enter a question.')
      const context = typeof body.context === 'string' ? body.context.slice(0, MAX_TEXT_LEN) : ''
      return {
        operation: 'ask_follow_up',
        question,
        context,
      }
    }
    case 'simplify_text': {
      const text = typeof body.text === 'string' ? body.text.trim().slice(0, MAX_TEXT_LEN) : ''
      if (!text) throw new Error('Please provide text to simplify.')
      const level = body.level === 3 || body.level === 5 || body.level === 8 ? body.level : 5
      return {
        operation: 'simplify_text',
        text,
        level,
      }
    }
    default:
      throw new Error(`Unsupported operation: ${body.operation}`)
  }
}
