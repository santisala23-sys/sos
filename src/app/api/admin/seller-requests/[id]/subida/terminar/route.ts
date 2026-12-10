import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import {
  findRequestStepForAdmin,
  saveSellerUpload,
  sendToReviewIfComplete,
} from "@/lib/db/queries-sellers";
import { finalizeUpload, parseDriveId } from "@/lib/google/drive";

export const POST = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request, context) => {
  const { id } = (await context.params) ?? {};
  const body = (await request.json().catch(() => null)) as { stepId?: unknown; fileId?: unknown } | null;
  const fileId = typeof body?.fileId === "string" ? parseDriveId(body.fileId) : null;
  if (typeof body?.stepId !== "string" || !fileId) {
    return NextResponse.json({ error: "Faltan datos del archivo" }, { status: 400 });
  }
  const step = await findRequestStepForAdmin({ sellerRequestId: id ?? "", stepId: body.stepId });
  if (!step) return NextResponse.json({ error: "No encontramos ese video" }, { status: 404 });
  if (step.status === "published") {
    return NextResponse.json({ error: "Este video ya está publicado" }, { status: 409 });
  }
  const file = await finalizeUpload(fileId);
  if (!file) return NextResponse.json({ error: "No pudimos confirmar el archivo. Probá de nuevo." }, { status: 422 });

  await saveSellerUpload({
    sellerRequestId: id!,
    stepId: body.stepId,
    driveFileId: fileId,
    mime: file.mime,
    sizeBytes: file.size,
  });
  await sendToReviewIfComplete(id!);
  return NextResponse.json({ ok: true });
});
