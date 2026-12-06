import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { argentinaToday } from "@/lib/cm/dates";
import { findShareItem } from "@/lib/db/queries-seller-plan";
import { fetchPublicFile } from "@/lib/google/drive";
import { getSeller } from "@/lib/sellers/session";

const PASS_HEADERS = ["content-type", "content-length", "content-range", "accept-ranges"];

/** Una placa del día, desde nuestro dominio (el navegador no puede leerla directo de Drive). */
export const GET = withApi({ rateLimit: "api", skipLogging: true }, async (request, context) => {
  const seller = await getSeller();
  if (!seller) return NextResponse.json({ error: "Pedile a SOSme tu link de acceso" }, { status: 401 });

  const { id, n } = (await context.params) ?? {};
  const item = id ? await findShareItem(seller.id, id) : null;
  const media = item && /^\d{1,2}$/.test(n ?? "") ? item.media[Number(n)] : undefined;
  if (!item || !media || item.day > argentinaToday()) {
    return NextResponse.json({ error: "Todavía no es el día" }, { status: 404 });
  }

  const upstream = await fetchPublicFile(media.id, request.headers.get("range"));
  const type = upstream.headers.get("content-type") ?? "";
  if (!upstream.ok || !upstream.body || !type.startsWith(media.kind === "video" ? "video/" : "image/")) {
    return NextResponse.json({ error: "No pudimos traer el archivo. Probá de nuevo en un rato." }, { status: 502 });
  }
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  for (const name of PASS_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new NextResponse(upstream.body, { status: upstream.status, headers });
});
