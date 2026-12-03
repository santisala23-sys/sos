import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { setWithdrawalResolved } from "@/lib/db/queries-orders";

export const PATCH = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request, context) => {
  const id = (await context.params)?.id ?? "";
  const body = (await request.json().catch(() => null)) as { resolved?: unknown } | null;
  if (!/^[0-9a-f-]{36}$/i.test(id) || typeof body?.resolved !== "boolean") {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }
  if (!(await setWithdrawalResolved(id, body.resolved))) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
});
