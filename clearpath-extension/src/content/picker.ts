import { extractElementSnapshot } from './extractor'
import type { ElementSnapshot } from '../shared/types'

const HIGHLIGHT_HOST_ID = 'webease-highlight-host'

let highlightHost: HTMLElement | null = null
let highlightBox: HTMLElement | null = null
let highlightBadge: HTMLElement | null = null
let highlightedTarget: Element | null = null

let picking = false
let onPickSelect: ((snapshot: ElementSnapshot) => void) | null = null
let onPickCancel: (() => void) | null = null

function ensureHighlightOverlay(): void {
  if (highlightHost) return

  highlightHost = document.createElement('div')
  highlightHost.id = HIGHLIGHT_HOST_ID
  highlightHost.setAttribute('aria-hidden', 'true')
  highlightHost.style.cssText = 'position:fixed;inset:0;z-index:2147483646;pointer-events:none;'

  const shadow = highlightHost.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = `
    .we-box {
      position: fixed;
      border: 3px solid #2563EB;
      background: rgba(37, 99, 235, 0.12);
      border-radius: 6px;
      box-shadow: 0 0 0 2px #FFFFFF;
      pointer-events: none;
      display: none;
      box-sizing: border-box;
    }
    .we-badge {
      position: absolute;
      top: -24px;
      left: 0;
      background: #0D1F3C;
      color: #FFFFFF;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 4px;
      white-space: nowrap;
    }
  `
  shadow.appendChild(style)

  highlightBox = document.createElement('div')
  highlightBox.className = 'we-box'

  highlightBadge = document.createElement('span')
  highlightBadge.className = 'we-badge'
  highlightBadge.style.display = 'none'
  highlightBox.appendChild(highlightBadge)

  shadow.appendChild(highlightBox)
  document.body.appendChild(highlightHost)
}

function positionBox(el: Element, badgeText?: string): void {
  ensureHighlightOverlay()
  if (!highlightBox || !highlightBadge) return

  const rect = el.getBoundingClientRect()
  highlightBox.style.display = 'block'
  highlightBox.style.left = `${Math.max(0, rect.left - 3)}px`
  highlightBox.style.top = `${Math.max(0, rect.top - 3)}px`
  highlightBox.style.width = `${rect.width + 6}px`
  highlightBox.style.height = `${rect.height + 6}px`

  if (badgeText) {
    highlightBadge.textContent = badgeText
    highlightBadge.style.display = 'block'
  } else {
    highlightBadge.style.display = 'none'
  }
}

export function clearHighlight(): void {
  highlightedTarget = null
  if (highlightBox) highlightBox.style.display = 'none'
}

export function highlightElementById(elementId: string, stepLabel?: string): boolean {
  const target = document.querySelector(`[data-webease-id="${CSS.escape(elementId)}"]`)
  if (!target) {
    clearHighlight()
    return false
  }
  highlightedTarget = target
  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (typeof target.scrollIntoView === 'function') {
    target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'center' })
  }
  positionBox(target, stepLabel)
  return true
}

function isOwnElement(el: Element | null): boolean {
  if (!el) return true
  return Boolean(el.closest('#webease-assistant-host, #webease-highlight-host, #clearpath-toolbar-host, #clearpath-overlay-host, #clearpath-reader-host'))
}

function handlePickMove(e: MouseEvent): void {
  if (!picking) return
  const target = e.target as Element | null
  if (!target || isOwnElement(target) || target === document.body || target === document.documentElement) {
    return
  }
  positionBox(target, 'Click to explain')
}

function handlePickClick(e: MouseEvent): void {
  if (!picking) return
  const target = e.target as Element | null
  if (!target || isOwnElement(target)) return

  e.preventDefault()
  e.stopPropagation()
  e.stopImmediatePropagation()

  const snapshot = extractElementSnapshot(target)
  const cb = onPickSelect
  stopPicking()
  positionBox(target, 'Selected')
  cb?.(snapshot)
}

function handlePickKeydown(e: KeyboardEvent): void {
  if (!picking) return
  if (e.key === 'Escape') {
    e.preventDefault()
    e.stopPropagation()
    const cb = onPickCancel
    stopPicking()
    clearHighlight()
    cb?.()
  }
}

export function startPicking(
  onSelect: (snapshot: ElementSnapshot) => void,
  onCancel?: () => void,
): void {
  stopPicking()
  picking = true
  onPickSelect = onSelect
  onPickCancel = onCancel ?? null
  ensureHighlightOverlay()
  document.addEventListener('mouseover', handlePickMove, true)
  document.addEventListener('click', handlePickClick, true)
  document.addEventListener('keydown', handlePickKeydown, true)
  document.body.style.cursor = 'crosshair'
}

export function stopPicking(): void {
  picking = false
  onPickSelect = null
  onPickCancel = null
  document.removeEventListener('mouseover', handlePickMove, true)
  document.removeEventListener('click', handlePickClick, true)
  document.removeEventListener('keydown', handlePickKeydown, true)
  if (document.body) document.body.style.cursor = ''
}

export function isPicking(): boolean {
  return picking
}

export function getHighlightedTarget(): Element | null {
  return highlightedTarget
}

export function init(): void {
  stopPicking()
  clearHighlight()
  if (highlightHost) {
    highlightHost.remove()
    highlightHost = null
    highlightBox = null
    highlightBadge = null
  }
}
