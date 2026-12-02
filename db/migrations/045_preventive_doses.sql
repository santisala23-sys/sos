-- Historial de cada dosis aplicada (vacunas, desparasitaciones y controles).
-- pet_preventive_items.last_applied_at queda como la fecha más reciente.

CREATE TABLE IF NOT EXISTS pet_preventive_doses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES pet_preventive_items (id) ON DELETE CASCADE,
  applied_at DATE NOT NULL,
  source TEXT NOT NULL DEFAULT 'tutor',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT pet_preventive_doses_source_check CHECK (source IN ('tutor', 'vet')),
  CONSTRAINT pet_preventive_doses_unique UNIQUE (item_id, applied_at)
);

-- Lo ya cargado pasa a ser la primera dosis del historial.
INSERT INTO pet_preventive_doses (item_id, applied_at)
SELECT i.id, i.last_applied_at
FROM pet_preventive_items i
WHERE i.last_applied_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM pet_preventive_doses d WHERE d.item_id = i.id)
ON CONFLICT DO NOTHING;
