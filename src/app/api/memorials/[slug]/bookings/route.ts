import { NextResponse } from 'next/server'
import { verifyCoordinatorPin } from '@/lib/memorial-store'
import { createBooking, getResource, listBookingsForSlug } from '@/lib/resource-bookings'

function getPin(request: Request, body: { pin?: string }): string | undefined {
  return request.headers.get('x-passage-pin')?.trim() || body.pin?.trim()
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params
  const pin = request.headers.get('x-passage-pin')?.trim()
  if (!pin) {
    return NextResponse.json({ error: 'PIN required' }, { status: 401 })
  }
  if (!(await verifyCoordinatorPin(slug, pin))) {
    return NextResponse.json({ error: 'Invalid PIN' }, { status: 403 })
  }
  const bookings = await listBookingsForSlug(slug)
  return NextResponse.json({ bookings })
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params
  const body = (await request.json().catch(() => ({}))) as {
    pin?: string
    resource_id?: string
    booking_date?: string
    quantity?: number
    requested_by_name?: string
    requested_by_contact?: string
    notes?: string
  }
  const pin = getPin(request, body)
  if (!pin) {
    return NextResponse.json({ error: 'PIN required' }, { status: 401 })
  }
  if (!(await verifyCoordinatorPin(slug, pin))) {
    return NextResponse.json({ error: 'Invalid PIN' }, { status: 403 })
  }
  const resourceId = body.resource_id?.trim()
  if (!resourceId) {
    return NextResponse.json({ error: 'resource_id is required' }, { status: 400 })
  }
  const resource = await getResource(resourceId)
  if (!resource || !resource.active) {
    return NextResponse.json({ error: 'Resource not found or no longer available' }, { status: 404 })
  }
  const quantity = Number.isFinite(body.quantity) && (body.quantity ?? 0) > 0 ? Math.floor(body.quantity!) : 1
  const booking = await createBooking({
    memorial_slug: slug,
    resource_id: resource.id,
    provider_id: resource.provider_id,
    booking_date: body.booking_date?.trim() || undefined,
    quantity,
    amount_minor: resource.price_minor != null ? resource.price_minor * quantity : undefined,
    currency: resource.currency,
    requested_by_name: body.requested_by_name?.trim() || undefined,
    requested_by_contact: body.requested_by_contact?.trim() || undefined,
    notes: body.notes?.trim() || undefined,
  })
  return NextResponse.json({ booking })
}
