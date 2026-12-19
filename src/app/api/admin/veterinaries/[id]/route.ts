import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { parseVeterinaryBody } from "@/lib/admin/parse-veterinary-body";
import { deleteVeterinary, getVeterinaryDetail, updateVeterinary } from "@/lib/db/queries-veterinaries";
import { isUuid } from "@/lib/utils/uuid";

function invalidId() {
  return NextResponse.json({ error: "ID inválido" }, { status: 400 });
}

export const GET = withApi({ requireAdmin: true, rateLimit: "admin" }, async (_request, context) => {
  const id = (await context.params)?.id;
  if (!id || !isUuid(id)) return invalidId();

  const detail = await getVeterinaryDetail(id);
  if (!detail) return NextResponse.json({ error: "Veterinaria no encontrada" }, { status: 404 });
  return NextResponse.json(detail);
});

export const PATCH = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request, context) => {
  const id = (await context.params)?.id;
  if (!id || !isUuid(id)) return invalidId();

  const body = await request.json().catch(() => null);
  const parsed = parseVeterinaryBody(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  if (!(await updateVeterinary(id, parsed.data))) {
    return NextResponse.json({ error: "Veterinaria no encontrada" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
});

export const DELETE = withApi({ requireAdmin: true, rateLimit: "admin" }, async (_request, context) => {
  const id = (await context.params)?.id;
  if (!id || !isUuid(id)) return invalidId();

  if (!(await deleteVeterinary(id))) {
    return NextResponse.json({ error: "Veterinaria no encontrada" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
});