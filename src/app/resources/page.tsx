import type { Metadata } from 'next'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { ResourcesDirectory } from './resources-directory'

export const metadata: Metadata = {
  title: 'Venues, memorial parks & vendors · Passage',
  description:
    'Browse venues and halls, memorial-park grave plots, catering, casket & hearse, and equipment-hire providers for a Ghanaian funeral.',
}

export default function ResourcesPage() {
  return (
    <div className="flex min-h-full flex-col bg-[#FAFAF8] text-[#1A1A1A]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 pb-16">
        <p className="text-xs uppercase tracking-[0.2em] text-[#C9A02C]">Passage</p>
        <h1 className="mt-2 text-3xl font-semibold">Venues, memorial parks &amp; vendors</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#1A1A1A]/70">
          Browse halls, memorial-park grave plots, catering, casket &amp; hearse, and equipment hire. Ask your
          family coordinator to request a booking from the memorial&apos;s edit portal — payment goes directly
          to the vendor.
        </p>
        <ResourcesDirectory />
      </main>
      <SiteFooter />
    </div>
  )
}
