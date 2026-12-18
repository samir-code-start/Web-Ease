import type { Metadata } from 'next'
import Link from 'next/link'
import './globals.css'

export const metadata: Metadata = {
  title: 'WebEase — Making digital independence possible',
  description:
    'Hack4Service – AccessHack accessibility browser extension project that helps people understand complex websites, interpret confusing elements, and complete digital tasks independently.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to main content
        </a>

        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
            <Link href="/" className="flex items-center gap-2 font-bold text-slate-900 text-lg">
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D1F3C] text-sm font-bold text-white"
              >
                W
              </span>
              <span>WebEase</span>
            </Link>

            <nav aria-label="Primary navigation" className="flex items-center gap-4 sm:gap-6 text-sm font-medium">
              <Link href="/#problem" className="text-slate-700 hover:text-slate-950">
                The Problem
              </Link>
              <Link href="/#solution" className="text-slate-700 hover:text-slate-950">
                Solution
              </Link>
              <Link href="/#project" className="text-slate-700 hover:text-slate-950">
                Project
              </Link>
              <Link
                href="/demo"
                className="rounded-lg bg-[#0D1F3C] px-4 py-2 font-semibold text-white hover:bg-slate-800"
              >
                Try Judges Demo
              </Link>
            </nav>
          </div>
        </header>

        <main id="main-content" className="flex-1">
          {children}
        </main>

        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 text-sm text-slate-600">
            <div>
              <p className="font-semibold text-slate-900">
                WebEase · Hack4Service – AccessHack
              </p>
              <p>Making the web easier to understand. Making digital independence possible.</p>
            </div>
            <div className="flex flex-wrap gap-6">
              <Link href="/demo" className="hover:text-slate-900 underline">
                Judges Demo
              </Link>
              <Link href="/app" className="hover:text-slate-900 underline">
                Text Assistant
              </Link>
              <a
                href="https://github.com/samir-code-start/Web-Ease"
                target="_blank"
                rel="noreferrer"
                className="hover:text-slate-900 underline"
              >
                GitHub Source
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  )
}
