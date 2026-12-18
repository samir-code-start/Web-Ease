'use client'

import { useEffect, useRef, useState } from 'react'
import { extractDemoElementSnapshot, extractDemoPageSnapshot } from '@/lib/demoExtractor'
import type { AssistResponse, TaskGuideResult } from '@/lib/types'

interface ChatItem {
  role: 'user' | 'assistant' | 'error'
  text: string
}

const SAMPLE_COMPLEX_INSTRUCTION =
  'Candidates with prior academic backlogs must declare all pending course codes in the Backlog Declaration section prior to generating the non-refundable examination fee challan; failure to reconcile discrepancies before the stipulated deadline will invalidate hall ticket issuance.'

export default function JudgesDemoPage() {
  const pageRef = useRef<HTMLDivElement>(null)

  // Simulator AI state
  const [picking, setPicking] = useState(false)
  const [highlightedId, setHighlightedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState<ChatItem[]>([])
  const [sessionContext, setSessionContext] = useState('')
  const [goalInput, setGoalInput] = useState('')
  const [followUpInput, setFollowUpInput] = useState('')
  const [guide, setGuide] = useState<TaskGuideResult | null>(null)
  const [stepIdx, setStepIdx] = useState(0)

  // P1 Accessibility Tools (functional local implementations)
  const [readingMode, setReadingMode] = useState(false)
  const [rulerEnabled, setRulerEnabled] = useState(false)
  const [rulerY, setRulerY] = useState(-100)
  const [focusEnabled, setFocusEnabled] = useState(false)
  const [focusedBlock, setFocusedBlock] = useState<string | null>(null)
  const [ttsState, setTtsState] = useState<'idle' | 'playing' | 'paused'>('idle')

  // Escape exits element selection mode
  useEffect(() => {
    if (!picking) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPicking(false)
        setMessages((prev) => [...prev, { role: 'assistant', text: 'Element selection cancelled.' }])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [picking])

  // Stop speech on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  // Highlight active guided step element
  useEffect(() => {
    if (!guide || stepIdx >= guide.steps.length) return
    const targetId = guide.steps[stepIdx].elementId
    setHighlightedId(targetId)
    if (targetId && pageRef.current) {
      const el = pageRef.current.querySelector(`[data-webease-id="${CSS.escape(targetId)}"]`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [guide, stepIdx])

  async function callAssist<T>(payload: Record<string, unknown>): Promise<T> {
    const res = await fetch('/api/assist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const json = (await res.json()) as AssistResponse<T>
    if (!res.ok || !json.ok) {
      throw new Error(!json.ok ? json.error : `Request failed (${res.status})`)
    }
    return json.data
  }

  async function handleUnderstandPage() {
    if (!pageRef.current || loading) return
    setPicking(false)
    setGuide(null)
    setHighlightedId(null)
    setLoading(true)
    try {
      const snapshot = extractDemoPageSnapshot(pageRef.current)
      const explanation = await callAssist<string>({ operation: 'understand_page', snapshot })
      setSessionContext(`Page: ${snapshot.title}\nExplanation:\n${explanation}`)
      setMessages((prev) => [...prev, { role: 'assistant', text: explanation }])
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: 'error', text: e instanceof Error ? e.message : String(e) },
      ])
    } finally {
      setLoading(false)
    }
  }

  function handleToggleExplainMode() {
    if (picking) {
      setPicking(false)
      return
    }
    setGuide(null)
    setHighlightedId(null)
    setPicking(true)
    setMessages((prev) => [
      ...prev,
      {
        role: 'assistant',
        text: 'Selection mode active: click any field, label, heading, or button on the sample form to explain it (or press Escape to cancel).',
      },
    ])
  }

  async function handleSampleElementClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!picking) return
    const target = (e.target as HTMLElement).closest('[data-webease-id], h1, h2, p, label, button, input, select')
    if (!target) return

    e.preventDefault()
    e.stopPropagation()
    setPicking(false)

    const id = target.getAttribute('data-webease-id')
    if (id) setHighlightedId(id)

    const element = extractDemoElementSnapshot(target)
    setLoading(true)
    try {
      const explanation = await callAssist<string>({ operation: 'explain_element', element })
      setSessionContext(`Element: ${element.label || element.tag}\nExplanation:\n${explanation}`)
      setMessages((prev) => [
        ...prev,
        { role: 'user', text: `Explain: "${element.label || element.tag}"` },
        { role: 'assistant', text: explanation },
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'error', text: err instanceof Error ? err.message : String(err) },
      ])
    } finally {
      setLoading(false)
    }
  }

  async function handleStartGuide(goalText?: string) {
    const goal = (goalText ?? goalInput).trim()
    if (!goal || !pageRef.current || loading) return
    setGoalInput('')
    setPicking(false)
    setLoading(true)
    try {
      const snapshot = extractDemoPageSnapshot(pageRef.current)
      const result = await callAssist<TaskGuideResult>({
        operation: 'guide_task',
        goal,
        snapshot,
      })
      setGuide(result)
      setStepIdx(0)
      setSessionContext(`Goal: ${goal}\nSummary: ${result.summary}`)
      setMessages((prev) => [
        ...prev,
        { role: 'user', text: `Goal: ${goal}` },
        { role: 'assistant', text: result.summary },
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'error', text: err instanceof Error ? err.message : String(err) },
      ])
    } finally {
      setLoading(false)
    }
  }

  async function handleSimplifyNotice() {
    if (loading) return
    setLoading(true)
    try {
      const simplified = await callAssist<string>({
        operation: 'simplify_text',
        text: SAMPLE_COMPLEX_INSTRUCTION,
        level: 5,
      })
      setMessages((prev) => [
        ...prev,
        { role: 'user', text: 'Simplify the examination notice' },
        { role: 'assistant', text: simplified },
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'error', text: err instanceof Error ? err.message : String(err) },
      ])
    } finally {
      setLoading(false)
    }
  }

  async function handleFollowUp(e: React.FormEvent) {
    e.preventDefault()
    const q = followUpInput.trim()
    if (!q || loading) return
    setFollowUpInput('')
    setMessages((prev) => [...prev, { role: 'user', text: q }])
    setLoading(true)
    try {
      const answer = await callAssist<string>({
        operation: 'ask_follow_up',
        question: q,
        context: sessionContext || 'University Examination Registration Portal sample form.',
      })
      setSessionContext((prev) => `${prev}\nQ: ${q}\nA: ${answer}`)
      setMessages((prev) => [...prev, { role: 'assistant', text: answer }])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'error', text: err instanceof Error ? err.message : String(err) },
      ])
    } finally {
      setLoading(false)
    }
  }

  function speakText(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.onstart = () => setTtsState('playing')
    utterance.onend = () => setTtsState('idle')
    utterance.onerror = () => setTtsState('idle')
    window.speechSynthesis.speak(utterance)
    setTtsState('playing')
  }

  function handleReadAloudPage() {
    if (ttsState === 'playing') {
      window.speechSynthesis.pause()
      setTtsState('paused')
    } else if (ttsState === 'paused') {
      window.speechSynthesis.resume()
      setTtsState('playing')
    } else if (pageRef.current) {
      speakText(pageRef.current.innerText)
    }
  }

  function handleStopSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setTtsState('idle')
  }

  const hlClass = (id: string) =>
    highlightedId === id
      ? 'ring-4 ring-blue-600 ring-offset-2 rounded-md bg-blue-50/70 transition-all'
      : ''

  const blockDimClass = (blockId: string) =>
    focusEnabled && focusedBlock && focusedBlock !== blockId ? 'opacity-35 transition-opacity' : ''

  const activeStep = guide && stepIdx < guide.steps.length ? guide.steps[stepIdx] : null

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Scenario Introduction */}
      <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-5 text-slate-900">
        <p className="text-xs font-bold uppercase tracking-wider text-blue-800">
          Judges Interactive Demo · Extension Simulator
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Experience WebEase on a University Examination Form
        </h1>
        <p className="mt-2 text-sm text-slate-800">
          &ldquo;Imagine you need to complete your university examination application. You have
          reached the form, but some instructions are confusing. Let&apos;s see how WebEase can
          help.&rdquo;
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Simulated Browser Window + Sample Exam Webpage */}
        <section
          aria-label="Simulated browser webpage"
          className="lg:col-span-7 rounded-2xl border border-slate-300 bg-white shadow-sm overflow-hidden"
        >
          {/* Browser Chrome */}
          <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-100 px-4 py-2.5 text-xs text-slate-600">
            <div className="flex gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
            </div>
            <div className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-1 font-mono text-[11px] text-slate-700 truncate">
              https://portal.university.edu/exam-registration
            </div>
            {picking && (
              <span className="rounded bg-blue-700 px-2 py-0.5 font-semibold text-white">
                Click an element to explain
              </span>
            )}
          </div>

          {/* Sample Webpage Body */}
          <div
            ref={pageRef}
            onClick={(e) => void handleSampleElementClick(e)}
            onMouseMove={(e) => {
              if (!rulerEnabled) return
              const rect = e.currentTarget.getBoundingClientRect()
              setRulerY(e.clientY - rect.top - 14)
            }}
            className={`relative p-6 space-y-6 ${picking ? 'cursor-crosshair' : ''} ${
              readingMode ? 'bg-amber-50/70 text-slate-950 text-base leading-relaxed' : 'bg-white'
            }`}
          >
            {/* Reading Ruler Band */}
            {rulerEnabled && (
              <div
                aria-hidden="true"
                style={{ top: `${rulerY}px` }}
                className="pointer-events-none absolute left-0 right-0 z-20 h-7 bg-yellow-300/35 border-y border-yellow-500/40"
              />
            )}

            <div
              onMouseEnter={() => setFocusedBlock('header')}
              onMouseLeave={() => setFocusedBlock(null)}
              className={`border-b border-slate-200 pb-4 ${blockDimClass('header')}`}
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Office of the Controller of Examinations
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">
                Annual Examination Registration — Semester IV
              </h2>
              <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                <strong>Notice:</strong> {SAMPLE_COMPLEX_INSTRUCTION}
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                setMessages((prev) => [
                  ...prev,
                  {
                    role: 'assistant',
                    text: 'Sample form submitted locally! Notice that WebEase never submits forms automatically — you stayed in control.',
                  },
                ])
              }}
              className="space-y-5"
            >
              {/* Section 1 */}
              <fieldset
                onMouseEnter={() => setFocusedBlock('s1')}
                onMouseLeave={() => setFocusedBlock(null)}
                className={`space-y-3 rounded-xl border border-slate-200 p-4 ${blockDimClass('s1')}`}
              >
                <legend className="px-1 text-sm font-bold text-slate-900">
                  1. Candidate Identification
                </legend>
                <div>
                  <label htmlFor="demo-stu-id" className="block text-xs font-semibold text-slate-800 mb-1">
                    University Registration / Student ID *
                  </label>
                  <input
                    id="demo-stu-id"
                    data-webease-id="we-1"
                    type="text"
                    required
                    placeholder="e.g., UNI-2026-0412"
                    className={`w-full rounded-lg border border-slate-300 px-3 py-2 text-sm ${hlClass('we-1')}`}
                  />
                </div>
                <div>
                  <label htmlFor="demo-perm-addr" className="block text-xs font-semibold text-slate-800 mb-1">
                    Permanent Residential Address *
                  </label>
                  <input
                    id="demo-perm-addr"
                    data-webease-id="we-2"
                    type="text"
                    required
                    placeholder="House no., street, city, postal code"
                    className={`w-full rounded-lg border border-slate-300 px-3 py-2 text-sm ${hlClass('we-2')}`}
                  />
                </div>
              </fieldset>

              {/* Section 2 */}
              <fieldset
                onMouseEnter={() => setFocusedBlock('s2')}
                onMouseLeave={() => setFocusedBlock(null)}
                className={`space-y-3 rounded-xl border border-slate-200 p-4 ${blockDimClass('s2')}`}
              >
                <legend className="px-1 text-sm font-bold text-slate-900">
                  2. Examination Category & Declaration
                </legend>
                <div>
                  <label htmlFor="demo-cat" className="block text-xs font-semibold text-slate-800 mb-1">
                    Candidature Type *
                  </label>
                  <select
                    id="demo-cat"
                    data-webease-id="we-3"
                    required
                    className={`w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white ${hlClass('we-3')}`}
                  >
                    <option value="">Select category…</option>
                    <option value="regular">Regular Candidate</option>
                    <option value="backlog">Supplementary / Backlog Candidate</option>
                  </select>
                </div>

                <label className={`flex items-start gap-2.5 text-xs text-slate-800 p-1 ${hlClass('we-4')}`}>
                  <input
                    id="demo-backlog"
                    data-webease-id="we-4"
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 rounded border-slate-300"
                  />
                  <span>
                    I confirm that all pending backlog course codes have been reconciled prior to
                    fee challan generation.
                  </span>
                </label>

                <div>
                  <label htmlFor="demo-challan" className="block text-xs font-semibold text-slate-800 mb-1">
                    Fee Challan Reference Number
                  </label>
                  <input
                    id="demo-challan"
                    data-webease-id="we-5"
                    type="text"
                    placeholder="e.g., CHL-88421"
                    className={`w-full rounded-lg border border-slate-300 px-3 py-2 text-sm ${hlClass('we-5')}`}
                  />
                </div>
              </fieldset>

              <div
                onMouseEnter={() => setFocusedBlock('actions')}
                onMouseLeave={() => setFocusedBlock(null)}
                className={`flex flex-wrap gap-3 ${blockDimClass('actions')}`}
              >
                <button
                  type="button"
                  data-webease-id="we-6"
                  onClick={() => {
                    if (!picking) {
                      setMessages((prev) => [
                        ...prev,
                        { role: 'assistant', text: 'Details checked! You can now proceed to Submit Application.' },
                      ])
                    }
                  }}
                  className={`rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-200 ${hlClass('we-6')}`}
                >
                  Verify Details
                </button>
                <button
                  type="submit"
                  data-webease-id="we-7"
                  className={`rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 ${hlClass('we-7')}`}
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* Simulated WebEase Browser Extension Panel */}
        <aside
          aria-label="Simulated WebEase browser extension"
          className="lg:col-span-5 rounded-2xl border border-slate-300 bg-white shadow-md overflow-hidden flex flex-col"
        >
          {/* Extension Header */}
          <div className="bg-[#0D1F3C] px-4 py-3 text-white flex items-center justify-between">
            <div>
              <p className="text-sm font-bold">WebEase Extension Simulator</p>
              <p className="text-[11px] text-sky-300">Active on: portal.university.edu</p>
            </div>
            <span className="rounded-full bg-sky-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200">
              Gemini AI
            </span>
          </div>

          {/* Primary P0 Workflows */}
          <div className="p-3 bg-slate-100 border-b border-slate-200 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Core AI Workflows
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => void handleUnderstandPage()}
                disabled={loading}
                className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-semibold text-slate-900 hover:border-blue-600 hover:bg-blue-50 disabled:opacity-50"
              >
                Understand This Page
              </button>
              <button
                type="button"
                onClick={handleToggleExplainMode}
                aria-pressed={picking}
                className={`rounded-lg border px-2 py-2 text-xs font-semibold ${
                  picking
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-slate-300 bg-white text-slate-900 hover:border-blue-600 hover:bg-blue-50'
                }`}
              >
                {picking ? 'Exit Selection' : 'Explain This Element'}
              </button>
              <button
                type="button"
                onClick={() =>
                  void handleStartGuide('I want to register for my university examination')
                }
                disabled={loading}
                className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-semibold text-slate-900 hover:border-blue-600 hover:bg-blue-50 disabled:opacity-50"
              >
                Guide Me (Sample Goal)
              </button>
            </div>

            {/* Custom Task Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void handleStartGuide()
              }}
              className="flex gap-2 pt-1"
            >
              <input
                type="text"
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                placeholder="Or type a task goal (e.g., submit fee challan)…"
                aria-label="Describe a task goal"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
              <button
                type="submit"
                disabled={loading || !goalInput.trim()}
                className="rounded-lg bg-[#0D1F3C] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                Guide
              </button>
            </form>
          </div>

          {/* P1 Accessibility Controls */}
          <div className="px-3 py-2.5 bg-slate-50 border-b border-slate-200 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Accessibility Tools (Live)
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={handleReadAloudPage}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-100"
              >
                {ttsState === 'playing' ? 'Pause Speech' : ttsState === 'paused' ? 'Resume Speech' : 'Read Aloud'}
              </button>
              {ttsState !== 'idle' && (
                <button
                  type="button"
                  onClick={handleStopSpeech}
                  className="rounded-md border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-800"
                >
                  Stop
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleSimplifyNotice()}
                disabled={loading}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50"
              >
                Simplify Notice
              </button>
              <button
                type="button"
                aria-pressed={readingMode}
                onClick={() => setReadingMode((v) => !v)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                  readingMode
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-slate-300 bg-white text-slate-800'
                }`}
              >
                Reading Mode
              </button>
              <button
                type="button"
                aria-pressed={rulerEnabled}
                onClick={() => setRulerEnabled((v) => !v)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                  rulerEnabled
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-slate-300 bg-white text-slate-800'
                }`}
              >
                Reading Ruler
              </button>
              <button
                type="button"
                aria-pressed={focusEnabled}
                onClick={() => setFocusEnabled((v) => !v)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                  focusEnabled
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-slate-300 bg-white text-slate-800'
                }`}
              >
                Paragraph Focus
              </button>
            </div>
          </div>

          {/* Active Guided Step Card */}
          {activeStep && guide && (
            <div className="m-3 rounded-xl border border-blue-300 bg-blue-50 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-blue-800">
                  Step {activeStep.stepNumber} of {guide.steps.length}
                </span>
                <div className="flex gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setStepIdx(0)}
                    className="text-slate-700 underline hover:text-slate-950"
                  >
                    Restart
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGuide(null)
                      setHighlightedId(null)
                    }}
                    className="text-red-700 underline hover:text-red-900"
                  >
                    Cancel
                  </button>
                </div>
              </div>
              <p className="text-sm font-semibold text-slate-900">{activeStep.instruction}</p>
              {activeStep.explanation && (
                <p className="text-xs text-slate-700">{activeStep.explanation}</p>
              )}
              <button
                type="button"
                onClick={() => {
                  const next = stepIdx + 1
                  if (next >= guide.steps.length) {
                    setGuide(null)
                    setHighlightedId(null)
                    setMessages((prev) => [
                      ...prev,
                      { role: 'assistant', text: 'Task guidance complete! You remained in control of every action.' },
                    ])
                  } else {
                    setStepIdx(next)
                  }
                }}
                className="rounded-md bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
              >
                {stepIdx + 1 < guide.steps.length ? 'Done — Next step' : 'Finish task'}
              </button>
            </div>
          )}

          {/* Assistant Output Feed */}
          <div aria-live="polite" className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-[220px] max-h-[340px]">
            {messages.length === 0 && !loading && (
              <p className="text-xs text-slate-600">
                Click <strong>Understand This Page</strong>, <strong>Explain This Element</strong>,
                or <strong>Guide Me (Sample Goal)</strong> above to see WebEase in action.
              </p>
            )}
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-lg p-3 text-xs whitespace-pre-wrap leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-blue-50 text-blue-950 ml-6'
                    : m.role === 'error'
                      ? 'bg-red-50 border border-red-200 text-red-900'
                      : 'bg-slate-50 border border-slate-200 text-slate-900'
                }`}
              >
                {m.text}
                {m.role === 'assistant' && (
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => speakText(m.text)}
                      className="rounded bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-800 hover:bg-slate-300"
                    >
                      Read aloud
                    </button>
                  </div>
                )}
              </div>
            ))}
            {loading && <p className="text-xs text-slate-600">Analyzing with Gemini…</p>}
          </div>

          {/* Follow-up Input */}
          <form onSubmit={(e) => void handleFollowUp(e)} className="p-3 border-t border-slate-200 bg-slate-50 flex gap-2">
            <input
              type="text"
              value={followUpInput}
              onChange={(e) => setFollowUpInput(e.target.value)}
              placeholder="Ask a follow-up question…"
              aria-label="Ask a follow-up question"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
            />
            <button
              type="submit"
              disabled={loading || !followUpInput.trim()}
              className="rounded-lg bg-[#0D1F3C] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              Ask
            </button>
          </form>
        </aside>
      </div>
    </div>
  )
}
