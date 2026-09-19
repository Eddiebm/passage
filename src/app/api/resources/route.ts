import { NextResponse } from 'next/server'
import { listPublicResources, RESOURCE_CATEGORIES } from '@/lib/resource-bookings'
import type { ResourceCategory } from '@/lib/types'

const CATEGORIES = new Set<ResourceCategory>(RESOURCE_CATEGORIES)

/** Public, no-auth directory of active venues, memorial-park plots, caterers, casket/hearse
 * providers, and equipment hire — coordinators book through the family edit portal (PIN). */
export async function GET(request: Request) {
  const category = new URL(request.url).searchParams.get('category')
  const resources = await listPublicResources(
    category && CATEGORIES.has(category as ResourceCategory) ? { category: category as ResourceCategory } : undefined,
  )
  return NextResponse.json({ resources })
}
