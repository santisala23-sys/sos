-- Sesiones revocables: cada cuenta tiene una versión; el token guarda la que había al entrar.
-- Cambiar la contraseña la sube y las sesiones anteriores dejan de valer.
ALTER TABLE users ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 0;
