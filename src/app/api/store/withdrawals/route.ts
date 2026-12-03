import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { createWithdrawal } from "@/lib/db/queries-orders";
import { sendWithdrawalEmails } from "@/lib/email/order-emails";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Botón de arrepentimiento: no exige cuenta ni otro trámite y entrega un código. */
export const POST = withApi({ rateLimit: "orders", rateLimitSuffix: "arrepentimiento" }, async (request) => {
  const body = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const name = text(body.name);
  const email = text(body.email);
  const orderReference = text(body.order_reference);
  const message = text(body.message);

  if (!name || name.length > 120) return NextResponse.json({ error: "Completá tu nombre" }, { status: 400 });
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Email inválido" }, { status: 400 });
  }
  if (orderReference.length > 60 || message.length > 1000) {
    return NextResponse.json({ error: "El texto es demasiado largo" }, { status: 400 });
  }

  const code = await createWithdrawal({ name, email, orderReference, message });
  await sendWithdrawalEmails({ code, name, email, orderReference, message });
  return NextResponse.json({ code }, { status: 201 });
});
