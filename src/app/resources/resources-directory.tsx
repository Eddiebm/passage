'use client'

import { useEffect, useState } from 'react'
import { RESOURCE_CATEGORIES } from '@/lib/resource-categories'
import type { ResourceCategory } from '@/lib/types'

const SECTION_TITLE: Record<ResourceCategory, string> = {
  venue: 'Venues & halls',
  cemetery_plot: 'Memorial park plots',
  catering: 'Catering',
  casket_hearse: 'Casket & hearse',
  equipment: 'Equipment hire',
}

interface ResourceItem {
  id: string
  category: ResourceCategory
  name: string
  description?: string
  unit_label?: string
  price_minor?: number
  currency: string
  provider_name: string
  provider_city?: string
  provider_region?: string
}

function formatPrice(r: ResourceItem): string {
  if (r.price_minor == null) return 'Price on request'
  const amount = (r.price_minor / 100).toLocaleString()
  return `${r.currency} ${amount}${r.unit_label ? ` / ${r.unit_label}` : ''}`
}

export function ResourcesDirectory() {
  const [resources, setResources] = useState<ResourceItem[] | null>(null)

  useEffect(() => {
    void fetch('/api/resources')
      .then((res) => res.json())
      .then((json: { resources: ResourceItem[] }) => setResources(json.resources ?? []))
      .catch(() => setResources([]))
  }, [])

  if (resources === null) {
    return <p className="mt-8 text-sm text-[#1A1A1A]/60">Loading directory…</p>
  }

  if (resources.length === 0) {
    return (
      <p className="mt-8 text-sm text-[#1A1A1A]/60">
        No venues, memorial parks, or vendors are listed yet. Check back soon.
      </p>
    )
  }

  return (
    <div className="mt-8 space-y-10">
      {RESOURCE_CATEGORIES.map((category) => {
        const items = resources.filter((r) => r.category === category)
        if (items.length === 0) return null
        return (
          <section key={category} className="space-y-4">
            <h2 className="text-lg font-semibold text-[#1A1A1A]">{SECTION_TITLE[category]}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((r) => (
                <article
                  key={r.id}
                  className="flex flex-col gap-2 rounded-lg border border-[#3D2B1F]/12 bg-white p-4 shadow-sm"
                >
                  <p className="text-sm font-medium text-[#1A1A1A]">{r.name}</p>
                  <p className="text-xs text-[#1A1A1A]/60">
                    {r.provider_name}
                    {r.provider_city ? ` · ${r.provider_city}` : ''}
                    {r.provider_region ? `, ${r.provider_region}` : ''}
                  </p>
                  {r.description && <p className="text-xs text-[#1A1A1A]/70">{r.description}</p>}
                  <p className="mt-1 text-sm font-medium text-[#6B1F2A]">{formatPrice(r)}</p>
                </article>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
