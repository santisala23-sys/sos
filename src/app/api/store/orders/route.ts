import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { withApi } from "@/lib/api/with-api";
import { listActiveStoreProducts } from "@/lib/db/queries-store";
import { OrderError, createStoreOrder, getStoreSettings } from "@/lib/db/queries-orders";
import { sendOrderCreatedEmails } from "@/lib/email/order-emails";
import { createMercadoPagoCheckout } from "@/lib/payments/mercadopago";
import { MAX_ITEM_QUANTITY, getDeliveryMethod, isPaymentMethod } from "@/lib/store/checkout";

export const GET = withApi({ rateLimit: "api" }, async () => {
  const products = await listActiveStoreProducts();
  return NextResponse.json({ products });
});

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

export const POST = withApi({ rateLimit: "orders" }, async (request) => {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) ?? {};
  } catch {
    return badRequest("JSON inválido");
  }

  const customerName = text(body.customer_name);
  const customerEmail = text(body.customer_email);
  const customerPhone = text(body.customer_phone);
  const address = text(body.shipping_address);
  const notes = text(body.customer_notes);

  if (!customerName || !customerEmail || !customerPhone) return badRequest("Completá nombre, email y teléfono");
  if (customerName.length > 120) return badRequest("El nombre es demasiado largo");
  if (customerEmail.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) return badRequest("Email inválido");
  if (!/^[+\d\s()-]{6,30}$/.test(customerPhone)) return badRequest("Teléfono inválido");
  if (notes.length > 500) return badRequest("La aclaración puede tener hasta 500 caracteres");

  const delivery = getDeliveryMethod(text(body.delivery_method));
  if (!delivery) return badRequest("Elegí cómo querés recibir el pedido");
  if (!delivery.pickup && (address.length < 6 || address.length > 300)) {
    return badRequest("Completá la dirección de envío con calle, número y localidad");
  }

  const payment = body.payment_method;
  if (!isPaymentMethod(payment)) return badRequest("Elegí un medio de pago");
  const settings = await getStoreSettings();
  if (payment === "mercadopago" && !settings.mp_enabled) {
    return badRequest("Mercado Pago todavía no está disponible. Podés pagar por transferencia.");
  }

  const items = Array.isArray(body.items) ? (body.items as { product_id?: unknown; quantity?: unknown }[]) : [];
  if (items.length === 0) return badRequest("Seleccioná al menos un producto");
  if (items.length > 50) return badRequest("Demasiados productos en un mismo pedido");
  const validItems = items.every(
    (i) => typeof i?.product_id === "string" && Number.isInteger(i.quantity) && (i.quantity as number) >= 1 && (i.quantity as number) <= MAX_ITEM_QUANTITY,
  );
  if (!validItems) return badRequest(`Las cantidades tienen que ser entre 1 y ${MAX_ITEM_QUANTITY}`);

  const session = await getSession();

  try {
    const order = await createStoreOrder({
      userId: session?.userId ?? null,
      customerName,
      customerEmail,
      customerPhone,
      address: delivery.pickup ? null : address,
      notes: notes || null,
      delivery: delivery.id,
      payment,
      transferDiscountPercent: settings.transfer_discount_percent,
      items: items.map((i) => ({ productId: i.product_id as string, quantity: i.quantity as number })),
    });

    await sendOrderCreatedEmails(order, settings);
    const checkoutUrl = payment === "mercadopago" ? await createMercadoPagoCheckout(order) : null;

    return NextResponse.json(
      {
        order: {
          number: order.order_number,
          token: order.public_token,
          status: order.status,
          subtotal_cents: order.subtotal_cents,
          discount_cents: order.discount_cents,
          shipping_cents: order.shipping_cents,
          total_cents: order.total_cents,
          id: order.id,
        },
        checkout_url: checkoutUrl,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof OrderError) return badRequest(error.message);
    console.error("[store orders POST]", error);
    return NextResponse.json({ error: "No pudimos registrar el pedido. Probá de nuevo." }, { status: 500 });
  }
});
