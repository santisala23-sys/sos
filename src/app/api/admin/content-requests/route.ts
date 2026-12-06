import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { createContentRequest, listContentRequestsForAdmin } from "@/lib/db/queries-sellers";
import { parseDriveId } from "@/lib/google/drive";
import { isUuid } from "@/lib/pet-medical";

export const GET = withApi({ requireAdmin: true, rateLimit: "admin" }, async () => {
  return NextResponse.json({ requests: await listContentRequestsForAdmin() });
});

type StepInput = { title?: unknown; instruction?: unknown; example?: unknown };

export const POST = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request) => {
  const body = (await request.json().catch(() => null)) as {
    title?: unknown;
    intro?: unknown;
    kind?: unknown;
    suggestedDate?: unknown;
    steps?: unknown;
    sellerIds?: unknown;
  } | null;

  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const intro = typeof body?.intro === "string" ? body.intro.trim() : "";
  const kind = body?.kind === "foto" ? "foto" : "video";
  const suggestedDate =
    typeof body?.suggestedDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.suggestedDate)
      ? body.suggestedDate
      : null;
  if (!title || title.length > 120) {
    return NextResponse.json({ error: "Escribí el título del pedido" }, { status: 400 });
  }
  if (intro.length > 500) return NextResponse.json({ error: "La explicación es muy larga" }, { status: 400 });

  const rawSteps = Array.isArray(body?.steps) ? (body.steps as StepInput[]) : [];
  if (rawSteps.length < 1 || rawSteps.length > 20) {
    return NextResponse.json({ error: "Agregá entre 1 y 20 cortes" }, { status: 400 });
  }
  const steps: { title: string; instruction: string; exampleDriveId: string | null }[] = [];
  for (const [index, raw] of rawSteps.entries()) {
    const stepTitle = typeof raw.title === "string" ? raw.title.trim() : "";
    const instruction = typeof raw.instruction === "string" ? raw.instruction.trim() : "";
    const exampleText = typeof raw.example === "string" ? raw.example.trim() : "";
    const exampleDriveId = exampleText ? parseDriveId(exampleText) : null;
    if (!stepTitle || stepTitle.length > 120 || instruction.length > 400) {
      return NextResponse.json({ error: `Revisá el corte ${index + 1}: título y texto` }, { status: 400 });
    }
    if (exampleText && !exampleDriveId) {
      return NextResponse.json({ error: `El link del ejemplo del corte ${index + 1} no es de Drive` }, { status: 400 });
    }
    steps.push({ title: stepTitle, instruction, exampleDriveId });
  }

  const sellerIds = Array.isArray(body?.sellerIds)
    ? [...new Set(body.sellerIds.filter((id): id is string => typeof id === "string" && isUuid(id)))]
    : [];
  if (sellerIds.length === 0) {
    return NextResponse.json({ error: "Elegí al menos un vendedor" }, { status: 400 });
  }

  const id = await createContentRequest({ title, intro, kind, suggestedDate, steps, sellerIds });
  return NextResponse.json({ id }, { status: 201 });
});
