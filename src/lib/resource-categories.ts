import type { ResourceCategory } from '@/lib/types'

// Pure constants only — no Node/DB imports — so client components (the public
// directory, the coordinator booking panel) can use these without pulling the
// server-only resource-bookings.ts (which touches node:fs/promises) into the browser bundle.

export const RESOURCE_CATEGORIES: ResourceCategory[] = [
  'venue',
  'cemetery_plot',
  'catering',
  'casket_hearse',
  'equipment',
]

export const RESOURCE_CATEGORY_LABEL: Record<ResourceCategory, string> = {
  venue: 'Venue / hall',
  cemetery_plot: 'Memorial park plot',
  catering: 'Catering',
  casket_hearse: 'Casket & hearse',
  equipment: 'Equipment hire',
}
