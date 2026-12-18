import Link from 'next/link'

export default function HomePage() {
  return (
    <div>
      {/* 1. Hero */}
      <section className="bg-[#0D1F3C] text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <p className="text-sm font-semibold uppercase tracking-wider text-sky-300">
            Accessibility-First AI Assistant
          </p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            WebEase — Use the web independently.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-200">
            Understand complicated websites, interpret confusing buttons and form fields, and
            complete online tasks step by step — without accounts, tracking, or losing control.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/app"
              className="rounded-lg bg-sky-400 px-6 py-3 text-base font-bold text-[#0D1F3C] hover:bg-sky-300"
            >
              Try WebEase
            </Link>
            <Link
              href="#extension"
              className="rounded-lg border border-slate-400 px-6 py-3 text-base font-semibold text-white hover:bg-white/10"
            >
              Explore the extension
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Problem Section */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Why the web feels overwhelming
        </h2>
        <p className="mt-2 max-w-2xl text-slate-700">
          University portals, government services, and everyday forms are often built for speed
          rather than clarity.
        </p>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: 'Complex layouts',
              desc: 'Cluttered menus, dense sidebars, and competing visual blocks hide what matters.',
            },
            {
              title: 'Difficult language',
              desc: 'Legal, academic, and bureaucratic jargon makes simple instructions hard to follow.',
            },
            {
              title: 'Information overload',
              desc: 'Long walls of text bury deadlines, required documents, and next steps.',
            },
            {
              title: 'Confusing forms',
              desc: 'Unfamiliar buttons, ambiguous labels, and multi-step portals cause hesitation.',
            },
          ].map((item) => (
            <div key={item.title} className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-700">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Core Features */}
      <section id="features" className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Three core ways WebEase helps
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700">01 · Understand</p>
              <h3 className="mt-2 text-xl font-bold text-slate-900">Understand This Page</h3>
              <p className="mt-2 text-sm text-slate-700">
                Explains what a webpage is for, highlights key details and instructions, summarizes
                main sections, and suggests a clear next step.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700">02 · Explain</p>
              <h3 className="mt-2 text-xl font-bold text-slate-900">Explain This Element</h3>
              <p className="mt-2 text-sm text-slate-700">
                Select any button, link, heading, or form field to learn what it does and what
                information it expects — without reading your typed values.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700">03 · Guide</p>
              <h3 className="mt-2 text-xl font-bold text-slate-900">Guide Me Through a Task</h3>
              <p className="mt-2 text-sm text-slate-700">
                Describe what you want to do, get clear sequential steps grounded in the current
                page, highlight each target, and confirm each step yourself.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. How It Works + Demo Preview */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">How WebEase works</h2>
            <ol className="mt-6 space-y-4 text-slate-700">
              <li>
                <strong className="text-slate-900">1. Open WebEase when you need it:</strong> Use
                the optional gentle suggestion pill, the Chrome extension popup, or the web assistant.
              </li>
              <li>
                <strong className="text-slate-900">2. Choose your help mode:</strong> Understand the
                page, explain a confusing element, or get step-by-step task guidance.
              </li>
              <li>
                <strong className="text-slate-900">3. Stay in full control:</strong> WebEase never
                clicks buttons, submits forms, or acts without you.
              </li>
            </ol>
          </div>

          <div className="rounded-2xl border border-slate-300 bg-white p-6 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Example Guidance
            </p>
            <p className="mt-2 text-sm font-semibold text-slate-900">
              &ldquo;I want to register for my university examination.&rdquo;
            </p>
            <div className="mt-4 space-y-3 rounded-xl bg-blue-50 p-4 text-sm text-slate-800 border border-blue-200">
              <p className="font-bold text-blue-900">Step 1 of 2 — Check student details</p>
              <p>
                Review your student ID and semester details in the Student Information section, then
                select &ldquo;Done — Next step&rdquo; when ready.
              </p>
            </div>
            <div className="mt-4">
              <Link
                href="/app"
                className="inline-block rounded-lg bg-[#0D1F3C] px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Try an interactive sample
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Accessibility & Privacy */}
      <section id="privacy" className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Built for accessibility and privacy
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: 'No registration required',
                desc: 'Open to everyone immediately. Never asks users to prove or declare a disability.',
              },
              {
                title: 'Sensitive values stay private',
                desc: 'Never reads input values, passwords, OTPs, or payment details when inspecting a page.',
              },
              {
                title: 'Plus ClearPath accessibility tools',
                desc: 'Includes Read Aloud, Reading Mode (OpenDyslexic), Reading Ruler, Paragraph Focus, Word Complexity, Symbols, and Offline Vocabulary.',
              },
            ].map((item) => (
              <div key={item.title} className="rounded-xl border border-slate-200 bg-slate-50 p-6">
                <h3 className="font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-700">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Extension Installation */}
      <section id="extension" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Install the Chrome Extension
        </h2>
        <p className="mt-2 max-w-2xl text-slate-700">
          Use the Chrome extension for live webpage context, element selection, and on-page step
          highlighting.
        </p>
        <ol className="mt-6 space-y-2 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-800">
          <li>1. Build the extension with <code className="rounded bg-slate-100 px-1.5 py-0.5">pnpm --dir clearpath-extension build</code>.</li>
          <li>2. Open <code className="rounded bg-slate-100 px-1.5 py-0.5">chrome://extensions</code> in Chrome and enable <strong>Developer mode</strong>.</li>
          <li>3. Click <strong>Load unpacked</strong> and select <code className="rounded bg-slate-100 px-1.5 py-0.5">clearpath-extension/dist</code>.</li>
          <li>4. Open the popup, choose <strong>WebEase Cloud (Gemini)</strong> in LLM Settings, and start browsing.</li>
        </ol>
      </section>
    </div>
  )
}
