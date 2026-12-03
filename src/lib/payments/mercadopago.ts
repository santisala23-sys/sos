import {
  findStoreOrderById,
  getMercadoPagoToken,
  markStoreOrderPaidByMercadoPago,
  type StoreOrderRow,
} from "@/lib/db/queries-orders";
import { sendOrderPaidEmails } from "@/lib/email/order-emails";
import { formatOrderNumber } from "@/lib/store/checkout";
import { getAppUrl } from "@/lib/utils/app-url";

const API = process.env.MP_API_BASE_URL?.replace(/\/$/, "") || "https://api.mercadopago.com";

async function mpFetch(token: string, path: string, init?: RequestInit) {
  return fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
}

/** Crea el cobro en Checkout Pro y devuelve la dirección a la que hay que enviar al comprador. */
export async function createMercadoPagoCheckout(order: StoreOrderRow): Promise<string | null> {
  const token = await getMercadoPagoToken();
  if (!token || order.status !== "awaiting_payment" || !order.total_cents) return null;

  const appUrl = getAppUrl();
  const orderUrl = `${appUrl}/pedido/${order.public_token}`;
  try {
    const res = await mpFetch(token, "/checkout/preferences", {
      method: "POST",
      body: JSON.stringify({
        items: [
          {
            title: `Pedido SOSme ${formatOrderNumber(order.order_number)}`,
            quantity: 1,
            currency_id: "ARS",
            unit_price: order.total_cents / 100,
          },
        ],
        external_reference: order.id,
        back_urls: { success: orderUrl, pending: orderUrl, failure: orderUrl },
        // Mercado Pago solo acepta volver solo y avisar a direcciones https.
        ...(appUrl.startsWith("https://") || process.env.MP_API_BASE_URL
          ? { auto_return: "approved", notification_url: `${appUrl}/api/store/mp/webhook` }
          : {}),
      }),
    });
    if (!res.ok) {
      console.error("[mercadopago] preferencia", res.status, (await res.text()).slice(0, 300));
      return null;
    }
    const data = (await res.json()) as { init_point?: string };
    return data.init_point ?? null;
  } catch (error) {
    console.error("[mercadopago] preferencia", error);
    return null;
  }
}

/**
 * Consulta un pago directamente en Mercado Pago y, si está aprobado, marca el pedido.
 * No confía en el contenido del aviso. Lanza si Mercado Pago no responde, para que reintente.
 */
export async function confirmMercadoPagoPayment(paymentId: string): Promise<void> {
  if (!/^\d{1,30}$/.test(paymentId)) return;
  const token = await getMercadoPagoToken();
  if (!token) return;

  const res = await mpFetch(token, `/v1/payments/${paymentId}`);
  if (res.status === 404) return;
  if (!res.ok) throw new Error(`Mercado Pago respondió ${res.status}`);

  const payment = (await res.json()) as {
    status?: string;
    external_reference?: string;
    transaction_amount?: number;
    currency_id?: string;
  };
  if (payment.status !== "approved" || payment.currency_id !== "ARS") return;
  const order = await findStoreOrderById(payment.external_reference ?? "");
  if (!order) return;

  const paid = await markStoreOrderPaidByMercadoPago(
    order.id,
    paymentId,
    Math.round((payment.transaction_amount ?? 0) * 100),
  );
  if (paid) await sendOrderPaidEmails(paid);
}
