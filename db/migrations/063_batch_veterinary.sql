-- Un lote de QRs puede quedar en una veterinaria (se le dejó el lote).
ALTER TABLE qr_product_batches
  ADD COLUMN IF NOT EXISTS veterinary_id UUID REFERENCES veterinarians (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS qr_product_batches_veterinary_id_idx ON qr_product_batches (veterinary_id)
  WHERE veterinary_id IS NOT NULL;
