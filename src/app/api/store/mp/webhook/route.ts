import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { confirmMercadoPagoPayment } from "@/lib/payments/mercadopago";

/** Aviso de Mercado Pago. Solo se toma el id del pago; el estado se consulta a su API. */
export const POST = withApi({ rateLimit: "api" }, async (request) => {
  const query = new URL(request.url).searchParams;
  const body = (await request.json().catch(() => null)) as { type?: string; data?: { id?: unknown } } | null;
  const type = query.get("type") ?? query.get("topic") ?? body?.type;
  const id = String(query.get("data.id") ?? body?.data?.id ?? query.get("id") ?? "");

  if (type !== "payment") return NextResponse.json({ ok: true });
  try {
    await confirmMercadoPagoPayment(id);
  } catch (error) {
    console.error("[mercadopago webhook]", error);
    return NextResponse.json({ error: "Reintentar" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
});
