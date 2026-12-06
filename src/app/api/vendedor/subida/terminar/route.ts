import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { findSellerRequestStep, saveSellerUpload } from "@/lib/db/queries-sellers";
import { finalizeUpload, parseDriveId } from "@/lib/google/drive";
import { getSeller } from "@/lib/sellers/session";

/** Paso 2 de la subida: el archivo ya está en Drive; lo guardamos en el corte. */
export const POST = withApi({ rateLimit: "api" }, async (request) => {
  const seller = await getSeller();
  if (!seller) return NextResponse.json({ error: "Pedile a SOSme tu link de acceso" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as {
    sellerRequestId?: unknown;
    stepId?: unknown;
    fileId?: unknown;
  } | null;
  const fileId = typeof body?.fileId === "string" ? parseDriveId(body.fileId) : null;
  if (typeof body?.sellerRequestId !== "string" || typeof body.stepId !== "string" || !fileId) {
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

  const file = await finalizeUpload(fileId);
  if (!file) return NextResponse.json({ error: "No pudimos confirmar el archivo. Probá de nuevo." }, { status: 422 });

  await saveSellerUpload({
    sellerRequestId: body.sellerRequestId,
    stepId: body.stepId,
    driveFileId: fileId,
    mime: file.mime,
    sizeBytes: file.size,
  });
  // Si SOSme había pedido repetir y ya subió algo nuevo, vuelve a esperar revisión recién al terminar.
  return NextResponse.json({ ok: true });
});
