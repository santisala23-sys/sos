import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { countSellerUploads, setSellerRequestStatus } from "@/lib/db/queries-sellers";
import { getSeller } from "@/lib/sellers/session";

/** Terminó de subir: el pedido pasa a «subido» y SOSme lo revisa. */
export const POST = withApi({ rateLimit: "api" }, async (_request, context) => {
  const seller = await getSeller();
  if (!seller) return NextResponse.json({ error: "Pedile a SOSme tu link de acceso" }, { status: 401 });

  const { id } = (await context.params) ?? {};
  if (!id) return NextResponse.json({ error: "No encontramos ese pedido" }, { status: 404 });
  const uploads = await countSellerUploads(seller.id, id);
  if (uploads === null) return NextResponse.json({ error: "No encontramos ese pedido" }, { status: 404 });
  if (uploads === 0) return NextResponse.json({ error: "Subí al menos un archivo" }, { status: 400 });
  const done = await setSellerRequestStatus({
    id,
    status: "uploaded",
    sellerId: seller.id,
    onlyFrom: ["todo", "redo", "uploaded"],
  });
  if (!done) return NextResponse.json({ error: "No encontramos ese pedido" }, { status: 404 });
  return NextResponse.json({ ok: true });
});
