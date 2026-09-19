import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { isAdminSession } from '@/lib/admin-session'
import { createProvider, listProviders, RESOURCE_CATEGORIES } from '@/lib/resource-bookings'
import type { ResourceCategory } from '@/lib/types'

const CATEGORIES = new Set<ResourceCategory>(RESOURCE_CATEGORIES)

export async function GET(request: Request) {
  const jar = await cookies()
  if (!isAdminSession(jar)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const category = new URL(request.url).searchParams.get('category')
  const providers = await listProviders(
    category && CATEGORIES.has(category as ResourceCategory) ? { category: category as ResourceCategory } : undefined,
  )
  return NextResponse.json({ providers })
}

export async function POST(request: Request) {
  const jar = await cookies()
  if (!isAdminSession(jar)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const body = (await request.json().catch(() => ({}))) as {
    name?: string
    category?: string
    city?: string
    region?: string
    contact_name?: string
    contact_phone?: string
    contact_email?: string
    notes?: string
  }
  const name = body.name?.trim()
  if (!name || !body.category || !CATEGORIES.has(body.category as ResourceCategory)) {
    return NextResponse.json({ error: 'name and a valid category are required' }, { status: 400 })
  }
  const provider = await createProvider({
    name,
    category: body.category as ResourceCategory,
    city: body.city?.trim() || undefined,
    region: body.region?.trim() || undefined,
    contact_name: body.contact_name?.trim() || undefined,
    contact_phone: body.contact_phone?.trim() || undefined,
    contact_email: body.contact_email?.trim() || undefined,
    notes: body.notes?.trim() || undefined,
  })
  return NextResponse.json({ provider })
}
