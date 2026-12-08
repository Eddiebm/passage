import { translateTextStream, TRANSLATE_LANGUAGE_LABELS } from '@/lib/claude-copy'
import type { TranslateLanguage } from '@/lib/claude-copy'
import { isServiceTierMode } from '@/lib/service-tiers'
import { verifyCoordinatorPin } from '@/lib/memorial-store'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const body = await request.json()
  const { text, language, tier, slug, pin } = body as {
    text?: string
    language?: string
    tier?: string
    slug?: string
    pin?: string
  }

  const resolvedPin = pin ?? request.headers.get('x-passage-pin') ?? undefined

  if (!slug || !resolvedPin) {
    return Response.json({ error: 'slug and pin are required' }, { status: 401 })
  }
  if (!(await verifyCoordinatorPin(slug, resolvedPin))) {
    return Response.json({ error: 'Invalid PIN' }, { status: 401 })
  }

  if (!text?.trim()) {
    return Response.json({ error: 'text is required' }, { status: 400 })
  }

  if (!language || !(language in TRANSLATE_LANGUAGE_LABELS)) {
    return Response.json(
      { error: `language must be one of: ${Object.keys(TRANSLATE_LANGUAGE_LABELS).join(', ')}` },
      { status: 400 }
    )
  }

  const resolvedTier = isServiceTierMode(tier) ? tier : 'notice'

  const stream = await translateTextStream({
    text,
    language: language as TranslateLanguage,
    tier: resolvedTier,
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
