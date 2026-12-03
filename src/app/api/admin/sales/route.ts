import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { createManualSale, getSalesSummary, listManualSales } from "@/lib/db/queries-sales";
import { pesosInputToCents } from "@/lib/store/store-pricing";

const MAX_UNIT_PRICE_CENTS = 100_000_000_000;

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

  const customerName = typeof body?.customer_name === "string" ? body.customer_name.trim() : "";
  if (!customerName || customerName.length > 120) {
    return NextResponse.json({ error: "Cargá el nombre (hasta 120 caracteres)" }, { status: 400 });
  }
  const productName = typeof body.product_name === "string" ? body.product_name.trim() : "";
  if (!productName || productName.length > 160) {
    return NextResponse.json({ error: "Cargá el producto (hasta 160 caracteres)" }, { status: 400 });
  }
  const unitPriceCents =
    typeof body.price_pesos === "string" ? pesosInputToCents(body.price_pesos) : null;
  if (unitPriceCents == null || unitPriceCents > MAX_UNIT_PRICE_CENTS) {
    return NextResponse.json({ error: "Precio inválido" }, { status: 400 });
  }
  const quantity = Number(body.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10000) {
    return NextResponse.json({ error: "La cantidad tiene que ser un número entero entre 1 y 10.000" }, { status: 400 });
  }

  const id = await createManualSale({
    customerName,
    productName,
    unitPriceCents,
    quantity,
    createdBy: meta.userId,
  });
  return NextResponse.json({ id }, { status: 201 });
});
