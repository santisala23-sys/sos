import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { parseManualSaleBody } from "@/lib/admin/parse-manual-sale-body";
import { createManualSale, getSalesSummary, listManualSales } from "@/lib/db/queries-sales";

export const GET = withApi({ requireAdmin: true, rateLimit: "admin" }, async () => {
  const [sales, summary] = await Promise.all([listManualSales(), getSalesSummary()]);
  return NextResponse.json({ sales, summary });
});

export const POST = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request, _context, meta) => {
  let body: { customer_name?: unknown; product_name?: unknown; price_pesos?: unknown; quantity?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = parseManualSaleBody(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const id = await createManualSale({
    customerName: parsed.data.customer_name,
    productName: parsed.data.product_name,
    unitPriceCents: parsed.unitPriceCents,
    quantity: parsed.data.quantity,
    createdBy: meta.userId,
  });
  return NextResponse.json({ id }, { status: 201 });
});
