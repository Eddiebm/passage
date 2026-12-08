import { generateObituaryStream } from '@/lib/claude-copy'
import { verifyCoordinatorPin } from '@/lib/memorial-store'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const body = await request.json()

  const slug: string | undefined = body.slug
  const pin: string | undefined = body.pin ?? request.headers.get('x-passage-pin') ?? undefined

  if (!slug || !pin) {
    return Response.json({ error: 'slug and pin are required' }, { status: 401 })
  }
  if (!(await verifyCoordinatorPin(slug, pin))) {
    return Response.json({ error: 'Invalid PIN' }, { status: 401 })
  }

  if (!body.memorial?.deceased_name || !body.memorial?.date_of_passing) {
    return Response.json({ error: 'deceased_name and date_of_passing are required' }, { status: 400 })
  }

  const stream = await generateObituaryStream({ memorial: body.memorial })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
