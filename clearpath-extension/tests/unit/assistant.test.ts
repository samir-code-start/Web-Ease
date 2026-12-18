import { describe, it, expect, beforeEach, vi } from 'vitest'
import * as assistant from '../../src/content/assistant'

describe('assistant', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <main>
        <h1>Exam Portal</h1>
        <button id="reg-btn">Register</button>
      </main>
    `
    assistant.init()
    vi.mocked(chrome.runtime.sendMessage).mockReset()
  })

  it('shows proactive pill when enabled and dismisses it without AI calls', () => {
    assistant.setProactiveEnabled(true)
    const host = document.getElementById('webease-assistant-host')!
    const pill = host.shadowRoot!.querySelector('.we-pill') as HTMLElement
    expect(pill.style.display).toBe('flex')

    const dismissBtn = host.shadowRoot!.querySelector('.we-pill-dismiss') as HTMLButtonElement
    dismissBtn.click()
    expect(pill.style.display).toBe('none')
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled()
  })

  it('runs Understand This Page when clicked', async () => {
    vi.mocked(chrome.runtime.sendMessage).mockImplementation((_msg, cb) => {
      ;(cb as (res: unknown) => void)({ ok: true, data: 'This page is for exam registration.' })
    })

    assistant.open()
    const host = document.getElementById('webease-assistant-host')!
    const understandBtn = host.shadowRoot!.querySelector('[data-mode="understand"]') as HTMLButtonElement
    understandBtn.click()

    await vi.waitFor(() => {
      expect(host.shadowRoot!.textContent).toContain('This page is for exam registration.')
    })
  })

  it('guides through a task step by step with manual confirmation', async () => {
    vi.mocked(chrome.runtime.sendMessage).mockImplementation((_msg, cb) => {
      ;(cb as (res: unknown) => void)({
        ok: true,
        data: {
          summary: '2 steps to register',
          steps: [
            { stepNumber: 1, instruction: 'Click Register', explanation: 'Opens form', elementId: 'we-1' },
            { stepNumber: 2, instruction: 'Review details', explanation: '', elementId: null },
          ],
        },
      })
    })

    assistant.open('guide')
    const host = document.getElementById('webease-assistant-host')!
    const input = host.shadowRoot!.querySelector('.we-input') as HTMLInputElement
    const form = host.shadowRoot!.querySelector('.we-footer') as HTMLFormElement

    input.value = 'Register for exam'
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))

    await vi.waitFor(() => {
      expect(host.shadowRoot!.textContent).toContain('Step 1 of 2')
      expect(host.shadowRoot!.textContent).toContain('Click Register')
    })

    const doneBtn = host.shadowRoot!.querySelector('.we-btn-primary') as HTMLButtonElement
    doneBtn.click()
    expect(host.shadowRoot!.textContent).toContain('Step 2 of 2')

    const finishBtn = host.shadowRoot!.querySelector('.we-btn-primary') as HTMLButtonElement
    finishBtn.click()
    expect(host.shadowRoot!.textContent).toContain('Task guidance complete.')
  })

  it('closes on Escape when open', () => {
    assistant.open()
    expect(assistant.isOpen()).toBe(true)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(assistant.isOpen()).toBe(false)
  })
})
