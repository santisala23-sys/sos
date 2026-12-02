-- Invitación del contacto 2 como tutor: datos del invitado y control de reenvíos.

ALTER TABLE profile_share_invites
  ADD COLUMN IF NOT EXISTS invitee_name TEXT,
  ADD COLUMN IF NOT EXISTS invitee_email TEXT,
  ADD COLUMN IF NOT EXISTS invitee_phone TEXT,
  ADD COLUMN IF NOT EXISTS is_secondary_contact BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS last_sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS send_count INT NOT NULL DEFAULT 0;
