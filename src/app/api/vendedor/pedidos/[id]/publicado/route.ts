import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { setSellerRequestStatus } from "@/lib/db/queries-sellers";
import { getSeller } from "@/lib/sellers/session";

/** «Ya la publiqué»: solo se puede cuando SOSme dejó la pieza lista. */
export const POST = withApi({ rateLimit: "api" }, async (_request, context) => {
  const seller = await getSeller();
  if (!seller) return NextResponse.json({ error: "Pedile a SOSme tu link de acceso" }, { status: 401 });

  const { id } = (await context.params) ?? {};
  const done = id
    ? await setSellerRequestStatus({ id, status: "published", sellerId: seller.id, onlyFrom: ["ready"] })
    : false;
  if (!done) return NextResponse.json({ error: "Todavía no está lista para publicar" }, { status: 409 });
  return NextResponse.json({ ok: true });
});
