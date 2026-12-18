import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { isValidSyncToken } from "@/lib/db/queries-cm";
import {
  createContentRequest,
  findOpenSellerRequest,
  findRequestStepForAdmin,
  listSellers,
  saveSellerUpload,
  sendToReviewIfComplete,
} from "@/lib/db/queries-sellers";
import { finalizeUpload, parseDriveId, startResumableUpload } from "@/lib/google/drive";
import { VIDEO_SCRIPTS } from "@/lib/sellers/scripts";
import { uploadProblem } from "@/lib/sellers/upload";

type Body = {
  accion?: unknown;
  persona?: unknown;
  guion?: unknown;
  corte?: unknown;
  mime?: unknown;
  size?: unknown;
  sellerRequestId?: unknown;
  stepId?: unknown;
  fileId?: unknown;
};

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/**
 * La Mac carga en el panel una toma que ya existe (por ejemplo, un video mandado por otro lado):
 * «iniciar» crea el video para esa persona si hace falta y devuelve a dónde subir; «terminar» lo guarda.
 * «crear» solo deja el video armado en «Por grabar», sin subir nada, si todavía no estaba.
 */
export const POST = withApi({ rateLimit: "admin", rateLimitSuffix: "cm-vendedores" }, async (request) => {
  if (!(await isValidSyncToken(request.headers.get("authorization")))) {
    return fail("Clave de sincronización inválida", 401);
  }
  const body = ((await request.json().catch(() => null)) ?? {}) as Body;

  if (body.accion === "terminar") {
    const fileId = typeof body.fileId === "string" ? parseDriveId(body.fileId) : null;
    if (typeof body.sellerRequestId !== "string" || typeof body.stepId !== "string" || !fileId) {
      return fail("Faltan datos del archivo", 400);
    }
    const step = await findRequestStepForAdmin({ sellerRequestId: body.sellerRequestId, stepId: body.stepId });
    if (!step || step.status === "published") return fail("No encontramos ese video", 404);
    const file = await finalizeUpload(fileId);
    if (!file) return fail("No pudimos confirmar el archivo", 422);
    await saveSellerUpload({
      sellerRequestId: body.sellerRequestId,
      stepId: body.stepId,
      driveFileId: fileId,
      mime: file.mime,
      sizeBytes: file.size,
    });
    await sendToReviewIfComplete(body.sellerRequestId);
    return NextResponse.json({ ok: true });
  }

  const script = VIDEO_SCRIPTS.find((s) => s.key === body.guion);
  const corte = Number(body.corte);
  const crear = body.accion === "crear";
  const mime = typeof body.mime === "string" ? body.mime.toLowerCase().slice(0, 80) : "";
  const size = Number(body.size);
  if (!script || (!crear && (!script.steps[corte - 1] || !Number.isFinite(size) || size <= 0))) {
    return fail("Faltan el guion, el corte o el tamaño", 400);
  }
  const people = (await listSellers()).filter((p) => p.active);
  const name = typeof body.persona === "string" ? body.persona.trim().toLowerCase() : "";
  const person = people.find((p) => p.name.trim().toLowerCase() === name);
  if (!person) return fail(`No encontramos a esa persona. Hay: ${people.map((p) => p.name).join(", ")}`, 404);
  if (!crear) {
    const problem = uploadProblem("video", mime, size, script.steps[corte - 1]!.title);
    if (problem) return fail(problem.error, problem.status);
  }

  let open = await findOpenSellerRequest(person.id, script.title, script.steps.length);
  if (!open) {
    await createContentRequest({
      title: script.title,
      intro: script.intro,
      kind: "video",
      suggestedDate: null,
      steps: script.steps.map((step) => ({ ...step, exampleDriveId: null })),
      sellerIds: [person.id],
    });
    open = await findOpenSellerRequest(person.id, script.title, script.steps.length);
  }
  if (!open) return fail("No se pudo crear el video", 500);
  if (crear) return NextResponse.json({ ok: true, sellerRequestId: open.id });

  const stepId = open.stepIds[corte - 1]!;
  const uploadUrl = await startResumableUpload({
    name: `${person.coupon_code}-${open.id.slice(0, 8)}-${stepId.slice(0, 8)}-${Date.now()}`,
    mime,
    size,
    origin: new URL(request.url).origin,
  });
  return NextResponse.json({ uploadUrl, sellerRequestId: open.id, stepId });
});
