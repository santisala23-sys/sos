import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { isValidSyncToken, listPendingChanges, listWebPublished, saveSync } from "@/lib/db/queries-cm";
import { parseSyncPayload } from "@/lib/cm/validate";

const unauthorized = () => NextResponse.json({ error: "Clave de sincronización inválida" }, { status: 401 });

/** La Mac pide lo que se decidió en la web. */
export const GET = withApi({ rateLimit: "admin", rateLimitSuffix: "cm-sync" }, async (request) => {
  if (!(await isValidSyncToken(request.headers.get("authorization")))) return unauthorized();
  return NextResponse.json({ changes: await listPendingChanges(), published: await listWebPublished() });
});

/** La Mac manda el estado actual de todas las piezas. */
export const POST = withApi({ rateLimit: "admin", rateLimitSuffix: "cm-sync" }, async (request) => {
  if (!(await isValidSyncToken(request.headers.get("authorization")))) return unauthorized();
  const payload = parseSyncPayload(await request.json().catch(() => null));
  if (!payload.ok) return NextResponse.json({ error: payload.error }, { status: 400 });
  await saveSync(payload.data);
  return NextResponse.json({ ok: true, pieces: payload.data.pieces.length });
});
