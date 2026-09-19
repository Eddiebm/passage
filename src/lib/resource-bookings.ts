import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { getDb, hasDatabaseEnv } from '@/lib/db'
import type {
  BookableResource,
  ResourceBooking,
  ResourceBookingPaymentStatus,
  ResourceBookingStatus,
  ResourceCategory,
  ResourceProvider,
} from '@/lib/types'

// Venue/hall, memorial-park grave plot, catering, casket & hearse, and equipment-hire
// directory + per-memorial bookings. Postgres-backed when DATABASE_URL/POSTGRES_URL is
// set; otherwise falls back to one JSON file per row under `.passage-dev/resource-bookings/`
// (same friction-free local-dev story as the rest of Passage — see memorial-store.ts).
//
// Server-only (uses node:fs/promises + Postgres) — category constants live in the
// client-safe src/lib/resource-categories.ts instead, re-exported here for convenience.

export { RESOURCE_CATEGORIES, RESOURCE_CATEGORY_LABEL } from '@/lib/resource-categories'

function fileStoreRoot(subdir: string): string {
  const base = process.env.VERCEL
    ? path.join('/tmp', 'passage-dev')
    : path.join(process.cwd(), '.passage-dev')
  return path.join(base, 'resource-bookings', subdir)
}

async function jsonDirRead<T>(subdir: string, id: string): Promise<T | null> {
  try {
    const raw = await readFile(path.join(fileStoreRoot(subdir), `${id}.json`), 'utf8')
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

async function jsonDirWrite<T>(subdir: string, id: string, row: T): Promise<void> {
  const root = fileStoreRoot(subdir)
  await mkdir(root, { recursive: true })
  await writeFile(path.join(root, `${id}.json`), JSON.stringify(row, null, 2), 'utf8')
}

async function jsonDirList<T>(subdir: string): Promise<T[]> {
  const root = fileStoreRoot(subdir)
  await mkdir(root, { recursive: true })
  const names = await readdir(root)
  const out: T[] = []
  for (const name of names) {
    if (!name.endsWith('.json')) continue
    try {
      out.push(JSON.parse(await readFile(path.join(root, name), 'utf8')) as T)
    } catch {
      // skip a corrupt row rather than fail the whole listing
    }
  }
  return out
}

// ---------------------------------------------------------------------------
// Providers
// ---------------------------------------------------------------------------

export interface CreateProviderInput {
  name: string
  category: ResourceCategory
  city?: string
  region?: string
  contact_name?: string
  contact_phone?: string
  contact_email?: string
  notes?: string
}

export type ProviderPatch = Partial<
  Pick<
    ResourceProvider,
    'name' | 'city' | 'region' | 'contact_name' | 'contact_phone' | 'contact_email' | 'notes' | 'active'
  >
>

export async function listProviders(opts?: { category?: ResourceCategory }): Promise<ResourceProvider[]> {
  let all: ResourceProvider[]
  if (hasDatabaseEnv()) {
    const sql = getDb()
    all = (await sql`
      SELECT id::text, name, category, city, region, contact_name, contact_phone, contact_email,
             notes, active, created_at
      FROM resource_providers
      ORDER BY name ASC
    `) as ResourceProvider[]
  } else {
    all = (await jsonDirList<ResourceProvider>('providers')).sort((a, b) => a.name.localeCompare(b.name))
  }
  return opts?.category ? all.filter((p) => p.category === opts.category) : all
}

export async function createProvider(input: CreateProviderInput): Promise<ResourceProvider> {
  const id = randomUUID()
  const created_at = new Date().toISOString()
  const row: ResourceProvider = {
    id,
    name: input.name,
    category: input.category,
    city: input.city,
    region: input.region,
    contact_name: input.contact_name,
    contact_phone: input.contact_phone,
    contact_email: input.contact_email,
    notes: input.notes,
    active: true,
    created_at,
  }
  if (hasDatabaseEnv()) {
    const sql = getDb()
    await sql`
      INSERT INTO resource_providers (
        id, name, category, city, region, contact_name, contact_phone, contact_email, notes, active, created_at
      ) VALUES (
        ${id}::uuid, ${row.name}, ${row.category}, ${row.city ?? null}, ${row.region ?? null},
        ${row.contact_name ?? null}, ${row.contact_phone ?? null}, ${row.contact_email ?? null},
        ${row.notes ?? null}, true, ${created_at}::timestamptz
      )
    `
  } else {
    await jsonDirWrite('providers', id, row)
  }
  return row
}

export async function updateProvider(id: string, patch: ProviderPatch): Promise<ResourceProvider | null> {
  if (hasDatabaseEnv()) {
    const sql = getDb()
    const rows = (await sql`
      SELECT id::text, name, category, city, region, contact_name, contact_phone, contact_email,
             notes, active, created_at
      FROM resource_providers WHERE id = ${id}::uuid LIMIT 1
    `) as ResourceProvider[]
    const existing = rows[0]
    if (!existing) return null
    const next = { ...existing, ...patch }
    await sql`
      UPDATE resource_providers SET
        name = ${next.name}, city = ${next.city ?? null}, region = ${next.region ?? null},
        contact_name = ${next.contact_name ?? null}, contact_phone = ${next.contact_phone ?? null},
        contact_email = ${next.contact_email ?? null}, notes = ${next.notes ?? null}, active = ${next.active}
      WHERE id = ${id}::uuid
    `
    return next
  }
  const existing = await jsonDirRead<ResourceProvider>('providers', id)
  if (!existing) return null
  const next = { ...existing, ...patch }
  await jsonDirWrite('providers', id, next)
  return next
}

// ---------------------------------------------------------------------------
// Bookable resources
// ---------------------------------------------------------------------------

export interface CreateResourceInput {
  provider_id: string
  category: ResourceCategory
  name: string
  description?: string
  unit_label?: string
  price_minor?: number
  currency?: string
  capacity_total?: number
  metadata?: Record<string, unknown>
}

export type ResourcePatch = Partial<
  Pick<
    BookableResource,
    'name' | 'description' | 'unit_label' | 'price_minor' | 'currency' | 'capacity_total' | 'metadata' | 'active'
  >
>

export interface ResourceWithProvider extends BookableResource {
  provider_name: string
  provider_city?: string
  provider_region?: string
}

async function allResources(): Promise<BookableResource[]> {
  if (hasDatabaseEnv()) {
    const sql = getDb()
    return (await sql`
      SELECT id::text, provider_id::text, category, name, description, unit_label, price_minor,
             currency, capacity_total, metadata, active, created_at
      FROM bookable_resources
      ORDER BY name ASC
    `) as BookableResource[]
  }
  return (await jsonDirList<BookableResource>('resources')).sort((a, b) => a.name.localeCompare(b.name))
}

export async function listResources(opts?: {
  category?: ResourceCategory
  providerId?: string
}): Promise<BookableResource[]> {
  let list = await allResources()
  if (opts?.category) list = list.filter((r) => r.category === opts.category)
  if (opts?.providerId) list = list.filter((r) => r.provider_id === opts.providerId)
  return list
}

export async function getResource(id: string): Promise<BookableResource | null> {
  if (hasDatabaseEnv()) {
    const sql = getDb()
    const rows = (await sql`
      SELECT id::text, provider_id::text, category, name, description, unit_label, price_minor,
             currency, capacity_total, metadata, active, created_at
      FROM bookable_resources WHERE id = ${id}::uuid LIMIT 1
    `) as BookableResource[]
    return rows[0] ?? null
  }
  return jsonDirRead<BookableResource>('resources', id)
}

/** Active resources from active providers, joined with provider display fields, for the public directory. */
export async function listPublicResources(opts?: { category?: ResourceCategory }): Promise<ResourceWithProvider[]> {
  const [resources, providers] = await Promise.all([allResources(), listProviders()])
  const providerById = new Map(providers.map((p) => [p.id, p]))
  const out: ResourceWithProvider[] = []
  for (const r of resources) {
    if (!r.active) continue
    if (opts?.category && r.category !== opts.category) continue
    const provider = providerById.get(r.provider_id)
    if (!provider || !provider.active) continue
    out.push({
      ...r,
      provider_name: provider.name,
      provider_city: provider.city,
      provider_region: provider.region,
    })
  }
  return out
}

export async function createResource(input: CreateResourceInput): Promise<BookableResource> {
  const id = randomUUID()
  const created_at = new Date().toISOString()
  const row: BookableResource = {
    id,
    provider_id: input.provider_id,
    category: input.category,
    name: input.name,
    description: input.description,
    unit_label: input.unit_label,
    price_minor: input.price_minor,
    currency: input.currency || 'GHS',
    capacity_total: input.capacity_total,
    metadata: input.metadata,
    active: true,
    created_at,
  }
  if (hasDatabaseEnv()) {
    const sql = getDb()
    await sql`
      INSERT INTO bookable_resources (
        id, provider_id, category, name, description, unit_label, price_minor, currency,
        capacity_total, metadata, active, created_at
      ) VALUES (
        ${id}::uuid, ${row.provider_id}::uuid, ${row.category}, ${row.name}, ${row.description ?? null},
        ${row.unit_label ?? null}, ${row.price_minor ?? null}, ${row.currency},
        ${row.capacity_total ?? null}, ${row.metadata ? JSON.stringify(row.metadata) : null}::jsonb,
        true, ${created_at}::timestamptz
      )
    `
  } else {
    await jsonDirWrite('resources', id, row)
  }
  return row
}

export async function updateResource(id: string, patch: ResourcePatch): Promise<BookableResource | null> {
  if (hasDatabaseEnv()) {
    const sql = getDb()
    const rows = (await sql`
      SELECT id::text, provider_id::text, category, name, description, unit_label, price_minor,
             currency, capacity_total, metadata, active, created_at
      FROM bookable_resources WHERE id = ${id}::uuid LIMIT 1
    `) as BookableResource[]
    const existing = rows[0]
    if (!existing) return null
    const next = { ...existing, ...patch }
    await sql`
      UPDATE bookable_resources SET
        name = ${next.name}, description = ${next.description ?? null}, unit_label = ${next.unit_label ?? null},
        price_minor = ${next.price_minor ?? null}, currency = ${next.currency},
        capacity_total = ${next.capacity_total ?? null},
        metadata = ${next.metadata ? JSON.stringify(next.metadata) : null}::jsonb, active = ${next.active}
      WHERE id = ${id}::uuid
    `
    return next
  }
  const existing = await jsonDirRead<BookableResource>('resources', id)
  if (!existing) return null
  const next = { ...existing, ...patch }
  await jsonDirWrite('resources', id, next)
  return next
}

// ---------------------------------------------------------------------------
// Bookings (per memorial)
// ---------------------------------------------------------------------------

export interface CreateBookingInput {
  memorial_slug: string
  resource_id: string
  provider_id: string
  booking_date?: string
  quantity?: number
  amount_minor?: number
  currency?: string
  requested_by_name?: string
  requested_by_contact?: string
  notes?: string
}

export type BookingPatch = Partial<
  Pick<ResourceBooking, 'status' | 'payment_status' | 'payment_note' | 'booking_date' | 'quantity' | 'notes'>
>

export async function listBookingsForSlug(slug: string): Promise<ResourceBooking[]> {
  if (hasDatabaseEnv()) {
    const sql = getDb()
    return (await sql`
      SELECT id::text, memorial_slug, resource_id::text, provider_id::text, status, booking_date, quantity,
             amount_minor, currency, payment_status, payment_note, requested_by_name, requested_by_contact,
             notes, created_at, updated_at
      FROM resource_bookings WHERE memorial_slug = ${slug} ORDER BY created_at DESC
    `) as ResourceBooking[]
  }
  const all = await jsonDirList<ResourceBooking>('bookings')
  return all
    .filter((b) => b.memorial_slug === slug)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
}

export async function createBooking(input: CreateBookingInput): Promise<ResourceBooking> {
  const id = randomUUID()
  const now = new Date().toISOString()
  const row: ResourceBooking = {
    id,
    memorial_slug: input.memorial_slug,
    resource_id: input.resource_id,
    provider_id: input.provider_id,
    status: 'requested' as ResourceBookingStatus,
    booking_date: input.booking_date,
    quantity: input.quantity ?? 1,
    amount_minor: input.amount_minor,
    currency: input.currency || 'GHS',
    payment_status: 'unpaid' as ResourceBookingPaymentStatus,
    requested_by_name: input.requested_by_name,
    requested_by_contact: input.requested_by_contact,
    notes: input.notes,
    created_at: now,
    updated_at: now,
  }
  if (hasDatabaseEnv()) {
    const sql = getDb()
    await sql`
      INSERT INTO resource_bookings (
        id, memorial_slug, resource_id, provider_id, status, booking_date, quantity,
        amount_minor, currency, payment_status, requested_by_name, requested_by_contact, notes,
        created_at, updated_at
      ) VALUES (
        ${id}::uuid, ${row.memorial_slug}, ${row.resource_id}::uuid, ${row.provider_id}::uuid, 'requested',
        ${row.booking_date ?? null}::date, ${row.quantity}, ${row.amount_minor ?? null}, ${row.currency},
        'unpaid', ${row.requested_by_name ?? null}, ${row.requested_by_contact ?? null}, ${row.notes ?? null},
        ${now}::timestamptz, ${now}::timestamptz
      )
    `
  } else {
    await jsonDirWrite('bookings', id, row)
  }
  return row
}

/** Scoped by `memorial_slug` so a coordinator PIN for one memorial can't touch another's booking. */
export async function updateBooking(
  slug: string,
  id: string,
  patch: BookingPatch,
): Promise<ResourceBooking | null> {
  const now = new Date().toISOString()
  if (hasDatabaseEnv()) {
    const sql = getDb()
    const rows = (await sql`
      SELECT id::text, memorial_slug, resource_id::text, provider_id::text, status, booking_date, quantity,
             amount_minor, currency, payment_status, payment_note, requested_by_name, requested_by_contact,
             notes, created_at, updated_at
      FROM resource_bookings WHERE id = ${id}::uuid AND memorial_slug = ${slug} LIMIT 1
    `) as ResourceBooking[]
    const existing = rows[0]
    if (!existing) return null
    const next = { ...existing, ...patch, updated_at: now }
    await sql`
      UPDATE resource_bookings SET
        status = ${next.status}, payment_status = ${next.payment_status},
        payment_note = ${next.payment_note ?? null}, booking_date = ${next.booking_date ?? null}::date,
        quantity = ${next.quantity}, notes = ${next.notes ?? null}, updated_at = ${now}::timestamptz
      WHERE id = ${id}::uuid
    `
    return next
  }
  const existing = await jsonDirRead<ResourceBooking>('bookings', id)
  if (!existing || existing.memorial_slug !== slug) return null
  const next = { ...existing, ...patch, updated_at: now }
  await jsonDirWrite('bookings', id, next)
  return next
}
