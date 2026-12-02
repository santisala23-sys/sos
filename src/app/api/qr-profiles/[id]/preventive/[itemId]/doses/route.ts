import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { applyPreventiveDoseForTutor } from "@/lib/db/queries-pet-medical";
import { isUuid } from "@/lib/pet-medical";
import { parseDoseBody } from "@/lib/pet-visit-validate";

type RouteContext = { params: Promise<{ id: string; itemId: string }> };

/** Marca una vacuna, desparasitación o control como aplicado en una fecha. */
export async function POST(request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id: petId, itemId } = await params;
  if (!isUuid(petId) || !isUuid(itemId)) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const parsed = parseDoseBody(await request.json().catch(() => null));
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const item = await applyPreventiveDoseForTutor(petId, session.userId, itemId, parsed.data);
  if (!item) {
    return NextResponse.json({ error: "Registro no encontrado" }, { status: 404 });
  }

  return NextResponse.json({ item }, { status: 201 });
}
