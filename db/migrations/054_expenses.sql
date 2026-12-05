CREATE TABLE IF NOT EXISTS expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  concept TEXT NOT NULL CHECK (char_length(concept) BETWEEN 1 AND 160),
  category TEXT NOT NULL DEFAULT 'otros'
    CHECK (category IN ('produccion', 'insumos', 'envios', 'publicidad', 'software', 'otros')),
  supplier TEXT CHECK (char_length(supplier) <= 120),
  unit_cost_cents BIGINT NOT NULL CHECK (unit_cost_cents >= 0),
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 100000),
  spent_on DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  created_by UUID REFERENCES users (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS expenses_spent_on_idx ON expenses (spent_on DESC, created_at DESC);
