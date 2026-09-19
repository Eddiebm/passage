import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { isAdminSession } from '@/lib/admin-session'
import { updateResource } from '@/lib/resource-bookings'

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const jar = await cookies()
  if (!isAdminSession(jar)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { id } = await context.params
  const body = (await request.json().catch(() => ({}))) as {
    name?: string
    description?: string
    unit_label?: string
    price_minor?: number | null
    currency?: string
    capacity_total?: number | null
    active?: boolean
  }
  const resource = await updateResource(id, {
    ...(body.name !== undefined ? { name: body.name.trim() } : {}),
    ...(body.description !== undefined ? { description: body.description.trim() || undefined } : {}),
    ...(body.unit_label !== undefined ? { unit_label: body.unit_label.trim() || undefined } : {}),
    ...(body.price_minor !== undefined ? { price_minor: body.price_minor ?? undefined } : {}),
    ...(body.currency !== undefined ? { currency: body.currency.trim() } : {}),
    ...(body.capacity_total !== undefined ? { capacity_total: body.capacity_total ?? undefined } : {}),
    ...(body.active !== undefined ? { active: body.active } : {}),
  })
  if (!resource) {
    return NextResponse.json({ error: 'Resource not found' }, { status: 404 })
  }
  return NextResponse.json({ resource })
}
