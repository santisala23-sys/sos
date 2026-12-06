-- CM: resultado de las publicaciones que hace la web (la Mac deja de publicar).
-- Es estado propio de la web: la sincronización de la Mac no lo pisa.

CREATE TABLE IF NOT EXISTS cm_publish (
  piece_id TEXT PRIMARY KEY,
  instagram JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
