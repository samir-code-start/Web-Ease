import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createProvider, parseTaskGuideResponse } from '../../src/lib/llm'
import { DEFAULT_SETTINGS } from '../../src/shared/types'
import type { Settings } from '../../src/shared/types'

const baseSettings: Settings = { ...DEFAULT_SETTINGS }

describe('llm', () => {
  describe('NoProvider (llmProvider: none)', () => {
    const provider = createProvider({ ...baseSettings, llmProvider: 'none' })

    it('simplify() rejects with "No LLM provider configured" message', async () => {
      await expect(provider.simplify('some text', 5)).rejects.toThrow(
        'No LLM provider configured. Add an API key in the ClearPath popup.',
      )
    })

    it('summarize() rejects with "No LLM provider configured" message', async () => {
      await expect(provider.summarize('some text')).rejects.toThrow(
        'No LLM provider configured. Add an API key in the ClearPath popup.',
      )
    })
  })

  describe('OpenAIProvider', () => {
    beforeEach(() => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          json: () => Promise.resolve({ choices: [{ message: { content: 'simplified' } }] }),
        }),
      )
    })

    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('calls the correct URL with Authorization header', async () => {
      const provider = createProvider({ ...baseSettings, llmProvider: 'openai', apiKey: 'sk-test' })
      await provider.simplify('complex text', 5)

      expect(fetch).toHaveBeenCalledWith(
        'https://api.openai.com/v1/chat/completions',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({ Authorization: 'Bearer sk-test' }),
        }),
      )
    })

    it('sends correct model, temperature, and max_tokens in body', async () => {
      const provider = createProvider({ ...baseSettings, llmProvider: 'openai', apiKey: 'sk-x' })
      await provider.simplify('text', 3)

      const body = JSON.parse(
        (vi.mocked(fetch).mock.calls[0][1] as RequestInit).body as string,
      ) as Record<string, unknown>
      expect(body.model).toBe('gpt-4o-mini')
      expect(body.temperature).toBe(0.3)
      expect(body.max_tokens).toBe(1000)
    })

    it('returns choices[0].message.content', async () => {
      const provider = createProvider({ ...baseSettings, llmProvider: 'openai', apiKey: 'sk-x' })
      const result = await provider.simplify('text', 5)
      expect(result).toBe('simplified')
    })

    it('summarize() calls the API and returns extracted content', async () => {
      const provider = createProvider({ ...baseSettings, llmProvider: 'openai', apiKey: 'sk-x' })
      const result = await provider.summarize('long article text')
      expect(fetch).toHaveBeenCalledWith(
        'https://api.openai.com/v1/chat/completions',
        expect.objectContaining({ method: 'POST' }),
      )
      expect(result).toBe('simplified')
    })

    it('throws with HTTP status on non-200 response', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: false,
          status: 401,
          text: () => Promise.resolve('Unauthorized'),
        }),
      )
      const provider = createProvider({ ...baseSettings, llmProvider: 'openai', apiKey: 'bad' })
      await expect(provider.simplify('text', 5)).rejects.toThrow('401')
    })

    it('uses empty string for error body when text() itself rejects', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: false,
          status: 500,
          text: () => Promise.reject(new Error('body read failed')),
        }),
      )
      const provider = createProvider({ ...baseSettings, llmProvider: 'openai', apiKey: 'sk-x' })
      await expect(provider.simplify('text', 5)).rejects.toThrow('500')
    })
  })

  describe('AnthropicProvider', () => {
    beforeEach(() => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          json: () => Promise.resolve({ content: [{ text: 'simpler' }] }),
        }),
      )
    })

    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('calls the correct URL with x-api-key and anthropic-version headers', async () => {
      const provider = createProvider({
        ...baseSettings,
        llmProvider: 'anthropic',
        apiKey: 'ant-test',
      })
      await provider.simplify('text', 3)

      expect(fetch).toHaveBeenCalledWith(
        'https://api.anthropic.com/v1/messages',
        expect.objectContaining({
          headers: expect.objectContaining({
            'x-api-key': 'ant-test',
            'anthropic-version': '2023-06-01',
          }),
        }),
      )
    })

    it('returns content[0].text', async () => {
      const provider = createProvider({
        ...baseSettings,
        llmProvider: 'anthropic',
        apiKey: 'ant',
      })
      const result = await provider.simplify('text', 5)
      expect(result).toBe('simpler')
    })

    it('summarize() calls the API and returns content[0].text', async () => {
      const provider = createProvider({ ...baseSettings, llmProvider: 'anthropic', apiKey: 'ant' })
      const result = await provider.summarize('article text')
      expect(fetch).toHaveBeenCalledWith(
        'https://api.anthropic.com/v1/messages',
        expect.objectContaining({ method: 'POST' }),
      )
      expect(result).toBe('simpler')
    })

    it('throws with HTTP status on non-200 response', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: false,
          status: 429,
          text: () => Promise.resolve('Rate limited'),
        }),
      )
      const provider = createProvider({ ...baseSettings, llmProvider: 'anthropic', apiKey: 'ant' })
      await expect(provider.simplify('text', 5)).rejects.toThrow('429')
    })
  })

  describe('OllamaProvider', () => {
    beforeEach(() => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          json: () => Promise.resolve({ message: { content: 'ollama output' } }),
        }),
      )
    })

    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('calls ${ollamaUrl}/api/chat with the configured model', async () => {
      const provider = createProvider({
        ...baseSettings,
        llmProvider: 'ollama',
        ollamaUrl: 'http://localhost:11434',
        ollamaModel: 'llama3.2',
      })
      await provider.simplify('text', 8)

      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:11434/api/chat',
        expect.objectContaining({
          body: expect.stringContaining('"llama3.2"'),
        }),
      )
    })

    it('returns message.content from the response', async () => {
      const provider = createProvider({
        ...baseSettings,
        llmProvider: 'ollama',
        ollamaUrl: 'http://localhost:11434',
        ollamaModel: 'mistral',
      })
      const result = await provider.summarize('long article')
      expect(result).toBe('ollama output')
    })

    it('sets stream: false in the request body', async () => {
      const provider = createProvider({
        ...baseSettings,
        llmProvider: 'ollama',
        ollamaUrl: 'http://localhost:11434',
        ollamaModel: 'llama3.2',
      })
      await provider.simplify('text', 5)

      const body = JSON.parse(
        (vi.mocked(fetch).mock.calls[0][1] as RequestInit).body as string,
      ) as Record<string, unknown>
      expect(body.stream).toBe(false)
    })

    it('falls back to "llama3.2" when ollamaModel is not set', async () => {
      const provider = createProvider({
        ...baseSettings,
        llmProvider: 'ollama',
        ollamaUrl: 'http://localhost:11434',
        ollamaModel: undefined as unknown as string,
      })
      await provider.simplify('text', 5)

      const body = JSON.parse(
        (vi.mocked(fetch).mock.calls[0][1] as RequestInit).body as string,
      ) as Record<string, unknown>
      expect(body.model).toBe('llama3.2')
    })

    it('propagates network failures', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')))

      const provider = createProvider({
        ...baseSettings,
        llmProvider: 'ollama',
        ollamaUrl: 'http://localhost:11434',
        ollamaModel: 'llama3.2',
      })
      await expect(provider.simplify('text', 5)).rejects.toThrow('Network error')
    })
  })

  describe('WebEaseAPIProvider (Gemini Backend)', () => {
    beforeEach(() => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          json: () => Promise.resolve({ ok: true, data: 'gemini backend output' }),
        }),
      )
    })

    it('calls WebEase /api/assist for understand_page without client-side API key', async () => {
      const provider = createProvider({
        ...baseSettings,
        llmProvider: 'webease',
        webeaseApiUrl: 'https://webease.vercel.app',
        apiKey: '',
      })
      const result = await provider.understandPage({
        title: 'Portal',
        url: 'https://example.edu',
        headings: ['Exam'],
        textExcerpt: 'Register here.',
        elements: [{ id: 'we-1', tag: 'button', role: 'button', label: 'Start' }],
      })

      expect(result).toBe('gemini backend output')
      expect(fetch).toHaveBeenCalledWith(
        'https://webease.vercel.app/api/assist',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"understand_page"'),
        }),
      )
    })

    it('calls WebEase /api/assist for explain_element and simplify_text', async () => {
      const provider = createProvider({
        ...baseSettings,
        llmProvider: 'webease',
        webeaseApiUrl: 'http://localhost:3000',
      })
      await provider.explainElement({
        tag: 'input',
        role: 'textbox',
        label: 'Permanent Address',
        type: 'text',
      })
      await provider.simplify('Complex sentence', 5)
      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/assist',
        expect.objectContaining({ body: expect.stringContaining('"explain_element"') }),
      )
      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/assist',
        expect.objectContaining({ body: expect.stringContaining('"simplify_text"') }),
      )
    })

    it('throws error when API returns ok: false', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          json: () => Promise.resolve({ ok: false, error: 'Bad request' }),
        }),
      )
      const provider = createProvider({
        ...baseSettings,
        llmProvider: 'webease',
        webeaseApiUrl: 'http://localhost:3000',
      })
      await expect(provider.askFollowUp('What?', 'Ctx')).rejects.toThrow('Bad request')
    })

    it('parses task guide JSON and strips unknown elementIds', () => {
      const validIds = new Set(['we-1'])
      const parsed = parseTaskGuideResponse(
        '```json\n{"summary":"Do this","steps":[{"stepNumber":1,"instruction":"Click Start","explanation":"Begins","elementId":"we-1"},{"stepNumber":2,"instruction":"Check","explanation":"","elementId":"we-999"}]}\n```',
        validIds,
      )
      expect(parsed.summary).toBe('Do this')
      expect(parsed.steps[0].elementId).toBe('we-1')
      expect(parsed.steps[1].elementId).toBeNull()
    })

    it('falls back to a single plain-text step when JSON is invalid', () => {
      const parsed = parseTaskGuideResponse('Just click the blue button.', new Set())
      expect(parsed.steps).toHaveLength(1)
      expect(parsed.steps[0].instruction).toBe('Just click the blue button.')
      expect(parsed.steps[0].elementId).toBeNull()
    })
  })
})
