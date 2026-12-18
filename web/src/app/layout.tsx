import type { Metadata } from 'next'
import Link from 'next/link'
import './globals.css'

export const metadata: Metadata = {
  title: 'WebEase — Use the web independently',
  description:
    'An accessibility-focused browser extension and web assistant that simplifies complex pages, explains confusing elements, and guides users step by step.',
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
              <Link href="/#features" className="text-slate-700 hover:text-slate-950">
                Features
              </Link>
              <Link href="/#privacy" className="text-slate-700 hover:text-slate-950">
                Privacy
              </Link>
              <Link href="/#extension" className="text-slate-700 hover:text-slate-950">
                Extension
              </Link>
              <Link
                href="/app"
                className="rounded-lg bg-[#0D1F3C] px-4 py-2 font-semibold text-white hover:bg-slate-800"
              >
                Try WebEase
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
              <p className="font-semibold text-slate-900">WebEase — Use the web independently.</p>
              <p>Less confusion. More understanding. Greater independence.</p>
            </div>
            <div className="flex flex-wrap gap-6">
              <Link href="/app" className="hover:text-slate-900 underline">
                Web Assistant
              </Link>
              <Link href="/#extension" className="hover:text-slate-900 underline">
                Install Extension
              </Link>
              <Link href="/#privacy" className="hover:text-slate-900 underline">
                Privacy Principles
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  )
}
