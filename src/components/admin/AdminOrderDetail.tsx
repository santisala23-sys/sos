"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, MessageCircle } from "lucide-react";
import { adminUi } from "@/components/admin/adminUi";
import type { StoreOrderRow } from "@/lib/db/queries-orders";
import {
  PAYMENT_METHOD_LABELS,
  formatOrderNumber,
  getDeliveryMethod,
  knownShippingCents,
  orderQualifiesFreeCabaShipping,
  type DeliveryMethod,
} from "@/lib/store/checkout";
import { STORE_ORDER_STATUSES, getStoreOrderStatusLabel, type StoreOrderStatus } from "@/lib/store/product-types";
import { centsToPesosInput, formatCentsAsPesos } from "@/lib/store/store-pricing";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";

const STATUS_TONE: Partial<Record<StoreOrderStatus, string>> = {
  quoting: "bg-amarillo text-petroleo",
  pending: "bg-amarillo text-petroleo",
  awaiting_payment: "bg-celeste text-petroleo",
  paid: "bg-menta text-petroleo",
  preparing: "bg-menta text-petroleo",
  cancelled: "bg-red-100 text-red-800",
};

function whatsappLink(phone: string, message: string): string {
  let digits = phone.replace(/\D/g, "").replace(/^0/, "");
  if (!digits.startsWith("54")) digits = `549${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

function suggestedShippingPesos(order: StoreOrderRow): string {
  if (order.shipping_cents != null) return centsToPesosInput(order.shipping_cents);
  const known = knownShippingCents(order.delivery_method as DeliveryMethod, order.subtotal_cents ?? 0);
  if (known === 0) return "0";
  return "";
}

export function AdminOrderDetail({
  order,
  onSave,
  backHref = "/admin?tab=orders",
}: {
  order: StoreOrderRow;
  onSave: (body: object) => Promise<string | null>;
  backHref?: string;
}) {
  const [shipping, setShipping] = useState(() => suggestedShippingPesos(order));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const number = formatOrderNumber(order.order_number);
  const delivery = getDeliveryMethod(order.delivery_method);
  const freeCaba = orderQualifiesFreeCabaShipping(order.subtotal_cents, order.delivery_method);
  const canQuote =
    order.subtotal_cents != null &&
    !delivery?.pickup &&
    (order.status === "quoting" || order.status === "awaiting_payment");

  async function save(body: object) {
    setSaving(true);
    setError(await onSave(body));
    setSaving(false);
  }

  return (
    <div className="space-y-6">
      <Link href={backHref} className={cn(adminUi.editBtn, "inline-flex")}>
        <ArrowLeft className="h-4 w-4" aria-hidden /> Volver a pedidos
      </Link>

      <header className={adminUi.pageHeader}>
        <p className={adminUi.pageEyebrow}>Pedido</p>
        <h1 className={adminUi.pageTitle}>
          {number} · {order.customer_name}
        </h1>
        <span
          className={cn(
            "mt-3 inline-block rounded-full px-3 py-1 text-xs font-medium",
            STATUS_TONE[order.status] ?? "bg-neutral-100 text-neutral-700",
          )}
        >
          {getStoreOrderStatusLabel(order.status)}
        </span>
      </header>

      <article className={adminUi.card}>
        <div className="space-y-1 text-sm text-neutral-600">
          <p className="break-all">{order.customer_email} · {order.customer_phone}</p>
          <p className="text-xs text-neutral-500">
            {formatDateTime(order.created_at)}
            {order.user_email ? ` · cuenta: ${order.user_email}` : ""}
          </p>
        </div>

        <ul className="mt-4 space-y-1 text-sm text-neutral-700">
          {order.items.map((item) => (
            <li key={item.id}>
              {item.quantity} × {item.product_name}{" "}
              <span className="text-neutral-500">({item.unit_price_label})</span>
            </li>
          ))}
        </ul>

        <div className="mt-3 space-y-1 text-sm text-neutral-600">
          {delivery && (
            <p>
              <span className="font-medium">Entrega:</span> {delivery.label}
            </p>
          )}
          {order.shipping_address && (
            <p className="break-words">
              <span className="font-medium">Dirección:</span> {order.shipping_address}
            </p>
          )}
          {order.payment_method && (
            <p>
              <span className="font-medium">Pago:</span> {PAYMENT_METHOD_LABELS[order.payment_method]}
              {order.mp_payment_id ? ` · operación ${order.mp_payment_id}` : ""}
            </p>
          )}
          {order.customer_notes && (
            <p className="break-words">
              <span className="font-medium">Notas:</span> {order.customer_notes}
            </p>
          )}
        </div>

        {order.total_cents != null && (
          <p className="mt-3 text-lg font-medium text-petroleo">
            {order.shipping_cents == null ? "Total sin envío" : "Total"}: {formatCentsAsPesos(order.total_cents)}
            <span className="ml-2 text-sm font-normal text-neutral-500">
              {order.discount_cents > 0 ? `descuento ${formatCentsAsPesos(order.discount_cents)}` : ""}
              {order.shipping_cents != null && order.shipping_cents > 0
                ? ` · envío ${formatCentsAsPesos(order.shipping_cents)}`
                : order.shipping_cents === 0
                  ? " · envío sin cargo"
                  : ""}
            </span>
          </p>
        )}

        {freeCaba && order.shipping_cents !== 0 && (
          <div className={`mt-3 ${adminUi.alertWarning}`}>
            <p>
              Este pedido califica para <strong>envío gratis en CABA</strong> (como en el carrito). El envío debería ser $0.
            </p>
            <button
              type="button"
              disabled={saving}
              onClick={() => save({ shipping_pesos: "0" })}
              className={`mt-3 ${adminUi.primaryBtn}`}
            >
              Corregir envío a $0
            </button>
          </div>
        )}

        {canQuote && freeCaba && order.shipping_cents == null && (
          <div className="mt-3 rounded-2xl bg-menta/80 p-4 text-sm text-petroleo">
            <p className="font-medium">Envío gratis en CABA</p>
            <p className="mt-1 font-light">El subtotal supera el mínimo; mismo criterio que en la tienda.</p>
            <button
              type="button"
              disabled={saving}
              onClick={() => save({ shipping_pesos: "0" })}
              className={`mt-3 ${adminUi.primaryBtn}`}
            >
              Confirmar envío $0 y avisar al cliente
            </button>
          </div>
        )}

        {canQuote && !freeCaba && (
          <form
            className="mt-3 flex flex-wrap items-end gap-2 rounded-2xl bg-celeste/60 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              save({ shipping_pesos: shipping });
            }}
          >
            <label className={adminUi.label}>
              Costo de envío en pesos
              <input
                inputMode="decimal"
                required
                value={shipping}
                onChange={(e) => setShipping(e.target.value)}
                placeholder="Ej. 6.500"
                className={`mt-1.5 block w-40 ${adminUi.inputPlain}`}
              />
            </label>
            <button type="submit" disabled={saving} className={adminUi.primaryBtn}>
              {order.status === "quoting" ? "Cotizar y avisar" : "Actualizar y avisar"}
            </button>
          </form>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {order.status === "awaiting_payment" && (
            <button type="button" disabled={saving} onClick={() => save({ status: "paid" })} className={adminUi.primaryBtn}>
              Marcar como pagado
            </button>
          )}
          <label className="flex items-center gap-2 text-sm text-neutral-600">
            Estado
            <select
              value={order.status}
              disabled={saving}
              onChange={(e) => save({ status: e.target.value })}
              className={adminUi.inputPlain}
            >
              {STORE_ORDER_STATUSES.filter((s) => !s.label.includes("anterior") || s.value === order.status).map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <a
            href={whatsappLink(order.customer_phone, `Hola ${order.customer_name}, te escribimos de SOSme por tu pedido ${number}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className={adminUi.editBtn}
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden /> WhatsApp
          </a>
          {order.public_token && (
            <a href={`/pedido/${order.public_token}`} target="_blank" rel="noopener noreferrer" className={adminUi.editBtn}>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Ver como cliente
            </a>
          )}
        </div>
        {error && (
          <p role="alert" className={`mt-3 ${adminUi.alertError}`}>
            {error}
          </p>
        )}
      </article>
    </div>
  );
}