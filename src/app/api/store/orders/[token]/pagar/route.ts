import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { findStoreOrderByToken } from "@/lib/db/queries-orders";
import { createMercadoPagoCheckout } from "@/lib/payments/mercadopago";

export const POST = withApi({ rateLimit: "api" }, async (_request, context) => {
  const params = await context.params;
  const order = await findStoreOrderByToken(params?.token ?? "");
  if (!order) return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
  const url = await createMercadoPagoCheckout(order);
  if (!url) {
    return NextResponse.json(
      { error: "No pudimos abrir Mercado Pago. Probá de nuevo o escribinos por WhatsApp." },
      { status: 409 },
    );
  }
  return NextResponse.json({ checkout_url: url });
});
