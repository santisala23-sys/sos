import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { CopyValue, PayWithMercadoPago } from "@/components/store/OrderActions";
import { StoreShell, tarjetaTienda } from "@/components/store/StoreShell";
import { botonContorno, botonPrimario } from "@/components/landing/ui";
import { findStoreOrderByToken, getStoreSettings } from "@/lib/db/queries-orders";
import { confirmMercadoPagoPayment } from "@/lib/payments/mercadopago";
import { PAYMENT_METHOD_LABELS, formatOrderNumber, getDeliveryMethod } from "@/lib/store/checkout";
import { PAID_ORDER_STATUSES, type StoreOrderStatus } from "@/lib/store/product-types";
import { formatCentsAsPesos } from "@/lib/store/store-pricing";
import { cn } from "@/lib/utils/cn";
import {
  buildOrderQuestionWhatsAppMessage,
  buildOrderReceiptWhatsAppMessage,
  buildWhatsAppUrl,
} from "@/lib/utils/contact";

export const metadata: Metadata = { title: "Tu pedido", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

const STATUS_COPY: Partial<Record<StoreOrderStatus, { title: string; detail: string }>> = {
  quoting: { title: "Estamos cotizando tu envío", detail: "Te avisamos por mail o WhatsApp el total para que puedas pagar. Todavía no pagues." },
  awaiting_payment: { title: "Falta el pago", detail: "Apenas lo confirmemos, preparamos tu pedido." },
  paid: { title: "¡Pago confirmado!", detail: "Vamos a preparar tu pedido." },
  preparing: { title: "Estamos preparando tu pedido", detail: "Te avisamos cuando esté listo." },
  shipped: { title: "Tu pedido está en camino", detail: "Ya lo despachamos." },
  delivered: { title: "Pedido entregado", detail: "Cuando tengas tu QR, activalo desde «Activar mi QR»." },
  cancelled: { title: "Pedido cancelado", detail: "Si fue un error, escribinos." },
};

export default async function PedidoPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { token } = await params;
  let order = await findStoreOrderByToken(token);
  if (!order) notFound();

  // Al volver de Mercado Pago se confirma el pago sin esperar su aviso.
  const paymentId = (await searchParams).payment_id;
  if (order.status === "awaiting_payment" && typeof paymentId === "string") {
    await confirmMercadoPagoPayment(paymentId).catch((error) => console.error("[pedido]", error));
    order = (await findStoreOrderByToken(token))!;
  }

  const settings = await getStoreSettings();
  const number = formatOrderNumber(order.order_number);
  const copy = STATUS_COPY[order.status] ?? { title: "Recibimos tu pedido", detail: "Nos vamos a contactar." };
  const total = formatCentsAsPesos(order.total_cents ?? 0);
  const awaiting = order.status === "awaiting_payment";
  const hasBank = Boolean(settings.transfer_alias || settings.transfer_cbu);
  const delivery = getDeliveryMethod(order.delivery_method);
  const paid = PAID_ORDER_STATUSES.includes(order.status);

  return (
    <StoreShell title={`Pedido ${number}`}>
      <div className="mt-8 grid gap-5 lg:grid-cols-2 lg:items-start">
        <div className="space-y-5">
          <section role="status" className={cn("rounded-[22px] p-5 sm:p-6", paid ? "bg-menta" : "bg-celeste")}>
            <h2 className="text-2xl font-medium">{copy.title}</h2>
            <p className="mt-2 font-light">{copy.detail}</p>
          </section>

          {awaiting && order.payment_method === "transferencia" && (
            <section className={tarjetaTienda}>
              <h2 className="text-xl font-medium">Transferí {total}</h2>
              {hasBank ? (
                <dl className="mt-3 space-y-3">
                  {settings.transfer_alias && <CopyValue label="Alias" value={settings.transfer_alias} />}
                  {settings.transfer_cbu && <CopyValue label="CBU / CVU" value={settings.transfer_cbu} />}
                  {settings.transfer_holder && (
                    <div><dt className="text-sm font-light">Titular</dt><dd className="font-medium">{settings.transfer_holder}</dd></div>
                  )}
                </dl>
              ) : (
                <p className="mt-2 font-light">Escribinos por WhatsApp y te pasamos los datos para transferir.</p>
              )}
              <a href={buildWhatsAppUrl(buildOrderReceiptWhatsAppMessage(number, total))} target="_blank" rel="noopener noreferrer" className={cn(botonPrimario, "mt-5 w-full")}>
                <MessageCircle className="h-5 w-5" aria-hidden />
                {hasBank ? "Enviar comprobante" : "Pedir los datos"}
              </a>
            </section>
          )}

          {awaiting && order.payment_method === "mercadopago" && (
            <section className={tarjetaTienda}>
              <h2 className="text-xl font-medium">Pagá {total}</h2>
              {settings.mp_enabled ? (
                <PayWithMercadoPago token={token} />
              ) : (
                <p className="mt-2 font-light">Mercado Pago no está disponible ahora. Escribinos y lo resolvemos.</p>
              )}
            </section>
          )}

          <a href={buildWhatsAppUrl(buildOrderQuestionWhatsAppMessage(number))} target="_blank" rel="noopener noreferrer" className={cn(botonContorno, "w-full")}>
            Tengo una consulta
          </a>
          <p className="text-center text-sm font-light">Guardá este enlace para ver cómo sigue tu pedido.</p>
        </div>

        <section className={tarjetaTienda}>
          <h2 className="text-xl font-medium">Detalle</h2>
          <ul className="mt-3 divide-y divide-petroleo/10">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3 py-2.5 text-sm">
                <span>{item.quantity} × {item.product_name}</span>
                <span className="shrink-0">
                  {item.unit_price_cents != null ? formatCentsAsPesos(item.unit_price_cents * item.quantity) : item.unit_price_label}
                </span>
              </li>
            ))}
          </ul>
          {order.subtotal_cents != null && (
            <dl className="space-y-1.5 border-t border-petroleo/10 pt-3 text-sm">
              {order.discount_cents > 0 && (
                <div className="flex justify-between"><dt>Descuento por transferencia</dt><dd>−{formatCentsAsPesos(order.discount_cents)}</dd></div>
              )}
              <div className="flex justify-between">
                <dt>Envío</dt>
                <dd>{order.shipping_cents == null ? "A cotizar" : order.shipping_cents === 0 ? "Sin cargo" : formatCentsAsPesos(order.shipping_cents)}</dd>
              </div>
              <div className="flex justify-between pt-1 text-xl font-medium">
                <dt>{order.shipping_cents == null ? "Total sin envío" : "Total"}</dt>
                <dd>{total}</dd>
              </div>
            </dl>
          )}
          <dl className="mt-4 space-y-2 border-t border-petroleo/10 pt-4 text-sm">
            {delivery && <div><dt className="font-light">Entrega</dt><dd className="font-medium">{delivery.label}</dd></div>}
            {order.shipping_address && <div><dt className="font-light">Dirección</dt><dd className="break-words font-medium">{order.shipping_address}</dd></div>}
            {order.payment_method && <div><dt className="font-light">Pago</dt><dd className="font-medium">{PAYMENT_METHOD_LABELS[order.payment_method]}</dd></div>}
          </dl>
        </section>
      </div>
    </StoreShell>
  );
}
