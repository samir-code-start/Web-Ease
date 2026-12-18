import Link from 'next/link'

export default function HomePage() {
  return (
    <div>
      {/* A. Hero */}
      <section className="bg-[#0D1F3C] text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <p className="inline-block rounded-full border border-sky-400/40 bg-sky-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-sky-200">
            Hack4Service – AccessHack Project
          </p>
          <h1 className="mt-4 max-w-4xl text-4xl font-bold tracking-tight sm:text-5xl">
            Making the web easier to understand. Making digital independence possible.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-200">
            WebEase is an accessibility-focused browser extension that helps people understand
            complex websites, interpret confusing elements, and navigate digital tasks more
            independently.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="#problem"
              className="rounded-lg bg-sky-400 px-6 py-3 text-base font-bold text-[#0D1F3C] hover:bg-sky-300"
            >
              Explore the Problem
            </Link>
            <Link
              href="/demo"
              className="rounded-lg border border-slate-400 px-6 py-3 text-base font-semibold text-white hover:bg-white/10"
            >
              Try Judges Demo
            </Link>
          </div>
        </div>
      </section>

      {/* B. The Problem */}
      <section id="problem" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-wider text-blue-700">The Problem</p>
        <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
          The internet is accessible. But is it understandable?
        </h2>
        <p className="mt-3 max-w-3xl text-slate-700">
          Imagine a student opening a university examination application portal for the first time.
          The page loads, the buttons work, and the screen reader can read the labels — yet
          completing the task still feels daunting.
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: 'Complicated instructions',
              desc: 'Dense notices mix deadlines, exceptions, and conditional rules into one long paragraph.',
            },
            {
              title: 'Unfamiliar terminology',
              desc: 'Terms like "backlog reconciliation" or "fee challan" assume prior institutional knowledge.',
            },
            {
              title: 'Crowded interfaces',
              desc: 'Sidebars, banners, and multi-column forms compete for attention and obscure the main goal.',
            },
            {
              title: 'Confusing forms & options',
              desc: 'Dropdowns, checkboxes, and ambiguous labels leave users unsure which option applies to them.',
            },
            {
              title: 'Uncertainty about what to do next',
              desc: 'Without clear sequence cues, one wrong click can feel risky on high-stakes portals.',
            },
          ].map((item) => (
            <div key={item.title} className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-700">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* C. Human Impact */}
      <section id="impact" className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Human Impact</p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            A simple task shouldn&apos;t require someone else&apos;s help.
          </h2>
          <p className="mt-4 max-w-3xl text-base text-slate-700">
            Digital inclusion requires more than internet access or basic technical compliance. When
            essential services — university exams, public portals, healthcare bookings — rely on
            confusing interfaces, people are forced to ask a family member or peer to step in.
          </p>
          <blockquote className="mt-6 rounded-xl border-l-4 border-[#0D1F3C] bg-slate-50 p-5 text-lg font-semibold text-slate-900">
            &ldquo;The barrier is in the experience, not in the person.&rdquo;
          </blockquote>
        </div>
      </section>

      {/* D. Our Solution: WebEase */}
      <section id="solution" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Our Solution</p>
        <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
          WebEase: Three AI workflows built for independence
        </h2>
        <p className="mt-2 max-w-2xl text-slate-700">
          WebEase sits beside the webpage as a calm, user-controlled browser extension — never
          taking autonomous actions or reading sensitive typed values.
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-blue-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">01 · Understand</p>
            <h3 className="mt-2 text-xl font-bold text-slate-900">Understand This Page</h3>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
              <li>• Understand the purpose of a webpage.</li>
              <li>• Identify important information and instructions.</li>
              <li>• Discover available actions and next steps.</li>
            </ul>
          </div>

          <div className="rounded-xl border border-blue-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">02 · Explain</p>
            <h3 className="mt-2 text-xl font-bold text-slate-900">Explain This Element</h3>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
              <li>• Select a confusing webpage element directly.</li>
              <li>• Understand what it means and what it expects.</li>
              <li>• Never reads or transmits typed input values.</li>
            </ul>
          </div>

          <div className="rounded-xl border border-blue-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">03 · Guide</p>
            <h3 className="mt-2 text-xl font-bold text-slate-900">Guide Me Through a Task</h3>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
              <li>• Describe a digital task in plain language.</li>
              <li>• Receive one manageable step at a time.</li>
              <li>• Remain in control and confirm each step.</li>
            </ul>
          </div>
        </div>

        {/* Supporting Inherited Accessibility Toolkit */}
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
            Supporting Accessibility Toolkit (Inherited from ClearPath)
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Read Aloud, Text Simplification, Reading Mode, Reading Ruler, Paragraph Focus, Word
            Complexity, Offline Vocabulary, Accessibility Profiles, and Symbol Overlay.
          </p>
        </div>
      </section>

      {/* E. Judges Demo Callout */}
      <section className="border-y border-blue-200 bg-blue-50">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-800">
              Interactive Judges Demo
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
              Try the simulated WebEase extension right now
            </h2>
            <p className="mt-2 text-sm text-slate-800">
              Walk through a realistic university examination registration form, test live element
              selection and step-by-step guidance powered by Gemini, and toggle Read Aloud, Reading
              Mode, Reading Ruler, and Paragraph Focus — no installation required.
            </p>
          </div>
          <Link
            href="/demo"
            className="shrink-0 rounded-xl bg-[#0D1F3C] px-6 py-3.5 text-center text-base font-bold text-white hover:bg-slate-800"
          >
            Launch Judges Demo
          </Link>
        </div>
      </section>

      {/* F. Project & Architecture Info */}
      <section id="project" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-8 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Browser Extension Status
            </p>
            <h2 className="text-xl font-bold text-slate-900">
              Built as a Manifest V3 Chrome Extension
            </h2>
            <p className="text-sm text-slate-700">
              WebEase is actively developed on top of the open-source ClearPath Extension
              foundation. The simulated extension in the Judges Demo mirrors the real extension&apos;s
              workflows and privacy-safe DOM extraction.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              {/* Replaceable placeholder for future Chrome Web Store / download link */}
              <span className="inline-flex items-center rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700">
                Add WebEase Extension (Publishing Soon)
              </span>
              <a
                href="https://github.com/samir-code-start/Web-Ease"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center rounded-lg bg-[#0D1F3C] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                View Source on GitHub
              </a>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Technology & Responsible AI
            </p>
            <h2 className="text-xl font-bold text-slate-900">Architecture Overview</h2>
            <ul className="space-y-1.5 text-sm text-slate-700">
              <li>• <strong>Frontend & Simulator:</strong> Next.js, React, Tailwind CSS (Vercel)</li>
              <li>• <strong>AI Backend:</strong> Vercel API Route + Google Gemini (`@google/genai`)</li>
              <li>• <strong>Extension Core:</strong> TypeScript MV3, Shadow DOM, Web Speech API</li>
              <li>• <strong>Privacy Safeguards:</strong> Server-side `GEMINI_API_KEY`, no database or login, and form input `.value` fields are never read during page extraction.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  )
}
