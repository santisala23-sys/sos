-- Vendedores SOSme: acceso por link personal, cupón y pedidos de contenido con cortes.
CREATE TABLE IF NOT EXISTS sellers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
  coupon_code TEXT NOT NULL UNIQUE CHECK (coupon_code ~ '^[A-Z0-9]{3,20}$'),
  access_token_hash TEXT NOT NULL UNIQUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS content_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  intro TEXT NOT NULL DEFAULT '' CHECK (char_length(intro) <= 500),
  kind TEXT NOT NULL DEFAULT 'video' CHECK (kind IN ('video', 'foto')),
  suggested_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS content_request_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES content_requests (id) ON DELETE CASCADE,
  position INT NOT NULL CHECK (position BETWEEN 1 AND 20),
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  instruction TEXT NOT NULL DEFAULT '' CHECK (char_length(instruction) <= 400),
  example_drive_id TEXT CHECK (char_length(example_drive_id) <= 120),
  UNIQUE (request_id, position)
);

CREATE TABLE IF NOT EXISTS seller_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES content_requests (id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES sellers (id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'todo'
    CHECK (status IN ('todo', 'uploaded', 'editing', 'review', 'ready', 'published', 'redo')),
  note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (request_id, seller_id)
);

CREATE INDEX IF NOT EXISTS seller_requests_seller_idx ON seller_requests (seller_id, status);

CREATE TABLE IF NOT EXISTS seller_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_request_id UUID NOT NULL REFERENCES seller_requests (id) ON DELETE CASCADE,
  step_id UUID NOT NULL REFERENCES content_request_steps (id) ON DELETE CASCADE,
  drive_file_id TEXT NOT NULL CHECK (char_length(drive_file_id) <= 120),
  mime TEXT NOT NULL DEFAULT '',
  size_bytes BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (seller_request_id, step_id)
);
