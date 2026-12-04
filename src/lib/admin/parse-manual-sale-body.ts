import { pesosInputToCents } from "@/lib/store/store-pricing";

const MAX_UNIT_PRICE_CENTS = 100_000_000_000;

export type ManualSaleBody = {
  customer_name: string;
  product_name: string;
  price_pesos: string;
  quantity: number;
};

export function parseManualSaleBody(
  body: { customer_name?: unknown; product_name?: unknown; price_pesos?: unknown; quantity?: unknown } | null,
): { ok: true; data: ManualSaleBody; unitPriceCents: number } | { ok: false; error: string } {
  const customerName = typeof body?.customer_name === "string" ? body.customer_name.trim() : "";
  if (!customerName || customerName.length > 120) {
    return { ok: false, error: "Cargá el nombre (hasta 120 caracteres)" };
  }
  const productName = typeof body?.product_name === "string" ? body.product_name.trim() : "";
  if (!productName || productName.length > 160) {
    return { ok: false, error: "Cargá el producto (hasta 160 caracteres)" };
  }
  const pricePesos = typeof body?.price_pesos === "string" ? body.price_pesos : "";
  const unitPriceCents = pesosInputToCents(pricePesos);
  if (unitPriceCents == null || unitPriceCents > MAX_UNIT_PRICE_CENTS) {
    return { ok: false, error: "Precio inválido" };
  }
  const quantity = Number(body?.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10000) {
    return { ok: false, error: "La cantidad tiene que ser un número entero entre 1 y 10.000" };
  }
  return {
    ok: true,
    data: { customer_name: customerName, product_name: productName, price_pesos: pricePesos, quantity },
    unitPriceCents,
  };
}