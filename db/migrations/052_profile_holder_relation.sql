-- Para quién es un perfil de persona: el dueño de la cuenta u otra persona que cuida.
-- Los perfiles anteriores quedan en NULL.
ALTER TABLE qr_profiles
  ADD COLUMN IF NOT EXISTS holder_relation TEXT
  CHECK (holder_relation IN ('self', 'other'));
