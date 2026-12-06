-- Pieza ya editada que el vendedor comparte en sus redes, con el texto de la publicación.
ALTER TABLE seller_requests
  ADD COLUMN IF NOT EXISTS final_drive_id TEXT CHECK (char_length(final_drive_id) <= 120),
  ADD COLUMN IF NOT EXISTS final_caption TEXT NOT NULL DEFAULT '' CHECK (char_length(final_caption) <= 2000);
