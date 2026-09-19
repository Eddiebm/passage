'use client'

import { useEffect, useState } from 'react'
import { RESOURCE_CATEGORY_LABEL } from '@/lib/resource-categories'
import type {
  ResourceBooking,
  ResourceBookingPaymentStatus,
  ResourceBookingStatus,
} from '@/lib/types'

interface ResourceOption {
  id: string
  name: string
  category: string
  provider_name: string
  provider_city?: string
  price_minor?: number
  currency: string
  unit_label?: string
}

interface Props {
  slug: string
  pin: string
  onMessage?: (msg: string) => void
}

const STATUS_LABEL: Record<ResourceBookingStatus, string> = {
  requested: 'Requested',
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
  completed: 'Completed',
}

const PAYMENT_LABEL: Record<ResourceBookingPaymentStatus, string> = {
  unpaid: 'Unpaid',
  deposit_paid: 'Deposit paid',
  paid: 'Paid in full',
}

function formatPrice(resource: ResourceOption): string {
  if (resource.price_minor == null) return 'Price on request'
  const amount = (resource.price_minor / 100).toLocaleString()
  return `${resource.currency} ${amount}${resource.unit_label ? ` / ${resource.unit_label}` : ''}`
}

export function ResourceBookingPanel({ slug, pin, onMessage }: Props) {
  const [resources, setResources] = useState<ResourceOption[]>([])
  const [bookings, setBookings] = useState<ResourceBooking[]>([])
  const [resourceId, setResourceId] = useState('')
  const [bookingDate, setBookingDate] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [requestedByName, setRequestedByName] = useState('')
  const [requestedByContact, setRequestedByContact] = useState('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void fetch('/api/resources')
      .then((res) => res.json())
      .then((json: { resources: ResourceOption[] }) => setResources(json.resources ?? []))
      .catch(() => {})
  }, [])

  async function loadBookings() {
    if (!pin) return
    const res = await fetch(`/api/memorials/${slug}/bookings`, {
      headers: { 'x-passage-pin': pin },
    })
    if (!res.ok) return
    const json = (await res.json()) as { bookings: ResourceBooking[] }
    setBookings(json.bookings)
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadBookings()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin, slug])

  async function submitBooking() {
    if (!pin) {
      onMessage?.('Enter your PIN first.')
      return
    }
    if (!resourceId) {
      onMessage?.('Choose a resource to book.')
      return
    }
    setBusy(true)
    try {
      const res = await fetch(`/api/memorials/${slug}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-passage-pin': pin },
        body: JSON.stringify({
          pin,
          resource_id: resourceId,
          booking_date: bookingDate || undefined,
          quantity: Number.parseInt(quantity, 10) || 1,
          requested_by_name: requestedByName || undefined,
          requested_by_contact: requestedByContact || undefined,
          notes: notes || undefined,
        }),
      })
      const json = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        onMessage?.(json.error || 'Could not create booking request.')
        return
      }
      setResourceId('')
      setBookingDate('')
      setQuantity('1')
      setNotes('')
      onMessage?.('Booking requested.')
      await loadBookings()
    } finally {
      setBusy(false)
    }
  }

  async function patchBooking(id: string, patch: Record<string, unknown>) {
    const res = await fetch(`/api/memorials/${slug}/bookings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-passage-pin': pin },
      body: JSON.stringify({ pin, ...patch }),
    })
    if (!res.ok) {
      onMessage?.('Could not update booking.')
      return
    }
    await loadBookings()
  }

  const resourceById = new Map(resources.map((r) => [r.id, r]))

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2">
        <select
          className="rounded border border-[#3D2B1F]/20 px-3 py-2 text-sm sm:col-span-2"
          value={resourceId}
          onChange={(e) => setResourceId(e.target.value)}
        >
          <option value="">— Choose a venue, plot, caterer, or vendor —</option>
          {resources.map((r) => (
            <option key={r.id} value={r.id}>
              {RESOURCE_CATEGORY_LABEL[r.category as keyof typeof RESOURCE_CATEGORY_LABEL] ?? r.category} ·{' '}
              {r.name} ({r.provider_name}
              {r.provider_city ? `, ${r.provider_city}` : ''}) · {formatPrice(r)}
            </option>
          ))}
        </select>
        <input
          type="date"
          className="rounded border border-[#3D2B1F]/20 px-3 py-2 text-sm"
          value={bookingDate}
          onChange={(e) => setBookingDate(e.target.value)}
        />
        <input
          type="number"
          min={1}
          className="rounded border border-[#3D2B1F]/20 px-3 py-2 text-sm"
          placeholder="Quantity"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />
        <input
          className="rounded border border-[#3D2B1F]/20 px-3 py-2 text-sm"
          placeholder="Requested by (name)"
          value={requestedByName}
          onChange={(e) => setRequestedByName(e.target.value)}
        />
        <input
          className="rounded border border-[#3D2B1F]/20 px-3 py-2 text-sm"
          placeholder="Contact (phone/WhatsApp)"
          value={requestedByContact}
          onChange={(e) => setRequestedByContact(e.target.value)}
        />
        <textarea
          className="rounded border border-[#3D2B1F]/20 px-3 py-2 text-sm sm:col-span-2"
          placeholder="Notes for the vendor"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>
      <button
        type="button"
        disabled={busy}
        className="rounded-md bg-[#C9A02C] px-4 py-2 text-sm font-medium text-[#1A1A1A] disabled:opacity-50"
        onClick={() => void submitBooking()}
      >
        Request booking
      </button>
      {resources.length === 0 && (
        <p className="text-xs text-[#1A1A1A]/55">
          No venues, plots, or vendors are listed yet — ask Passage to add them to the catalog.
        </p>
      )}

      {bookings.length > 0 && (
        <div className="overflow-x-auto rounded border border-[#3D2B1F]/12">
          <table className="min-w-full text-left text-xs">
            <thead className="bg-[#3D2B1F]/5 text-[#1A1A1A]/70">
              <tr>
                <th className="px-2 py-2 font-medium">Resource</th>
                <th className="px-2 py-2 font-medium">Date</th>
                <th className="px-2 py-2 font-medium">Qty</th>
                <th className="px-2 py-2 font-medium">Amount</th>
                <th className="px-2 py-2 font-medium">Status</th>
                <th className="px-2 py-2 font-medium">Payment</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => {
                const resource = resourceById.get(b.resource_id)
                return (
                  <tr key={b.id} className="border-t border-[#3D2B1F]/10">
                    <td className="px-2 py-2">{resource?.name ?? b.resource_id}</td>
                    <td className="px-2 py-2 whitespace-nowrap">{b.booking_date ?? '—'}</td>
                    <td className="px-2 py-2">{b.quantity}</td>
                    <td className="px-2 py-2 whitespace-nowrap">
                      {b.amount_minor != null ? `${b.currency} ${(b.amount_minor / 100).toLocaleString()}` : '—'}
                    </td>
                    <td className="px-2 py-2">
                      <select
                        className="rounded border border-[#3D2B1F]/20 px-1 py-1"
                        value={b.status}
                        onChange={(e) => void patchBooking(b.id, { status: e.target.value })}
                      >
                        {Object.entries(STATUS_LABEL).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-2">
                      <select
                        className="rounded border border-[#3D2B1F]/20 px-1 py-1"
                        value={b.payment_status}
                        onChange={(e) => void patchBooking(b.id, { payment_status: e.target.value })}
                      >
                        {Object.entries(PAYMENT_LABEL).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
