'use client'

import { useState } from 'react'
import type { AssistResponse, PageSnapshot, TaskGuideResult } from '@/lib/types'

type Mode = 'understand' | 'explain' | 'guide'

interface Message {
  role: 'user' | 'assistant' | 'error'
  text: string
}

const SAMPLES: Record<string, { label: string; title: string; content: string }> = {
  university: {
    label: 'University Exam Form',
    title: 'University Examination Registration Portal',
    content: [
      'Annual Examination Registration — Semester 4',
      'Important: All regular and backlog students must verify their Student ID, Date of Birth, and Enrolled Course Code before generating the fee challan.',
      'Late submissions after Friday 5:00 PM incur a late fee.',
      'Sections: 1. Student Information (Student ID, Permanent Residential Address, Email). 2. Course Selection (Core Subjects, Elective). 3. Fee Payment & Final Submission.',
      'Available Actions: Verify Details button, Download Admit Card Preview link, Submit Registration button.',
    ].join('\n'),
  },
  government: {
    label: 'Government Service',
    title: 'Citizen Residence Certificate Application',
    content: [
      'Online Residence Certificate Application',
      'Required documents: Proof of identity, Utility bill or lease agreement from the past 3 months.',
      'Instructions: Fill in Applicant Details, upload supporting PDF (max 2 MB), and note your Reference Number after submission to track status.',
      'Available Actions: Start New Application button, Track Existing Application link, Save Draft button.',
    ].join('\n'),
  },
  appointment: {
    label: 'Clinic Appointment',
    title: 'Outpatient Clinic Booking',
    content: [
      'Book an Outpatient Appointment',
      'Choose a department, select an available morning or afternoon slot, and bring your photo ID 15 minutes before your appointment.',
      'Available Actions: Select Department dropdown, Choose Date picker, Confirm Booking button.',
    ].join('\n'),
  },
}

function buildSnapshotFromText(title: string, rawText: string): PageSnapshot {
  const lines = rawText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  return {
    title: title.trim() || 'Pasted Webpage Content',
    url: '',
    headings: lines.slice(0, 5),
    textExcerpt: rawText.slice(0, 8000),
    elements: [],
  }
}

export default function WebEaseAppPage() {
  const [mode, setMode] = useState<Mode>('understand')
  const [content, setContent] = useState(SAMPLES.university.content)
  const [contentTitle, setContentTitle] = useState(SAMPLES.university.title)
  const [goalOrText, setGoalOrText] = useState('')
  const [followUp, setFollowUp] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [guide, setGuide] = useState<TaskGuideResult | null>(null)
  const [stepIdx, setStepIdx] = useState(0)
  const [sessionContext, setSessionContext] = useState('')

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

  async function handleRun() {
    if (loading) return
    setLoading(true)
    setGuide(null)
    setStepIdx(0)

    try {
      if (mode === 'understand') {
        const snapshot = buildSnapshotFromText(contentTitle, content)
        const result = await callAssist<string>({ operation: 'understand_page', snapshot })
        setSessionContext(`Content:\n${content}\n\nExplanation:\n${result}`)
        setMessages((prev) => [...prev, { role: 'assistant', text: result }])
      } else if (mode === 'explain') {
        const textToExplain = goalOrText.trim() || content.trim()
        const result = await callAssist<string>({
          operation: 'explain_element',
          element: {
            tag: 'p',
            role: 'text',
            label: textToExplain,
            sectionContext: contentTitle,
          },
        })
        setSessionContext(`Selected text:\n${textToExplain}\n\nExplanation:\n${result}`)
        setMessages((prev) => [
          ...prev,
          { role: 'user', text: `Explain: ${textToExplain.slice(0, 120)}` },
          { role: 'assistant', text: result },
        ])
      } else {
        const goal = goalOrText.trim()
        if (!goal) {
          throw new Error('Please describe what you want to accomplish.')
        }
        const snapshot = buildSnapshotFromText(contentTitle, content)
        const result = await callAssist<TaskGuideResult>({
          operation: 'guide_task',
          goal,
          snapshot,
        })
        setGuide(result)
        setSessionContext(`Goal: ${goal}\nContent:\n${content}\nSummary: ${result.summary}`)
        setMessages((prev) => [
          ...prev,
          { role: 'user', text: `Goal: ${goal}` },
          { role: 'assistant', text: result.summary },
        ])
      }
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: 'error', text: e instanceof Error ? e.message : String(e) },
      ])
    } finally {
      setLoading(false)
    }
  }

  async function handleFollowUp(e: React.FormEvent) {
    e.preventDefault()
    const q = followUp.trim()
    if (!q || loading) return
    setFollowUp('')
    setMessages((prev) => [...prev, { role: 'user', text: q }])
    setLoading(true)

    try {
      const ctx = sessionContext || `Content:\n${content}`
      const answer = await callAssist<string>({
        operation: 'ask_follow_up',
        question: q,
        context: ctx,
      })
      setSessionContext(`${ctx}\nQ: ${q}\nA: ${answer}`)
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

  const activeStep = guide && stepIdx < guide.steps.length ? guide.steps[stepIdx] : null

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
        <strong>Web Assistant Mode:</strong> Paste webpage text or try a sample below. For live
        webpage inspection, element selection, and on-page highlighting, use the{' '}
        <strong>WebEase Chrome Extension</strong>.
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Left column: Input & Mode selection */}
        <section aria-label="Content and task input" className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-xl font-bold text-slate-900">WebEase Assistant</h1>
              <div className="flex flex-wrap gap-2">
                {Object.entries(SAMPLES).map(([key, sample]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setContentTitle(sample.title)
                      setContent(sample.content)
                    }}
                    className="rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="we-title" className="block text-xs font-semibold text-slate-700 mb-1">
                Page or Document Title (optional)
              </label>
              <input
                id="we-title"
                type="text"
                value={contentTitle}
                onChange={(e) => setContentTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="we-content" className="block text-xs font-semibold text-slate-700 mb-1">
                Webpage Content
              </label>
              <textarea
                id="we-content"
                rows={7}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste text, instructions, or form labels from a webpage…"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            {/* 3 Primary Modes */}
            <div role="tablist" aria-label="Assistance mode" className="grid grid-cols-3 gap-2">
              {(
                [
                  ['understand', 'Understand Content'],
                  ['explain', 'Explain Text'],
                  ['guide', 'Guide Through Task'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={mode === id}
                  onClick={() => setMode(id)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold border ${
                    mode === id
                      ? 'bg-[#0D1F3C] text-white border-[#0D1F3C]'
                      : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {mode !== 'understand' && (
              <div>
                <label htmlFor="we-goal" className="block text-xs font-semibold text-slate-700 mb-1">
                  {mode === 'explain'
                    ? 'Specific text or label to explain (optional — defaults to content above)'
                    : 'What do you want to accomplish?'}
                </label>
                <input
                  id="we-goal"
                  type="text"
                  value={goalOrText}
                  onChange={(e) => setGoalOrText(e.target.value)}
                  placeholder={
                    mode === 'explain'
                      ? 'e.g., Permanent Residential Address'
                      : 'e.g., I want to register for my semester exam'
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={() => void handleRun()}
              className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {loading
                ? 'Analyzing…'
                : mode === 'understand'
                  ? 'Understand This Content'
                  : mode === 'explain'
                    ? 'Explain Selected Text'
                    : 'Generate Step-by-Step Guide'}
            </button>
          </div>
        </section>

        {/* Right column: Assistant Output & Follow-ups */}
        <section
          aria-label="Assistant responses"
          className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 min-h-[460px]"
        >
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-200 pb-3">
            Assistant Explanation
          </h2>

          {activeStep && guide && (
            <div className="mt-4 rounded-xl border border-blue-300 bg-blue-50 p-4 space-y-2">
              <p className="text-xs font-bold uppercase text-blue-800">
                Step {activeStep.stepNumber} of {guide.steps.length}
              </p>
              <p className="text-sm font-semibold text-slate-900">{activeStep.instruction}</p>
              {activeStep.explanation && (
                <p className="text-xs text-slate-700">{activeStep.explanation}</p>
              )}
              <button
                type="button"
                onClick={() => setStepIdx((i) => i + 1)}
                className="mt-1 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
              >
                {stepIdx + 1 < guide.steps.length ? 'Done — Next step' : 'Finish task'}
              </button>
            </div>
          )}

          <div
            aria-live="polite"
            className="flex-1 overflow-y-auto py-4 space-y-3 max-h-[380px]"
          >
            {messages.length === 0 && !loading && (
              <p className="text-sm text-slate-600">
                Select a mode on the left and click the action button to receive a plain-language
                explanation.
              </p>
            )}

            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-lg p-3 text-sm whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-blue-50 text-blue-950 ml-8'
                    : m.role === 'error'
                      ? 'bg-red-50 border border-red-200 text-red-900'
                      : 'bg-slate-50 border border-slate-200 text-slate-900'
                }`}
              >
                {m.text}
              </div>
            ))}

            {loading && <p className="text-sm text-slate-600">Thinking…</p>}
          </div>

          <form onSubmit={(e) => void handleFollowUp(e)} className="mt-auto flex gap-2 pt-3 border-t border-slate-200">
            <input
              type="text"
              value={followUp}
              onChange={(e) => setFollowUp(e.target.value)}
              placeholder="Ask a follow-up question…"
              aria-label="Ask a follow-up question"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-[#0D1F3C] px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              Ask
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
