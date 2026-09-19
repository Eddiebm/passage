'use client'

import { useState } from 'react'
import { SiteHeader } from '@/components/site-header'
import { RESOURCE_CATEGORIES, RESOURCE_CATEGORY_LABEL } from '@/lib/resource-categories'
import type { BookableResource, ResourceCategory, ResourceProvider } from '@/lib/types'

function newProviderDraft() {
  return {
    name: '',
    category: 'venue' as ResourceCategory,
    city: '',
    region: '',
    contact_name: '',
    contact_phone: '',
    contact_email: '',
    notes: '',
  }
}

function newResourceDraft() {
  return {
    provider_id: '',
    category: 'venue' as ResourceCategory,
    name: '',
    description: '',
    unit_label: '',
    price: '',
    currency: 'GHS',
    capacity_total: '',
  }
}

export function AdminResourcesCatalog() {
  const [password, setPassword] = useState('')
  const [loggedIn, setLoggedIn] = useState(false)
  const [providers, setProviders] = useState<ResourceProvider[]>([])
  const [resources, setResources] = useState<BookableResource[]>([])
  const [providerDraft, setProviderDraft] = useState(newProviderDraft())
  const [resourceDraft, setResourceDraft] = useState(newResourceDraft())
  const [msg, setMsg] = useState<string | null>(null)

  async function login() {
    setMsg(null)
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    if (!res.ok) {
      const j = await res.json()
      setMsg(j.error || 'Login failed')
      return
    }
    setLoggedIn(true)
    await refresh()
  }

  async function refresh() {
    const [providersRes, resourcesRes] = await Promise.all([
      fetch('/api/admin/catalog/providers'),
      fetch('/api/admin/catalog/resources'),
    ])
    if (!providersRes.ok || !resourcesRes.ok) {
      setLoggedIn(false)
      return
    }
    const providersJson = (await providersRes.json()) as { providers: ResourceProvider[] }
    const resourcesJson = (await resourcesRes.json()) as { resources: BookableResource[] }
    setProviders(providersJson.providers)
    setResources(resourcesJson.resources)
  }

  async function addProvider() {
    if (!providerDraft.name.trim()) {
      setMsg('Provider name is required.')
      return
    }
    const res = await fetch('/api/admin/catalog/providers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(providerDraft),
    })
    if (!res.ok) {
      const j = await res.json().catch(() => ({}))
      setMsg(j.error || 'Could not add provider.')
      return
    }
    setProviderDraft(newProviderDraft())
    setMsg('Provider added.')
    await refresh()
  }

  async function toggleProviderActive(provider: ResourceProvider) {
    const res = await fetch(`/api/admin/catalog/providers/${provider.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !provider.active }),
    })
    if (!res.ok) {
      setMsg('Could not update provider.')
      return
    }
    await refresh()
  }

  async function addResource() {
    if (!resourceDraft.provider_id || !resourceDraft.name.trim()) {
      setMsg('Provider and resource name are required.')
      return
    }
    const priceMajor = Number.parseFloat(resourceDraft.price)
    const capacity = Number.parseInt(resourceDraft.capacity_total, 10)
    const res = await fetch('/api/admin/catalog/resources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider_id: resourceDraft.provider_id,
        category: resourceDraft.category,
        name: resourceDraft.name,
        description: resourceDraft.description || undefined,
        unit_label: resourceDraft.unit_label || undefined,
        price_minor: Number.isFinite(priceMajor) ? Math.round(priceMajor * 100) : undefined,
        currency: resourceDraft.currency,
        capacity_total: Number.isFinite(capacity) ? capacity : undefined,
      }),
    })
    if (!res.ok) {
      const j = await res.json().catch(() => ({}))
      setMsg(j.error || 'Could not add resource.')
      return
    }
    setResourceDraft(newResourceDraft())
    setMsg('Resource added.')
    await refresh()
  }

  async function toggleResourceActive(resource: BookableResource) {
    const res = await fetch(`/api/admin/catalog/resources/${resource.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !resource.active }),
    })
    if (!res.ok) {
      setMsg('Could not update resource.')
      return
    }
    await refresh()
  }

  return (
    <div className="min-h-full bg-[#1A1A1A] text-[#FAFAF8]">
      <SiteHeader />
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-10">
        <div>
          <h1 className="text-2xl font-semibold">Venue &amp; vendor catalog</h1>
          <p className="mt-1 text-sm text-[#FAFAF8]/70">
            Manage the shared directory of venues, memorial-park plots, caterers, casket &amp; hearse
            providers, and equipment hire that coordinators can book from a memorial&apos;s edit portal.
          </p>
        </div>

        {!loggedIn ? (
          <div className="space-y-3 rounded-lg border border-[#3D2B1F]/40 bg-[#3D2B1F]/20 p-4">
            <p className="text-sm text-[#FAFAF8]/80">
              Set <code className="text-[#C9A02C]">PASSAGE_ADMIN_PASSWORD</code> in your environment, then sign in
              here.
            </p>
            <input
              type="password"
              className="w-full max-w-xs rounded border border-[#FAFAF8]/20 bg-[#1A1A1A] px-3 py-2 text-sm"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Admin password"
            />
            <button
              type="button"
              className="block rounded-md bg-[#C9A02C] px-4 py-2 text-sm font-medium text-[#1A1A1A]"
              onClick={login}
            >
              Sign in
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            <section className="space-y-3 rounded-lg border border-[#3D2B1F]/40 bg-[#3D2B1F]/20 p-4">
              <h2 className="font-semibold">Add a provider</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  className="rounded border border-[#FAFAF8]/20 bg-[#1A1A1A] px-3 py-2 text-sm"
                  placeholder="Provider name (e.g. Osu Cemetery)"
                  value={providerDraft.name}
                  onChange={(e) => setProviderDraft({ ...providerDraft, name: e.target.value })}
                />
                <select
                  className="rounded border border-[#FAFAF8]/20 bg-[#1A1A1A] px-3 py-2 text-sm"
                  value={providerDraft.category}
                  onChange={(e) =>
                    setProviderDraft({ ...providerDraft, category: e.target.value as ResourceCategory })
                  }
                >
                  {RESOURCE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {RESOURCE_CATEGORY_LABEL[c]}
                    </option>
                  ))}
                </select>
                <input
                  className="rounded border border-[#FAFAF8]/20 bg-[#1A1A1A] px-3 py-2 text-sm"
                  placeholder="City"
                  value={providerDraft.city}
                  onChange={(e) => setProviderDraft({ ...providerDraft, city: e.target.value })}
                />
                <input
                  className="rounded border border-[#FAFAF8]/20 bg-[#1A1A1A] px-3 py-2 text-sm"
                  placeholder="Region"
                  value={providerDraft.region}
                  onChange={(e) => setProviderDraft({ ...providerDraft, region: e.target.value })}
                />
                <input
                  className="rounded border border-[#FAFAF8]/20 bg-[#1A1A1A] px-3 py-2 text-sm"
                  placeholder="Contact name"
                  value={providerDraft.contact_name}
                  onChange={(e) => setProviderDraft({ ...providerDraft, contact_name: e.target.value })}
                />
                <input
                  className="rounded border border-[#FAFAF8]/20 bg-[#1A1A1A] px-3 py-2 text-sm"
                  placeholder="Contact phone"
                  value={providerDraft.contact_phone}
                  onChange={(e) => setProviderDraft({ ...providerDraft, contact_phone: e.target.value })}
                />
                <input
                  className="rounded border border-[#FAFAF8]/20 bg-[#1A1A1A] px-3 py-2 text-sm sm:col-span-2"
                  placeholder="Contact email"
                  value={providerDraft.contact_email}
                  onChange={(e) => setProviderDraft({ ...providerDraft, contact_email: e.target.value })}
                />
                <textarea
                  className="rounded border border-[#FAFAF8]/20 bg-[#1A1A1A] px-3 py-2 text-sm sm:col-span-2"
                  placeholder="Notes"
                  value={providerDraft.notes}
                  onChange={(e) => setProviderDraft({ ...providerDraft, notes: e.target.value })}
                />
              </div>
              <button
                type="button"
                className="rounded-md bg-[#C9A02C] px-4 py-2 text-sm font-medium text-[#1A1A1A]"
                onClick={addProvider}
              >
                Add provider
              </button>
            </section>

            <section className="space-y-3">
              <h2 className="font-semibold">Providers ({providers.length})</h2>
              <ul className="space-y-2">
                {providers.map((p) => (
                  <li
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#3D2B1F]/40 bg-[#3D2B1F]/20 p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">
                        {p.name}{' '}
                        <span className="text-xs font-normal text-[#FAFAF8]/50">
                          · {RESOURCE_CATEGORY_LABEL[p.category]}
                        </span>
                      </p>
                      <p className="text-xs text-[#FAFAF8]/60">
                        {[p.city, p.region].filter(Boolean).join(', ') || '—'}
                        {!p.active && ' · inactive'}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="rounded border border-[#C9A02C]/50 px-3 py-1 text-xs font-medium text-[#C9A02C]"
                      onClick={() => void toggleProviderActive(p)}
                    >
                      {p.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </li>
                ))}
                {providers.length === 0 && (
                  <p className="text-sm text-[#FAFAF8]/60">No providers yet — add one above.</p>
                )}
              </ul>
            </section>

            <section className="space-y-3 rounded-lg border border-[#3D2B1F]/40 bg-[#3D2B1F]/20 p-4">
              <h2 className="font-semibold">Add a bookable resource</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  className="rounded border border-[#FAFAF8]/20 bg-[#1A1A1A] px-3 py-2 text-sm sm:col-span-2"
                  value={resourceDraft.provider_id}
                  onChange={(e) => {
                    const provider = providers.find((p) => p.id === e.target.value)
                    setResourceDraft({
                      ...resourceDraft,
                      provider_id: e.target.value,
                      category: provider?.category ?? resourceDraft.category,
                    })
                  }}
                >
                  <option value="">— Select provider —</option>
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({RESOURCE_CATEGORY_LABEL[p.category]})
                    </option>
                  ))}
                </select>
                <input
                  className="rounded border border-[#FAFAF8]/20 bg-[#1A1A1A] px-3 py-2 text-sm"
                  placeholder="Resource name (e.g. Section B plot)"
                  value={resourceDraft.name}
                  onChange={(e) => setResourceDraft({ ...resourceDraft, name: e.target.value })}
                />
                <input
                  className="rounded border border-[#FAFAF8]/20 bg-[#1A1A1A] px-3 py-2 text-sm"
                  placeholder="Unit label (e.g. plot, seat, day)"
                  value={resourceDraft.unit_label}
                  onChange={(e) => setResourceDraft({ ...resourceDraft, unit_label: e.target.value })}
                />
                <input
                  className="rounded border border-[#FAFAF8]/20 bg-[#1A1A1A] px-3 py-2 text-sm"
                  placeholder="Price (major units, e.g. 1500)"
                  value={resourceDraft.price}
                  onChange={(e) => setResourceDraft({ ...resourceDraft, price: e.target.value })}
                />
                <input
                  className="rounded border border-[#FAFAF8]/20 bg-[#1A1A1A] px-3 py-2 text-sm"
                  placeholder="Currency (e.g. GHS)"
                  value={resourceDraft.currency}
                  onChange={(e) => setResourceDraft({ ...resourceDraft, currency: e.target.value })}
                />
                <input
                  className="rounded border border-[#FAFAF8]/20 bg-[#1A1A1A] px-3 py-2 text-sm"
                  placeholder="Capacity (optional)"
                  value={resourceDraft.capacity_total}
                  onChange={(e) => setResourceDraft({ ...resourceDraft, capacity_total: e.target.value })}
                />
                <textarea
                  className="rounded border border-[#FAFAF8]/20 bg-[#1A1A1A] px-3 py-2 text-sm sm:col-span-2"
                  placeholder="Description"
                  value={resourceDraft.description}
                  onChange={(e) => setResourceDraft({ ...resourceDraft, description: e.target.value })}
                />
              </div>
              <button
                type="button"
                className="rounded-md bg-[#C9A02C] px-4 py-2 text-sm font-medium text-[#1A1A1A]"
                onClick={addResource}
              >
                Add resource
              </button>
            </section>

            <section className="space-y-3">
              <h2 className="font-semibold">Bookable resources ({resources.length})</h2>
              <ul className="space-y-2">
                {resources.map((r) => {
                  const provider = providers.find((p) => p.id === r.provider_id)
                  return (
                    <li
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#3D2B1F]/40 bg-[#3D2B1F]/20 p-3 text-sm"
                    >
                      <div>
                        <p className="font-medium">
                          {r.name}{' '}
                          <span className="text-xs font-normal text-[#FAFAF8]/50">
                            · {RESOURCE_CATEGORY_LABEL[r.category]}
                          </span>
                        </p>
                        <p className="text-xs text-[#FAFAF8]/60">
                          {provider?.name ?? 'Unknown provider'}
                          {r.price_minor != null &&
                            ` · ${r.currency} ${(r.price_minor / 100).toLocaleString()}${r.unit_label ? ` / ${r.unit_label}` : ''}`}
                          {!r.active && ' · inactive'}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="rounded border border-[#C9A02C]/50 px-3 py-1 text-xs font-medium text-[#C9A02C]"
                        onClick={() => void toggleResourceActive(r)}
                      >
                        {r.active ? 'Deactivate' : 'Activate'}
                      </button>
                    </li>
                  )
                })}
                {resources.length === 0 && (
                  <p className="text-sm text-[#FAFAF8]/60">No resources yet — add one above.</p>
                )}
              </ul>
            </section>
          </div>
        )}
        {msg && <p className="text-sm text-[#FAFAF8]/80">{msg}</p>}
      </div>
    </div>
  )
}
