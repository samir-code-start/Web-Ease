import { describe, it, expect, beforeEach } from 'vitest'
import { extractElementSnapshot, extractPageSnapshot } from '../../src/content/extractor'

describe('extractor', () => {
  beforeEach(() => {
    document.head.innerHTML = ''
    document.body.innerHTML = ''
    document.title = 'University Exam Portal'
  })

  it('extractPageSnapshot extracts headings, interactive controls, and text while omitting input values', () => {
    document.body.innerHTML = `
      <main>
        <h1>Exam Registration</h1>
        <h2>Student Details</h2>
        <p>Please complete the form before Friday.</p>
        <form>
          <label for="stu-id">Student ID</label>
          <input id="stu-id" type="text" value="SECRET_STUDENT_999" required />
          <label for="pw">Password</label>
          <input id="pw" type="password" value="SUPER_SECRET_PASSWORD" />
          <input type="hidden" name="csrf" value="SECRET_TOKEN" />
          <button type="submit">Continue</button>
          <a href="/help?token=secret123">Help Guide</a>
        </form>
      </main>
      <div id="webease-assistant-host">WebEase Internal Text</div>
    `

    const snapshot = extractPageSnapshot()

    expect(snapshot.title).toBe('University Exam Portal')
    expect(snapshot.headings).toEqual(['Exam Registration', 'Student Details'])
    expect(snapshot.textExcerpt).toContain('Please complete the form before Friday.')
    expect(snapshot.textExcerpt).not.toContain('WebEase Internal Text')

    const serialized = JSON.stringify(snapshot)
    expect(serialized).not.toContain('SECRET_STUDENT_999')
    expect(serialized).not.toContain('SUPER_SECRET_PASSWORD')
    expect(serialized).not.toContain('SECRET_TOKEN')
    expect(serialized).not.toContain('token=secret123')

    expect(snapshot.elements).toHaveLength(4)
    expect(snapshot.elements[0]).toMatchObject({
      id: 'we-1',
      tag: 'input',
      role: 'textbox',
      label: 'Student ID',
      required: true,
    })
    expect(snapshot.elements[2]).toMatchObject({
      id: 'we-3',
      tag: 'button',
      role: 'button',
      label: 'Continue',
    })
    expect(document.querySelector('[data-webease-id="we-3"]')?.textContent).toBe('Continue')
  })

  it('extractElementSnapshot captures accessible metadata without reading input values', () => {
    document.body.innerHTML = `
      <section>
        <h3>Address Details</h3>
        <label for="addr">Permanent Residential Address</label>
        <input id="addr" type="text" placeholder="Street and city" value="PRIVATE_VALUE" required />
      </section>
    `
    const input = document.getElementById('addr')!
    const snap = extractElementSnapshot(input)

    expect(snap).toEqual({
      tag: 'input',
      role: 'textbox',
      label: 'Permanent Residential Address',
      type: 'text',
      placeholder: 'Street and city',
      required: true,
      sectionContext: 'Address Details',
    })
    expect(JSON.stringify(snap)).not.toContain('PRIVATE_VALUE')
  })
})
