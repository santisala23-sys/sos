-- Tienda: pedidos con precios, entrega, pago y cotización de envío; configuración de cobros
-- y pedidos del botón de arrepentimiento.
ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS order_number SERIAL;
ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS public_token TEXT;
ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS delivery_method TEXT;
ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS payment_method TEXT;
ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS subtotal_cents INT;
ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS discount_cents INT NOT NULL DEFAULT 0;
ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS shipping_cents INT;
ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS total_cents INT;
ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;
ALTER TABLE store_orders ADD COLUMN IF NOT EXISTS mp_payment_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS store_orders_public_token_idx ON store_orders (public_token);

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'store_orders_status_check' AND pg_get_constraintdef(oid) LIKE '%awaiting_payment%'
  ) THEN
    ALTER TABLE store_orders DROP CONSTRAINT IF EXISTS store_orders_status_check;
    ALTER TABLE store_orders ADD CONSTRAINT store_orders_status_check CHECK (status IN (
      'pending', 'contacted', 'confirmed', 'quoting', 'awaiting_payment',
      'paid', 'preparing', 'shipped', 'delivered', 'cancelled'
    ));
  END IF;
END $$;

ALTER TABLE store_order_items ADD COLUMN IF NOT EXISTS unit_price_cents INT;

ALTER TABLE manual_sales ADD COLUMN IF NOT EXISTS order_id UUID REFERENCES store_orders (id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS manual_sales_order_idx ON manual_sales (order_id);

CREATE TABLE IF NOT EXISTS store_settings (
  id INT PRIMARY KEY CHECK (id = 1),
  transfer_alias TEXT NOT NULL DEFAULT '',
  transfer_cbu TEXT NOT NULL DEFAULT '',
  transfer_holder TEXT NOT NULL DEFAULT '',
  transfer_discount_percent INT NOT NULL DEFAULT 5 CHECK (transfer_discount_percent BETWEEN 0 AND 50),
  mp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  mp_token_encrypted TEXT,
  mp_token_hint TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO store_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS store_withdrawals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL CHECK (char_length(customer_name) BETWEEN 1 AND 120),
  customer_email TEXT NOT NULL CHECK (char_length(customer_email) BETWEEN 3 AND 200),
  order_reference TEXT NOT NULL DEFAULT '' CHECK (char_length(order_reference) <= 60),
  message TEXT NOT NULL DEFAULT '' CHECK (char_length(message) <= 1000),
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
