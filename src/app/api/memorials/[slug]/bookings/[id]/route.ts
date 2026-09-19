import { NextResponse } from 'next/server'
import { verifyCoordinatorPin } from '@/lib/memorial-store'
import { updateBooking } from '@/lib/resource-bookings'
import type { ResourceBookingPaymentStatus, ResourceBookingStatus } from '@/lib/types'

const STATUSES = new Set<ResourceBookingStatus>(['requested', 'confirmed', 'cancelled', 'completed'])
const PAYMENT_STATUSES = new Set<ResourceBookingPaymentStatus>(['unpaid', 'deposit_paid', 'paid'])

function getPin(request: Request, body: { pin?: string }): string | undefined {
  return request.headers.get('x-passage-pin')?.trim() || body.pin?.trim()
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string; id: string }> },
) {
  const { slug, id } = await context.params
  const body = (await request.json().catch(() => ({}))) as {
    pin?: string
    status?: string
    payment_status?: string
    payment_note?: string
    booking_date?: string
    quantity?: number
    notes?: string
  }
  const pin = getPin(request, body)
  if (!pin) {
    return NextResponse.json({ error: 'PIN required' }, { status: 401 })
  }
  if (!(await verifyCoordinatorPin(slug, pin))) {
    return NextResponse.json({ error: 'Invalid PIN' }, { status: 403 })
  }
  if (body.status !== undefined && !STATUSES.has(body.status as ResourceBookingStatus)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
  }
  if (body.payment_status !== undefined && !PAYMENT_STATUSES.has(body.payment_status as ResourceBookingPaymentStatus)) {
    return NextResponse.json({ error: 'Invalid payment_status' }, { status: 400 })
  }
  const booking = await updateBooking(slug, id, {
    ...(body.status !== undefined ? { status: body.status as ResourceBookingStatus } : {}),
    ...(body.payment_status !== undefined ? { payment_status: body.payment_status as ResourceBookingPaymentStatus } : {}),
    ...(body.payment_note !== undefined ? { payment_note: body.payment_note.trim() || undefined } : {}),
    ...(body.booking_date !== undefined ? { booking_date: body.booking_date.trim() || undefined } : {}),
    ...(body.quantity !== undefined ? { quantity: Math.max(1, Math.floor(body.quantity)) } : {}),
    ...(body.notes !== undefined ? { notes: body.notes.trim() || undefined } : {}),
  })
  if (!booking) {
    return NextResponse.json({ error: 'Booking not found' }, { status: 404 })
  }
  return NextResponse.json({ booking })
}
