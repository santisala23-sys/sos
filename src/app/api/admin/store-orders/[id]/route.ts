import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import {
  OrderError,
  findStoreOrderById,
  getStoreSettings,
  quoteStoreOrderShipping,
  updateStoreOrderStatus,
} from "@/lib/db/queries-orders";
import { sendOrderPaidEmails, sendOrderQuotedEmail, sendOrderShippedEmail } from "@/lib/email/order-emails";
import { isStoreOrderStatus } from "@/lib/store/product-types";
import { pesosInputToCents } from "@/lib/store/store-pricing";

const MAX_SHIPPING_CENTS = 100_000_000;

export const PATCH = withApi(
  { requireAdmin: true, rateLimit: "admin" },
  async (request, context) => {
    const id = (await context.params)?.id ?? "";
    const body = (await request.json().catch(() => null)) as { status?: unknown; shipping_pesos?: unknown } | null;
    if (!body) return NextResponse.json({ error: "JSON inválido" }, { status: 400 });

    const previous = await findStoreOrderById(id);
    if (!previous) return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });

    try {
      if (body.shipping_pesos !== undefined) {
        const cents = typeof body.shipping_pesos === "string" ? pesosInputToCents(body.shipping_pesos) : null;
        if (cents == null || cents > MAX_SHIPPING_CENTS) {
          return NextResponse.json({ error: "Costo de envío inválido" }, { status: 400 });
        }
        const order = (await quoteStoreOrderShipping(id, cents))!;
        await sendOrderQuotedEmail(order, await getStoreSettings());
        return NextResponse.json({ order });
      }

      if (typeof body.status !== "string" || !isStoreOrderStatus(body.status)) {
        return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
      }
      const order = (await updateStoreOrderStatus(id, body.status))!;
      if (previous.status !== order.status) {
        if (order.status === "paid" && !previous.paid_at) await sendOrderPaidEmails(order);
        if (order.status === "shipped") await sendOrderShippedEmail(order);
      }
      return NextResponse.json({ order });
    } catch (error) {
      if (error instanceof OrderError) return NextResponse.json({ error: error.message }, { status: 409 });
      throw error;
    }
  },
);
