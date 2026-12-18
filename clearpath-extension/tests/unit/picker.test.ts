import { describe, it, expect, beforeEach, vi } from 'vitest'
import * as picker from '../../src/content/picker'

describe('picker', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    picker.init()
  })

  it('selects an element on click, prevents default action, and invokes callback', () => {
    document.body.innerHTML = `<button id="btn">Submit Form</button>`
    const btn = document.getElementById('btn')!
    const onSelect = vi.fn()

    picker.startPicking(onSelect)
    expect(picker.isPicking()).toBe(true)

    const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true })
    btn.dispatchEvent(clickEvent)

    expect(clickEvent.defaultPrevented).toBe(true)
    expect(picker.isPicking()).toBe(false)
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        tag: 'button',
        role: 'button',
        label: 'Submit Form',
      }),
    )
  })

  it('cancels picking on Escape', () => {
    const onSelect = vi.fn()
    const onCancel = vi.fn()

    picker.startPicking(onSelect, onCancel)
    expect(picker.isPicking()).toBe(true)

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(picker.isPicking()).toBe(false)
    expect(onCancel).toHaveBeenCalled()
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('highlightElementById highlights matching element and returns false for missing IDs', () => {
    document.body.innerHTML = `<button data-webease-id="we-1">Next</button>`
    expect(picker.highlightElementById('we-1', 'Step 1')).toBe(true)
    expect(picker.getHighlightedTarget()?.textContent).toBe('Next')

    expect(picker.highlightElementById('we-missing')).toBe(false)
    expect(picker.getHighlightedTarget()).toBeNull()
  })
})
