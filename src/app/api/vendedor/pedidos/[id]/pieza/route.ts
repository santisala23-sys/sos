import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { findSharablePiece } from "@/lib/db/queries-sellers";
import { fetchPublicFile } from "@/lib/google/drive";
import { getSeller } from "@/lib/sellers/session";

const PASS_HEADERS = ["content-type", "content-length", "content-range", "accept-ranges"];

/** La pieza ya editada, para verla, descargarla y compartirla. Solo la ve su vendedor. */
export const GET = withApi({ rateLimit: "api", skipLogging: true }, async (request, context) => {
  const seller = await getSeller();
  if (!seller) return NextResponse.json({ error: "Pedile a SOSme tu link de acceso" }, { status: 401 });

  const { id } = (await context.params) ?? {};
  const piece = id ? await findSharablePiece(seller.id, id) : null;
  if (!piece) return NextResponse.json({ error: "Todavía no está lista" }, { status: 404 });

  const upstream = await fetchPublicFile(piece.driveId, request.headers.get("range"));
  const type = upstream.headers.get("content-type") ?? "";
  const expected = piece.kind === "video" ? "video/" : "image/";
  if (!upstream.ok || !upstream.body || !type.startsWith(expected)) {
    return NextResponse.json({ error: "No pudimos traer la pieza. Probá de nuevo en un rato." }, { status: 502 });
  }

  const headers = new Headers({ "Cache-Control": "private, no-store" });
  for (const name of PASS_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new NextResponse(upstream.body, { status: upstream.status, headers });
});
