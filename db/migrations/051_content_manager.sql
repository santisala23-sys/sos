-- CM: piezas de redes sincronizadas desde SOSme Studio (la Mac).

CREATE TABLE IF NOT EXISTS cm_pieces (
  id TEXT PRIMARY KEY,
  month TEXT NOT NULL,
  data JSONB NOT NULL,
  media JSONB NOT NULL,
  pending JSONB,
  rev INT NOT NULL DEFAULT 0,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS cm_pieces_month_idx ON cm_pieces (month);

CREATE TABLE IF NOT EXISTS cm_state (
  id INT PRIMARY KEY CHECK (id = 1),
  token_hash TEXT,
  guiones JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_sync_at TIMESTAMPTZ
);

INSERT INTO cm_state (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
