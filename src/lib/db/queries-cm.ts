import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { getSql } from "@/lib/db/index";
import { ensureDeferredMigrations } from "@/lib/db/ensure-schema";
import {
  applyChanges,
  isLockedByInstagram,
  type CmChanges,
  type CmMedia,
  type CmPiece,
  type CmPieceData,
} from "@/lib/cm/types";
import type { SyncPayload } from "@/lib/cm/validate";

export class CmError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

async function db() {
  await ensureDeferredMigrations();
  return getSql();
}

type Row = { id: string; month: string; data: CmPieceData; media: CmMedia; pending: CmChanges | null; rev: number };

function toPiece(row: Row): CmPiece {
  return {
    ...applyChanges(row.data, row.pending),
    id: row.id,
    month: row.month,
    media: row.media,
    waiting: row.pending !== null,
  };
}

const SYNC_STALE_MS = 10 * 60_000;

export type CmMonth = { month: string; total: number; pending: number };

export async function getCmOverview(month: string | null) {
  const sql = await db();
  const rows = (await sql`SELECT id, month, data, media, pending, rev FROM cm_pieces`) as Row[];
  const [state] = (await sql`
    SELECT token_hash IS NOT NULL AS connected, guiones, last_sync_at FROM cm_state WHERE id = 1
  `) as { connected: boolean; guiones: Record<string, string>; last_sync_at: string | null }[];

  const pieces = rows.map(toPiece).sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id.localeCompare(b.id));
  const months: CmMonth[] = [...new Set(pieces.map((p) => p.month))].sort().reverse().map((m) => {
    const own = pieces.filter((p) => p.month === m);
    return { month: m, total: own.length, pending: own.filter((p) => p.estado === "pendiente").length };
  });
  const today = new Date().toISOString().slice(0, 7);
  const selected = months.find((m) => m.month === month)?.month
    ?? months.find((m) => m.month === today)?.month
    ?? months[0]?.month
    ?? null;

  return {
    months,
    month: selected,
    pieces: pieces.filter((p) => p.month === selected),
    highlights: pieces.filter((p) => p.destacada),
    guiones: selected ? (state?.guiones?.[selected] ?? "") : "",
    connected: Boolean(state?.connected),
    lastSyncAt: state?.last_sync_at ?? null,
    stale: Boolean(state?.connected) && (!state?.last_sync_at || Date.now() - new Date(state.last_sync_at).getTime() > SYNC_STALE_MS),
    waiting: pieces.filter((p) => p.waiting).length,
  };
}

export async function addWebChange(id: string, change: CmChanges): Promise<CmPiece> {
  const sql = await db();
  const [row] = (await sql`SELECT id, month, data, media, pending, rev FROM cm_pieces WHERE id = ${id}`) as Row[];
  if (!row) throw new CmError("Esa pieza no existe", 404);

  const current = applyChanges(row.data, row.pending);
  const editsPiece = change.estado !== undefined || change.fecha !== undefined || change.copy !== undefined;
  if (editsPiece && isLockedByInstagram(row.data)) {
    throw new CmError("Esa pieza ya está publicada en Instagram", 409);
  }

  const next: CmChanges = { ...change };
  // Igual que en SOSme Studio: si se edita el texto de una pieza aprobada, hay que volver a aprobarla.
  if (change.copy !== undefined && current.estado === "aprobada") {
    next.estado = "pendiente";
    next.comentario = "";
  }

  // La fusión se hace en la base para no perder un cambio hecho al mismo tiempo.
  const [updated] = (await sql`
    UPDATE cm_pieces
    SET pending = COALESCE(pending, '{}'::jsonb) || ${JSON.stringify(next)}::jsonb, rev = rev + 1
    WHERE id = ${id}
    RETURNING id, month, data, media, pending, rev
  `) as Row[];
  return toPiece(updated);
}

export async function listPendingChanges() {
  const sql = await db();
  return (await sql`
    SELECT id, month, rev, pending AS changes FROM cm_pieces WHERE pending IS NOT NULL ORDER BY id
  `) as { id: string; month: string; rev: number; changes: CmChanges }[];
}

export async function saveSync(payload: SyncPayload) {
  const sql = await db();
  const pieces = JSON.stringify(payload.pieces);

  // Primero se liberan los cambios que la Mac ya aplicó; si hubo uno nuevo, el rev no coincide y queda.
  await sql`
    UPDATE cm_pieces c SET pending = NULL
    FROM jsonb_to_recordset(${JSON.stringify(payload.applied)}::jsonb) AS a(id TEXT, rev INT)
    WHERE c.id = a.id AND c.rev = a.rev
  `;
  await sql`
    INSERT INTO cm_pieces (id, month, data, media, synced_at)
    SELECT p.id, p.month, p.data, p.media, NOW()
    FROM jsonb_to_recordset(${pieces}::jsonb) AS p(id TEXT, month TEXT, data JSONB, media JSONB)
    ON CONFLICT (id) DO UPDATE
    SET month = EXCLUDED.month, data = EXCLUDED.data, media = EXCLUDED.media, synced_at = NOW()
  `;
  await sql`
    DELETE FROM cm_pieces
    WHERE id NOT IN (SELECT p.id FROM jsonb_to_recordset(${pieces}::jsonb) AS p(id TEXT))
  `;
  await sql`
    UPDATE cm_state SET guiones = ${JSON.stringify(payload.guiones)}::jsonb, last_sync_at = NOW() WHERE id = 1
  `;
}

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Genera la clave con la que la Mac sincroniza. Solo se muestra una vez; reemplaza a la anterior. */
export async function createSyncToken(): Promise<string> {
  const sql = await db();
  const token = `cm_${randomBytes(32).toString("hex")}`;
  await sql`UPDATE cm_state SET token_hash = ${hashToken(token)} WHERE id = 1`;
  return token;
}

export async function revokeSyncToken(): Promise<void> {
  const sql = await db();
  await sql`UPDATE cm_state SET token_hash = NULL WHERE id = 1`;
}

export async function isValidSyncToken(authorization: string | null): Promise<boolean> {
  const token = authorization?.match(/^Bearer (cm_[a-f0-9]{64})$/)?.[1];
  if (!token) return false;
  const sql = await db();
  const [row] = (await sql`SELECT token_hash FROM cm_state WHERE id = 1`) as { token_hash: string | null }[];
  if (!row?.token_hash) return false;
  return timingSafeEqual(Buffer.from(hashToken(token)), Buffer.from(row.token_hash));
}
