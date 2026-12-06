import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { findSellerRequestStep } from "@/lib/db/queries-sellers";
import { isDriveConfigured, startResumableUpload } from "@/lib/google/drive";
import { getSeller } from "@/lib/sellers/session";

const MAX_VIDEO_BYTES = 800 * 1024 * 1024;
const MAX_PHOTO_BYTES = 40 * 1024 * 1024;

/** Paso 1 de la subida: abre la sesión en Drive y devuelve a dónde mandar el archivo. */
export const POST = withApi({ rateLimit: "api" }, async (request) => {
  const seller = await getSeller();
  if (!seller) return NextResponse.json({ error: "Pedile a SOSme tu link de acceso" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as {
    sellerRequestId?: unknown;
    stepId?: unknown;
    mime?: unknown;
    size?: unknown;
  } | null;
  const mime = typeof body?.mime === "string" ? body.mime.toLowerCase().slice(0, 80) : "";
  const size = Number(body?.size);
  if (
    typeof body?.sellerRequestId !== "string" ||
    typeof body.stepId !== "string" ||
    !Number.isFinite(size) ||
    size <= 0
  ) {
    return NextResponse.json({ error: "Faltan datos del archivo" }, { status: 400 });
  }

  const step = await findSellerRequestStep({
    sellerId: seller.id,
    sellerRequestId: body.sellerRequestId,
    stepId: body.stepId,
  });
  if (!step) return NextResponse.json({ error: "No encontramos ese pedido" }, { status: 404 });
  if (step.status === "published") {
    return NextResponse.json({ error: "Este pedido ya está publicado" }, { status: 409 });
  }

  const expected = step.kind === "video" ? "video/" : "image/";
  if (!mime.startsWith(expected)) {
    return NextResponse.json(
      { error: step.kind === "video" ? "Tiene que ser un video" : "Tiene que ser una foto" },
      { status: 400 },
    );
  }
  if (size > (step.kind === "video" ? MAX_VIDEO_BYTES : MAX_PHOTO_BYTES)) {
    return NextResponse.json({ error: "El archivo es muy pesado. Probá con uno más corto." }, { status: 413 });
  }
  if (!isDriveConfigured()) {
    return NextResponse.json({ error: "La subida todavía no está lista. Avisale a SOSme." }, { status: 503 });
  }

  const origin = request.headers.get("origin") ?? new URL(request.url).origin;
  const uploadUrl = await startResumableUpload({
    name: `${seller.coupon_code}-${body.sellerRequestId.slice(0, 8)}-${body.stepId.slice(0, 8)}-${Date.now()}`,
    mime,
    size,
    origin,
  });
  return NextResponse.json({ uploadUrl });
});
