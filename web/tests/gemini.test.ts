import { describe, it, expect } from 'vitest'
import { validateAssistRequest } from '../src/lib/validation'
import { buildPrompt, parseTaskGuideResponse, runAssist } from '../src/lib/gemini'

describe('validation', () => {
  it('validates understand_page requests', () => {
    const req = validateAssistRequest({
      operation: 'understand_page',
      snapshot: {
        title: 'Exam Portal',
        url: 'https://example.edu',
        headings: ['Registration'],
        textExcerpt: 'Complete your details.',
        elements: [{ id: 'we-1', tag: 'button', role: 'button', label: 'Submit' }],
      },
    })
    expect(req.operation).toBe('understand_page')
  })

  it('rejects empty snapshots and unsupported operations', () => {
    expect(() =>
      validateAssistRequest({
        operation: 'understand_page',
        snapshot: { title: 'Empty', url: '', headings: [], textExcerpt: '', elements: [] },
      }),
    ).toThrow('Please provide page content to analyze.')

    expect(() => validateAssistRequest({ operation: 'unknown_op' })).toThrow(
      'Unsupported operation',
    )
  })
})

describe('gemini helper', () => {
  it('builds grounded prompts and parses task guide JSON safely', () => {
    const prompt = buildPrompt({
      operation: 'explain_element',
      element: { tag: 'input', role: 'textbox', label: 'Permanent Address', required: true },
    })
    expect(prompt).toContain('Permanent Address')

    const parsed = parseTaskGuideResponse(
      '```json\n{"summary":"2 steps","steps":[{"stepNumber":1,"instruction":"Click Next","explanation":"Proceed","elementId":"we-1"},{"stepNumber":2,"instruction":"Check","explanation":"","elementId":"we-999"}]}\n```',
      new Set(['we-1']),
    )
    expect(parsed.steps[0].elementId).toBe('we-1')
    expect(parsed.steps[1].elementId).toBeNull()
  })

  it('executes runAssist with injected Gemini client', async () => {
    const mockClient = {
      models: {
        generateContent: async () => ({ text: 'This page is for exam registration.' }),
      },
    }
    const result = await runAssist(
      {
        operation: 'understand_page',
        snapshot: {
          title: 'Exam',
          url: '',
          headings: ['Exam'],
          textExcerpt: 'Register now.',
          elements: [],
        },
      },
      mockClient,
    )
    expect(result).toBe('This page is for exam registration.')
  })
})
