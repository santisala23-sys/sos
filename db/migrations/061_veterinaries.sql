CREATE TABLE IF NOT EXISTS veterinarians (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 160),
  address TEXT NOT NULL DEFAULT '' CHECK (char_length(address) <= 200),
  phone TEXT NOT NULL DEFAULT '' CHECK (char_length(phone) <= 40),
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS veterinarians_active_sort_idx ON veterinarians (is_active, sort_order, name);

ALTER TABLE qr_profiles
  ADD COLUMN IF NOT EXISTS veterinary_id UUID REFERENCES veterinarians (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS qr_profiles_veterinary_id_idx ON qr_profiles (veterinary_id)
  WHERE veterinary_id IS NOT NULL;