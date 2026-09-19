import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { isAdminSession } from '@/lib/admin-session'
import { createResource, listResources, RESOURCE_CATEGORIES } from '@/lib/resource-bookings'
import type { ResourceCategory } from '@/lib/types'

const CATEGORIES = new Set<ResourceCategory>(RESOURCE_CATEGORIES)

export async function GET(request: Request) {
  const jar = await cookies()
  if (!isAdminSession(jar)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const params = new URL(request.url).searchParams
  const category = params.get('category')
  const providerId = params.get('provider_id') ?? undefined
  const resources = await listResources({
    category: category && CATEGORIES.has(category as ResourceCategory) ? (category as ResourceCategory) : undefined,
    providerId,
  })
  return NextResponse.json({ resources })
}

export async function POST(request: Request) {
  const jar = await cookies()
  if (!isAdminSession(jar)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const body = (await request.json().catch(() => ({}))) as {
    provider_id?: string
    category?: string
    name?: string
    description?: string
    unit_label?: string
    price_minor?: number
    currency?: string
    capacity_total?: number
  }
  const name = body.name?.trim()
  if (!body.provider_id || !name || !body.category || !CATEGORIES.has(body.category as ResourceCategory)) {
    return NextResponse.json(
      { error: 'provider_id, name, and a valid category are required' },
      { status: 400 },
    )
  }
  const resource = await createResource({
    provider_id: body.provider_id,
    category: body.category as ResourceCategory,
    name,
    description: body.description?.trim() || undefined,
    unit_label: body.unit_label?.trim() || undefined,
    price_minor: typeof body.price_minor === 'number' ? body.price_minor : undefined,
    currency: body.currency?.trim() || undefined,
    capacity_total: typeof body.capacity_total === 'number' ? body.capacity_total : undefined,
  })
  return NextResponse.json({ resource })
}
