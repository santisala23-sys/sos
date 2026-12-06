import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { argentinaToday } from "@/lib/cm/dates";
import { findShareItem, markShareDone } from "@/lib/db/queries-seller-plan";
import { getSeller } from "@/lib/sellers/session";

/** «Ya lo compartí»: solo cuando ya llegó su día. */
export const POST = withApi({ rateLimit: "api" }, async (_request, context) => {
  const seller = await getSeller();
  if (!seller) return NextResponse.json({ error: "Pedile a SOSme tu link de acceso" }, { status: 401 });
  const { id } = (await context.params) ?? {};
  const item = id ? await findShareItem(seller.id, id) : null;
  if (!item || item.day > argentinaToday()) {
    return NextResponse.json({ error: "Todavía no es el día" }, { status: 409 });
  }
  await markShareDone(seller.id, item.id);
  return NextResponse.json({ ok: true });
});
