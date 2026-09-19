import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { isAdminSession } from '@/lib/admin-session'
import { updateProvider } from '@/lib/resource-bookings'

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
    city?: string
    region?: string
    contact_name?: string
    contact_phone?: string
    contact_email?: string
    notes?: string
    active?: boolean
  }
  const provider = await updateProvider(id, {
    ...(body.name !== undefined ? { name: body.name.trim() } : {}),
    ...(body.city !== undefined ? { city: body.city.trim() || undefined } : {}),
    ...(body.region !== undefined ? { region: body.region.trim() || undefined } : {}),
    ...(body.contact_name !== undefined ? { contact_name: body.contact_name.trim() || undefined } : {}),
    ...(body.contact_phone !== undefined ? { contact_phone: body.contact_phone.trim() || undefined } : {}),
    ...(body.contact_email !== undefined ? { contact_email: body.contact_email.trim() || undefined } : {}),
    ...(body.notes !== undefined ? { notes: body.notes.trim() || undefined } : {}),
    ...(body.active !== undefined ? { active: body.active } : {}),
  })
  if (!provider) {
    return NextResponse.json({ error: 'Provider not found' }, { status: 404 })
  }
  return NextResponse.json({ provider })
}
