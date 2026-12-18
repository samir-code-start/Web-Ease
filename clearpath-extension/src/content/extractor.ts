import type { ElementSnapshot, InteractiveElementInfo, PageSnapshot } from '../shared/types'

const MAX_HEADINGS = 15
const MAX_ELEMENTS = 50
const MAX_TEXT_CHARS = 3500
const WEBEASE_ID_ATTR = 'data-webease-id'

function isOwnHost(el: Element): boolean {
  const id = el.id || ''
  return id.startsWith('webease-') || id.startsWith('clearpath-') || id.startsWith('cp-')
}

function isVisible(el: Element): boolean {
  if (el.closest('[aria-hidden="true"]')) return false
  const style = window.getComputedStyle(el)
  return style.display !== 'none' && style.visibility !== 'hidden'
}

function sanitizeUrl(rawHref: string | null): string | undefined {
  if (!rawHref) return undefined
  try {
    const u = new URL(rawHref, window.location.origin)
    if (u.protocol === 'http:' || u.protocol === 'https:') {
      return `${u.origin}${u.pathname}`
    }
    return u.protocol
  } catch {
    return undefined
  }
}

function getAccessibleLabel(el: Element): string {
  const ariaLabel = el.getAttribute('aria-label')?.trim()
  if (ariaLabel) return ariaLabel.slice(0, 150)

  const labelledBy = el.getAttribute('aria-labelledby')?.trim()
  if (labelledBy) {
    const text = labelledBy
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
      .filter(Boolean)
      .join(' ')
    if (text) return text.slice(0, 150)
  }

  const id = el.getAttribute('id')
  if (id) {
    const labelEl = document.querySelector(`label[for="${CSS.escape(id)}"]`)
    const labelText = labelEl?.textContent?.trim()
    if (labelText) return labelText.slice(0, 150)
  }

  const wrappingLabel = el.closest('label')
  if (wrappingLabel) {
    // Clone and strip input/select/textarea so we never include option lists as the label
    const clone = wrappingLabel.cloneNode(true) as Element
    clone.querySelectorAll('input, select, textarea').forEach((child) => child.remove())
    const text = clone.textContent?.trim()
    if (text) return text.slice(0, 150)
  }

  const alt = el.getAttribute('alt')?.trim()
  if (alt) return alt.slice(0, 150)

  const title = el.getAttribute('title')?.trim()
  if (title) return title.slice(0, 150)

  // Never read .value on form controls; only read textContent for non-input elements
  const tag = el.tagName.toLowerCase()
  if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
    const text = el.textContent?.replace(/\s+/g, ' ').trim()
    if (text) return text.slice(0, 150)
  }

  return el.getAttribute('placeholder')?.trim().slice(0, 150) ?? ''
}

function getImplicitRole(el: Element): string {
  const explicit = el.getAttribute('role')
  if (explicit) return explicit
  const tag = el.tagName.toLowerCase()
  if (tag === 'a' && el.hasAttribute('href')) return 'link'
  if (tag === 'button') return 'button'
  if (tag === 'select') return 'combobox'
  if (tag === 'textarea') return 'textbox'
  if (tag === 'input') {
    const type = (el.getAttribute('type') || 'text').toLowerCase()
    if (type === 'submit' || type === 'button' || type === 'reset') return 'button'
    if (type === 'checkbox') return 'checkbox'
    if (type === 'radio') return 'radio'
    return 'textbox'
  }
  if (/^h[1-6]$/.test(tag)) return 'heading'
  return tag
}

function getSectionContext(el: Element): string | undefined {
  const container = el.closest('form, fieldset, section, article, main')
  if (!container) return undefined
  const heading = container.querySelector('legend, h1, h2, h3, h4')
  const text = heading?.textContent?.replace(/\s+/g, ' ').trim()
  return text ? text.slice(0, 120) : undefined
}

export function extractElementSnapshot(el: Element): ElementSnapshot {
  const tag = el.tagName.toLowerCase()
  const type = tag === 'input' ? (el.getAttribute('type') || 'text').toLowerCase() : undefined
  const placeholder = el.getAttribute('placeholder')?.trim() || undefined
  const required = el.hasAttribute('required') || el.getAttribute('aria-required') === 'true'
  const disabled =
    (el as HTMLButtonElement).disabled === true || el.getAttribute('aria-disabled') === 'true'
  const href = tag === 'a' ? sanitizeUrl(el.getAttribute('href')) : undefined

  return {
    tag,
    role: getImplicitRole(el),
    label: getAccessibleLabel(el),
    ...(type ? { type } : {}),
    ...(placeholder ? { placeholder } : {}),
    ...(required ? { required } : {}),
    ...(disabled ? { disabled } : {}),
    ...(href ? { href } : {}),
    ...(getSectionContext(el) ? { sectionContext: getSectionContext(el) } : {}),
  }
}

export function extractPageSnapshot(): PageSnapshot {
  // Clear previous index attributes
  document.querySelectorAll(`[${WEBEASE_ID_ATTR}]`).forEach((node) => {
    node.removeAttribute(WEBEASE_ID_ATTR)
  })

  const headings: string[] = []
  document.querySelectorAll('h1, h2, h3').forEach((h) => {
    if (headings.length >= MAX_HEADINGS) return
    if (isOwnHost(h) || !isVisible(h)) return
    const text = h.textContent?.replace(/\s+/g, ' ').trim()
    if (text) headings.push(text.slice(0, 120))
  })

  const elements: InteractiveElementInfo[] = []
  const selector =
    'button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], [role="link"], [role="checkbox"], [role="radio"]'
  document.querySelectorAll(selector).forEach((el) => {
    if (elements.length >= MAX_ELEMENTS) return
    if (isOwnHost(el) || !isVisible(el)) return
    const label = getAccessibleLabel(el)
    const id = `we-${elements.length + 1}`
    el.setAttribute(WEBEASE_ID_ATTR, id)

    const tag = el.tagName.toLowerCase()
    const type = tag === 'input' ? (el.getAttribute('type') || 'text').toLowerCase() : undefined
    const href = tag === 'a' ? sanitizeUrl(el.getAttribute('href')) : undefined
    const required = el.hasAttribute('required') || el.getAttribute('aria-required') === 'true'

    elements.push({
      id,
      tag,
      role: getImplicitRole(el),
      label,
      ...(type ? { type } : {}),
      ...(href ? { href } : {}),
      ...(required ? { required } : {}),
    })
  })

  const root = document.querySelector('main, article, [role="main"]') ?? document.body
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement
      if (!parent) return NodeFilter.FILTER_REJECT
      const tag = parent.tagName
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') {
        return NodeFilter.FILTER_REJECT
      }
      if (isOwnHost(parent) || parent.closest('[id^="webease-"], [id^="clearpath-"]')) {
        return NodeFilter.FILTER_REJECT
      }
      if (!isVisible(parent)) return NodeFilter.FILTER_REJECT
      return NodeFilter.FILTER_ACCEPT
    },
  })

  const parts: string[] = []
  let totalLen = 0
  let node: Node | null
  while ((node = walker.nextNode()) && totalLen < MAX_TEXT_CHARS) {
    const t = node.textContent?.replace(/\s+/g, ' ').trim()
    if (t) {
      parts.push(t)
      totalLen += t.length + 1
    }
  }

  return {
    title: document.title.trim(),
    url: `${window.location.origin}${window.location.pathname}`,
    headings,
    textExcerpt: parts.join(' ').slice(0, MAX_TEXT_CHARS),
    elements,
  }
}
