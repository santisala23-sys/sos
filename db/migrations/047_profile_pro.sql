-- Plan Pro por perfil: 12 meses desde la última activación de producto, o la renovación cargada.
ALTER TABLE qr_profiles ADD COLUMN IF NOT EXISTS pro_extended_until TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS qr_activations_profile_idx ON qr_activations (profile_id);

CREATE OR REPLACE FUNCTION profile_pro_until(p_profile UUID) RETURNS TIMESTAMPTZ
LANGUAGE sql STABLE AS $$
  SELECT GREATEST(
    qp.pro_extended_until,
    (SELECT MAX(qa.claimed_at) + INTERVAL '12 months'
       FROM qr_activations qa
      WHERE qa.profile_id = qp.id AND qa.status = 'claimed')
  )
  FROM qr_profiles qp WHERE qp.id = p_profile
$$;

-- Un perfil sin ninguna activación registrada no tiene vencimiento.
CREATE OR REPLACE FUNCTION profile_pro_active(p_profile UUID) RETURNS BOOLEAN
LANGUAGE sql STABLE AS $$
  SELECT COALESCE(profile_pro_until(p_profile) > NOW(), TRUE)
$$;

-- Co-tutores con acceso vigente. Sin Pro solo cuentan los dos primeros; el resto
-- queda en pausa (no se borra) y vuelve al renovar.
CREATE OR REPLACE VIEW effective_profile_shares AS
SELECT ps.*
FROM profile_shares ps
WHERE ps.revoked_at IS NULL
  AND (ps.expires_at IS NULL OR ps.expires_at > NOW())
  AND (
    profile_pro_active(ps.profile_id)
    OR (
      SELECT COUNT(*) FROM profile_shares older
      WHERE older.profile_id = ps.profile_id
        AND older.revoked_at IS NULL
        AND (older.expires_at IS NULL OR older.expires_at > NOW())
        AND (older.created_at, older.id) < (ps.created_at, ps.id)
    ) < 2
  );
