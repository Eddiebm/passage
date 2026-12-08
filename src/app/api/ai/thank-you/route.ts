import { NextResponse } from 'next/server'
import { generateThankYouDraft } from '@/lib/openai-copy'
import { verifyCoordinatorPin } from '@/lib/memorial-store'

export async function POST(request: Request) {
  const body = await request.json()
  const { slug, pin } = body as { slug?: string; pin?: string }
  const resolvedPin = pin ?? request.headers.get('x-passage-pin') ?? undefined

  if (!slug || !resolvedPin) {
    return NextResponse.json({ error: 'slug and pin are required' }, { status: 401 })
  }
  if (!(await verifyCoordinatorPin(slug, resolvedPin))) {
    return NextResponse.json({ error: 'Invalid PIN' }, { status: 401 })
  }

  const text = await generateThankYouDraft({
    deceased_name: body.deceased_name,
    contributor_name: body.contributor_name,
    amount: Number(body.amount) || 0,
    currency: body.currency ?? 'GHS',
  })
  return NextResponse.json({ text })
}
