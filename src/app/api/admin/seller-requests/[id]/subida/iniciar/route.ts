import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { findRequestStepForAdmin } from "@/lib/db/queries-sellers";
import { isDriveConfigured, startResumableUpload } from "@/lib/google/drive";
import { uploadProblem } from "@/lib/sellers/upload";

/** El equipo graba o sube desde el panel de admin, sin link de vendedor. */
export const POST = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request, context) => {
  const { id } = (await context.params) ?? {};
  const body = (await request.json().catch(() => null)) as {
    stepId?: unknown;
    mime?: unknown;
    size?: unknown;
  } | null;
  const mime = typeof body?.mime === "string" ? body.mime.toLowerCase().slice(0, 80) : "";
  const size = Number(body?.size);
  if (typeof body?.stepId !== "string" || !Number.isFinite(size) || size <= 0) {
    return NextResponse.json({ error: "Faltan datos del archivo" }, { status: 400 });
  }
  const step = await findRequestStepForAdmin({ sellerRequestId: id ?? "", stepId: body.stepId });
  if (!step) return NextResponse.json({ error: "No encontramos ese video" }, { status: 404 });
  if (step.status === "published") {
    return NextResponse.json({ error: "Este video ya está publicado" }, { status: 409 });
  }
  const problem = uploadProblem(step.kind, mime, size, step.title);
  if (problem) return NextResponse.json({ error: problem.error }, { status: problem.status });
  if (!isDriveConfigured()) {
    return NextResponse.json({ error: "Falta configurar Drive" }, { status: 503 });
  }

  const origin = request.headers.get("origin") ?? new URL(request.url).origin;
  const uploadUrl = await startResumableUpload({
    name: `${step.coupon}-${id!.slice(0, 8)}-${body.stepId.slice(0, 8)}-${Date.now()}`,
    mime,
    size,
    origin,
  });
  return NextResponse.json({ uploadUrl });
});
