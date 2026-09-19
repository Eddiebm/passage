-- Venue / memorial-park / vendor directory + per-memorial bookings.
-- Covers venue & hall hire, cemetery / memorial-park grave plots, catering,
-- casket & hearse / embalming services, and equipment hire (canopy, chairs, PA, generator).

CREATE TABLE IF NOT EXISTS resource_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('venue', 'cemetery_plot', 'catering', 'casket_hearse', 'equipment')),
  city TEXT,
  region TEXT,
  contact_name TEXT,
  contact_phone TEXT,
  contact_email TEXT,
  notes TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookable_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('venue', 'cemetery_plot', 'catering', 'casket_hearse', 'equipment')),
  name TEXT NOT NULL,
  description TEXT,
  unit_label TEXT,
  price_minor INTEGER,
  currency TEXT NOT NULL DEFAULT 'GHS',
  capacity_total INTEGER,
  metadata JSONB,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS bookable_resources_category_idx ON bookable_resources (category, active);
CREATE INDEX IF NOT EXISTS bookable_resources_provider_idx ON bookable_resources (provider_id);

CREATE TABLE IF NOT EXISTS resource_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memorial_slug TEXT NOT NULL,
  resource_id UUID NOT NULL,
  provider_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'cancelled', 'completed')),
  booking_date DATE,
  quantity INTEGER NOT NULL DEFAULT 1,
  amount_minor INTEGER,
  currency TEXT NOT NULL DEFAULT 'GHS',
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'deposit_paid', 'paid')),
  payment_note TEXT,
  requested_by_name TEXT,
  requested_by_contact TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS resource_bookings_slug_idx ON resource_bookings (memorial_slug);
CREATE INDEX IF NOT EXISTS resource_bookings_resource_date_idx ON resource_bookings (resource_id, booking_date);
