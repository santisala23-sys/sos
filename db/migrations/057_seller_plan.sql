-- Plan mensual de vendedores: independiente de CM, aunque reutiliza sus placas.
-- Las tareas de grabar son pedidos de contenido (plan_key); las de compartir, piezas con día.
ALTER TABLE content_requests ADD COLUMN IF NOT EXISTS plan_key TEXT UNIQUE;

CREATE TABLE IF NOT EXISTS seller_share_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_key TEXT NOT NULL UNIQUE CHECK (char_length(plan_key) BETWEEN 1 AND 80),
  month TEXT NOT NULL CHECK (month ~ '^[0-9]{4}-[0-9]{2}$'),
  day DATE NOT NULL,
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  caption TEXT NOT NULL DEFAULT '' CHECK (char_length(caption) <= 2000),
  piece_id TEXT,
  media JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS seller_share_items_day_idx ON seller_share_items (day);

CREATE TABLE IF NOT EXISTS seller_share_done (
  seller_id UUID NOT NULL REFERENCES sellers (id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES seller_share_items (id) ON DELETE CASCADE,
  done_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (seller_id, item_id)
);
