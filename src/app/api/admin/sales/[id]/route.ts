import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { deleteManualSale } from "@/lib/db/queries-sales";
import { isUuid } from "@/lib/utils/uuid";

export const DELETE = withApi({ requireAdmin: true, rateLimit: "admin" }, async (_request, context) => {
  const id = (await context.params)?.id;
  if (!id || !isUuid(id)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }
  if (!(await deleteManualSale(id))) {
    return NextResponse.json({ error: "Venta no encontrada" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
});
