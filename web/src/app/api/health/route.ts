import { NextResponse } from 'next/server'

export function GET(): NextResponse {
  return NextResponse.json({
    ok: true,
    configured: Boolean(process.env.GEMINI_API_KEY),
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  })
}
