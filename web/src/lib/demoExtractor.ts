import type { ElementSnapshot, InteractiveElementInfo, PageSnapshot } from './types'

const MAX_TEXT_CHARS = 3500

function getAccessibleLabel(el: Element): string {
  const ariaLabel = el.getAttribute('aria-label')?.trim()
  if (ariaLabel) return ariaLabel.slice(0, 150)

  const id = el.getAttribute('id')
  if (id) {
    const labelEl = document.querySelector(`label[for="${CSS.escape(id)}"]`)
    const labelText = labelEl?.textContent?.trim()
    if (labelText) return labelText.slice(0, 150)
  }

  const wrappingLabel = el.closest('label')
  if (wrappingLabel) {
    const clone = wrappingLabel.cloneNode(true) as Element
    clone.querySelectorAll('input, select, textarea').forEach((c) => c.remove())
    const text = clone.textContent?.trim()
    if (text) return text.slice(0, 150)
  }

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
  if (tag === 'a') return 'link'
  if (tag === 'button') return 'button'
  if (tag === 'select') return 'combobox'
  if (tag === 'textarea') return 'textbox'
  if (tag === 'input') {
    const type = (el.getAttribute('type') || 'text').toLowerCase()
    if (type === 'checkbox') return 'checkbox'
    if (type === 'radio') return 'radio'
    if (type === 'submit' || type === 'button') return 'button'
    return 'textbox'
  }
  if (/^h[1-6]$/.test(tag)) return 'heading'
  return tag
}

function getSectionContext(el: Element): string | undefined {
  const section = el.closest('fieldset, section')
  if (!section) return undefined
  const heading = section.querySelector('legend, h2, h3, h4')
  return heading?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 120)
}

/**
 * Mirrors clearpath-extension/src/content/extractor.ts for a scoped demo container.
 * Never reads `.value` from form controls.
 */
export function extractDemoElementSnapshot(el: Element): ElementSnapshot {
  const tag = el.tagName.toLowerCase()
  const type = tag === 'input' ? (el.getAttribute('type') || 'text').toLowerCase() : undefined
  const placeholder = el.getAttribute('placeholder')?.trim() || undefined
  const required = el.hasAttribute('required') || el.getAttribute('aria-required') === 'true'
  const sectionContext = getSectionContext(el)

  return {
    tag,
    role: getImplicitRole(el),
    label: getAccessibleLabel(el),
    ...(type ? { type } : {}),
    ...(placeholder ? { placeholder } : {}),
    ...(required ? { required } : {}),
    ...(sectionContext ? { sectionContext } : {}),
  }
}

export function extractDemoPageSnapshot(container: Element): PageSnapshot {
  const headings: string[] = []
  container.querySelectorAll('h1, h2, h3, legend').forEach((h) => {
    const t = h.textContent?.replace(/\s+/g, ' ').trim()
    if (t) headings.push(t.slice(0, 120))
  })

  const elements: InteractiveElementInfo[] = []
  container.querySelectorAll('[data-webease-id]').forEach((el) => {
    const id = el.getAttribute('data-webease-id') || ''
    if (!id) return
    const tag = el.tagName.toLowerCase()
    const type = tag === 'input' ? (el.getAttribute('type') || 'text').toLowerCase() : undefined
    const required = el.hasAttribute('required') || el.getAttribute('aria-required') === 'true'
    elements.push({
      id,
      tag,
      role: getImplicitRole(el),
      label: getAccessibleLabel(el),
      ...(type ? { type } : {}),
      ...(required ? { required } : {}),
    })
  })

  const textExcerpt = (container.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT_CHARS)

  return {
    title: 'University Examination Registration Portal (Sample)',
    url: 'https://portal.university.edu/exam-registration',
    headings,
    textExcerpt,
    elements,
  }
}
