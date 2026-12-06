import { getSql } from "@/lib/db/index";
import { ensureDeferredMigrations } from "@/lib/db/ensure-schema";

/**
 * Sesiones revocables: el token guarda la versión de la cuenta al entrar. Cambiar la contraseña o dar de baja
 * la cuenta sube la versión y las cookies anteriores dejan de valer (con una demora de hasta 10 segundos por el caché).
 */
const TTL_MS = process.env.SESSION_VERSION_TTL_MS !== undefined ? Number(process.env.SESSION_VERSION_TTL_MS) : 10_000;
const cache = new Map<string, { version: number; active: boolean; at: number }>();

async function read(userId: string): Promise<{ version: number; active: boolean } | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = (await sql`
    SELECT session_version, (deleted_at IS NULL AND deletion_requested_at IS NULL) AS active
    FROM users WHERE id = ${userId}
  `) as { session_version: number; active: boolean }[];
  return rows[0] ? { version: rows[0].session_version, active: rows[0].active } : null;
}

/** Versión actual de la cuenta, para guardarla en un token nuevo. */
export async function getSessionVersion(userId: string): Promise<number> {
  return (await read(userId))?.version ?? 0;
}

/** ¿Sigue valiendo este token? Si la base falla, no se corta a nadie (la consulta de la página fallaría igual). */
export async function isSessionCurrent(userId: string, tokenVersion: number): Promise<boolean> {
  const hit = cache.get(userId);
  const now = Date.now();
  let state = hit && now - hit.at < TTL_MS ? hit : null;
  if (!state) {
    try {
      const fresh = await read(userId);
      if (!fresh) return false;
      state = { ...fresh, at: now };
      cache.set(userId, state);
      if (cache.size > 5000) cache.clear();
    } catch (error) {
      console.error("[session-version]", error);
      return true;
    }
  }
  return state.active && state.version === tokenVersion;
}

export function forgetSessionVersion(userId: string) {
  cache.delete(userId);
}
