import { NextResponse } from 'next/server'
import { runAssist } from '@/lib/gemini'
import { validateAssistRequest } from '@/lib/validation'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

export function OPTIONS(): NextResponse {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS })
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = (await request.json()) as unknown
    const validated = validateAssistRequest(body)
    const data = await runAssist(validated)
    return NextResponse.json({ ok: true, data }, { status: 200, headers: CORS_HEADERS })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error.'
    const isValidation =
      message.includes('Invalid') ||
      message.includes('Missing') ||
      message.includes('Please ') ||
      message.includes('Unsupported') ||
      message.includes('JSON')
    return NextResponse.json(
      { ok: false, error: message },
      { status: isValidation ? 400 : 500, headers: CORS_HEADERS },
    )
  }
}
