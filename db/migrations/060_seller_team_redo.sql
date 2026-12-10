-- Equipo (fundadores) y pedir repetir un corte puntual.
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS team BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE seller_uploads
  ADD COLUMN IF NOT EXISTS redo_note TEXT NOT NULL DEFAULT '' CHECK (char_length(redo_note) <= 300);
