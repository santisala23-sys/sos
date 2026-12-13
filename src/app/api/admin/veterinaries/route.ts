import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { parseVeterinaryBody } from "@/lib/admin/parse-veterinary-body";
import { createVeterinary, listVeterinariesAdmin } from "@/lib/db/queries-veterinaries";

export const GET = withApi({ requireAdmin: true, rateLimit: "admin" }, async () => {
  const veterinaries = await listVeterinariesAdmin();
  return NextResponse.json({ veterinaries });
});

export const POST = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request) => {
  const body = await request.json().catch(() => null);
  const parsed = parseVeterinaryBody(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const id = await createVeterinary(parsed.data);
  return NextResponse.json({ id }, { status: 201 });
});