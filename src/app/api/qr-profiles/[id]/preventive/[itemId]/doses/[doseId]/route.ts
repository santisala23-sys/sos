import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { deletePreventiveDoseForTutor } from "@/lib/db/queries-pet-medical";
import { isUuid } from "@/lib/pet-medical";

type RouteContext = {
  params: Promise<{ id: string; itemId: string; doseId: string }>;
};

/** Quita del historial una aplicación cargada por error. */
export async function DELETE(_request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id: petId, itemId, doseId } = await params;
  if (!isUuid(petId) || !isUuid(itemId) || !isUuid(doseId)) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const item = await deletePreventiveDoseForTutor(petId, session.userId, itemId, doseId);
  if (!item) {
    return NextResponse.json({ error: "Registro no encontrado" }, { status: 404 });
  }

  return NextResponse.json({ item });
}
