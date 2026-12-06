import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { updateSeller } from "@/lib/db/queries-sellers";
import { newAccessToken } from "@/lib/sellers/session";

/** Pausar o reactivar, cambiar el nombre o generar un link nuevo (el anterior deja de servir). */
export const PATCH = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request, context) => {
  const { id } = (await context.params) ?? {};
  const body = (await request.json().catch(() => null)) as {
    name?: unknown;
    active?: unknown;
    newLink?: unknown;
  } | null;
  const name = typeof body?.name === "string" ? body.name.trim() : undefined;
  if (name !== undefined && (!name || name.length > 60)) {
    return NextResponse.json({ error: "El nombre va de 1 a 60 letras" }, { status: 400 });
  }
  const fresh = body?.newLink === true ? newAccessToken() : null;

  const seller = await updateSeller(id ?? "", {
    name,
    active: typeof body?.active === "boolean" ? body.active : undefined,
    tokenHash: fresh?.hash,
  });
  if (!seller) return NextResponse.json({ error: "No encontramos al vendedor" }, { status: 404 });

  const base = (process.env.NEXT_PUBLIC_APP_URL ?? "https://sosme.com.ar").replace(/\/$/, "");
  const { access_token_hash: _hash, ...safe } = seller;
  return NextResponse.json({ seller: safe, link: fresh ? `${base}/v/${fresh.token}` : null });
});
