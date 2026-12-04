import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { parseManualSaleBody } from "@/lib/admin/parse-manual-sale-body";
import { deleteManualSale, updateManualSale } from "@/lib/db/queries-sales";
import { isUuid } from "@/lib/utils/uuid";

function invalidId() {
  return NextResponse.json({ error: "ID inválido" }, { status: 400 });
}

export const PATCH = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request, context) => {
  const id = (await context.params)?.id;
  if (!id || !isUuid(id)) return invalidId();

  let body: { customer_name?: unknown; product_name?: unknown; price_pesos?: unknown; quantity?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = parseManualSaleBody(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const sale = await updateManualSale(id, {
    customerName: parsed.data.customer_name,
    productName: parsed.data.product_name,
    unitPriceCents: parsed.unitPriceCents,
    quantity: parsed.data.quantity,
  });
  if (!sale) return NextResponse.json({ error: "Venta no encontrada" }, { status: 404 });
  return NextResponse.json({ sale });
});

export const DELETE = withApi({ requireAdmin: true, rateLimit: "admin" }, async (_request, context) => {
  const id = (await context.params)?.id;
  if (!id || !isUuid(id)) return invalidId();
  if (!(await deleteManualSale(id))) {
    return NextResponse.json({ error: "Venta no encontrada" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
});