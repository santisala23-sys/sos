import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { isValidSyncToken } from "@/lib/db/queries-cm";
import { getPlanOverview, importSellerPlan } from "@/lib/db/queries-seller-plan";
import { getSession } from "@/lib/auth/session";
import { isUserAdmin } from "@/lib/auth/admin";
import { parseSellerPlan } from "@/lib/sellers/plan";

async function isAllowed(request: Request): Promise<boolean> {
  // La Mac manda el plan con la misma clave que usa para sincronizar CM; el admin, con su sesión.
  if (request.headers.get("authorization")) return isValidSyncToken(request.headers.get("authorization"));
  const session = await getSession();
  return Boolean(session && (await isUserAdmin(session.userId)));
}

export const GET = withApi({ requireAdmin: true, rateLimit: "admin" }, async () => {
  return NextResponse.json(await getPlanOverview());
});

/** Carga el plan del mes (reemplaza lo anterior de las mismas claves). */
export const POST = withApi({ rateLimit: "admin", rateLimitSuffix: "seller-plan" }, async (request) => {
  if (!(await isAllowed(request))) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const parsed = parseSellerPlan(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  return NextResponse.json(await importSellerPlan(parsed.plan));
});
