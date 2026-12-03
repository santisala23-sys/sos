-- Reportes de problemas que mandan los tutores desde la app.
CREATE TABLE IF NOT EXISTS support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number SERIAL,
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'otro'
    CHECK (category IN ('qr', 'alertas', 'cuenta', 'compra', 'otro')),
  message TEXT NOT NULL CHECK (char_length(message) BETWEEN 10 AND 2000),
  contact_phone TEXT CHECK (char_length(contact_phone) <= 40),
  page_path TEXT CHECK (char_length(page_path) <= 200),
  status TEXT NOT NULL DEFAULT 'nuevo'
    CHECK (status IN ('nuevo', 'en_curso', 'resuelto')),
  admin_note TEXT NOT NULL DEFAULT '' CHECK (char_length(admin_note) <= 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS support_tickets_status_idx ON support_tickets (status, created_at DESC);

-- Ventas cargadas a mano desde el panel de administración.
CREATE TABLE IF NOT EXISTS manual_sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL CHECK (char_length(customer_name) BETWEEN 1 AND 120),
  product_name TEXT NOT NULL CHECK (char_length(product_name) BETWEEN 1 AND 160),
  unit_price_cents BIGINT NOT NULL CHECK (unit_price_cents >= 0),
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 10000),
  created_by UUID REFERENCES users (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS manual_sales_created_idx ON manual_sales (created_at DESC);
