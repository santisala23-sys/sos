"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Banknote,
  Calendar,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Truck,
} from "lucide-react";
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

function InfoTile({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3 rounded-2xl border border-petroleo/8 bg-white p-4 shadow-sm">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-celeste text-petroleo">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-500">{label}</p>
        <div className="mt-1 text-sm font-medium text-petroleo">{children}</div>
      </div>
    </div>
  );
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

  const subtotal = order.subtotal_cents;

  return (
    <div className="mt-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={backHref} className={cn(adminUi.editBtn, "inline-flex")}>
          <ArrowLeft className="h-4 w-4" aria-hidden /> Volver al tablero
        </Link>
        <span
          className={cn(
            "rounded-full px-4 py-1.5 text-sm font-medium",
            STATUS_TONE[order.status] ?? "bg-neutral-100 text-neutral-700",
          )}
        >
          {getStoreOrderStatusLabel(order.status)}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,22rem)] lg:items-start">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <InfoTile icon={<Mail className="h-4 w-4" />} label="Email">
              <a href={`mailto:${order.customer_email}`} className="break-all font-normal hover:underline">
                {order.customer_email}
              </a>
            </InfoTile>
            <InfoTile icon={<Phone className="h-4 w-4" />} label="WhatsApp / teléfono">
              <span className="font-normal">{order.customer_phone}</span>
            </InfoTile>
            <InfoTile icon={<Calendar className="h-4 w-4" />} label="Fecha del pedido">
              <span className="font-normal">{formatDateTime(order.created_at)}</span>
              {order.user_email ? (
                <span className="mt-1 block text-xs font-normal text-neutral-500">Cuenta: {order.user_email}</span>
              ) : null}
            </InfoTile>
            {delivery ? (
              <InfoTile icon={<Truck className="h-4 w-4" />} label="Entrega">
                <span className="font-normal">{delivery.label}</span>
              </InfoTile>
            ) : null}
          </div>

          {order.shipping_address ? (
            <InfoTile icon={<MapPin className="h-4 w-4" />} label="Dirección de envío">
              <span className="font-normal leading-relaxed">{order.shipping_address}</span>
            </InfoTile>
          ) : null}

          {order.payment_method ? (
            <InfoTile icon={<Banknote className="h-4 w-4" />} label="Forma de pago">
              <span className="font-normal">{PAYMENT_METHOD_LABELS[order.payment_method]}</span>
              {order.mp_payment_id ? (
                <span className="mt-1 block text-xs font-normal text-neutral-500">Op. {order.mp_payment_id}</span>
              ) : null}
            </InfoTile>
          ) : null}

          <section className="overflow-hidden rounded-[22px] border border-petroleo/10 bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-petroleo/8 bg-celeste/40 px-5 py-4">
              <Package className="h-5 w-5 text-petroleo" aria-hidden />
              <h2 className="font-medium text-petroleo">Productos</h2>
            </div>
            <ul className="divide-y divide-petroleo/8">
              {order.items.map((item) => (
                <li key={item.id} className="px-5 py-4">
                  <p className="flex items-start gap-3 font-medium text-petroleo">
                    <span className="inline-flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full bg-violeta/15 text-sm font-semibold text-violeta tabular-nums">
                      {item.quantity}
                    </span>
                    <span className="pt-0.5">{item.product_name}</span>
                  </p>
                  <p className="mt-1.5 pl-11 text-sm text-neutral-500">{item.unit_price_label}</p>
                </li>
              ))}
            </ul>
          </section>

          {order.customer_notes ? (
            <div className="rounded-2xl border border-petroleo/10 bg-amarillo/30 px-5 py-4 text-sm text-petroleo">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-petroleo/70">Aclaraciones</p>
              <p className="mt-2 leading-relaxed">{order.customer_notes}</p>
            </div>
          ) : null}

          {freeCaba && order.shipping_cents !== 0 ? (
            <div className={adminUi.alertWarning}>
              <p>
                Califica para <strong>envío gratis en CABA</strong> (como en el carrito). Debería ser $0.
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
          ) : null}

          {canQuote && freeCaba && order.shipping_cents == null ? (
            <div className="rounded-[22px] border border-menta bg-menta/50 p-5 text-sm text-petroleo">
              <p className="font-medium">Envío gratis en CABA</p>
              <p className="mt-1 font-light">El subtotal supera el mínimo de la tienda.</p>
              <button
                type="button"
                disabled={saving}
                onClick={() => save({ shipping_pesos: "0" })}
                className={`mt-3 ${adminUi.primaryBtn}`}
              >
                Confirmar envío $0 y avisar al cliente
              </button>
            </div>
          ) : null}

          {canQuote && !freeCaba ? (
            <form
              className="flex flex-wrap items-end gap-3 rounded-[22px] border border-celeste bg-celeste/40 p-5"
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
                  className={`mt-1.5 block w-44 ${adminUi.inputPlain}`}
                />
              </label>
              <button type="submit" disabled={saving} className={adminUi.primaryBtn}>
                {order.status === "quoting" ? "Cotizar y avisar" : "Actualizar y avisar"}
              </button>
            </form>
          ) : null}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-6">
          <div className="overflow-hidden rounded-[22px] border border-petroleo/10 bg-petroleo text-crema shadow-lg">
            <div className="border-b border-white/10 px-5 py-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-menta">Resumen</p>
              <p className="mt-1 font-titulo text-3xl font-bold tabular-nums">
                {order.total_cents != null ? formatCentsAsPesos(order.total_cents) : "—"}
              </p>
              <p className="mt-0.5 text-sm text-crema/75">{number}</p>
            </div>
            <dl className="space-y-2.5 px-5 py-4 text-sm">
              {subtotal != null ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-crema/80">Productos</dt>
                  <dd className="font-medium tabular-nums">{formatCentsAsPesos(subtotal)}</dd>
                </div>
              ) : null}
              {order.discount_cents > 0 ? (
                <div className="flex justify-between gap-4 text-menta">
                  <dt>Descuento transferencia</dt>
                  <dd className="font-medium tabular-nums">−{formatCentsAsPesos(order.discount_cents)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-4">
                <dt className="text-crema/80">Envío</dt>
                <dd className="font-medium">
                  {order.shipping_cents == null
                    ? "A cotizar"
                    : order.shipping_cents === 0
                      ? "Sin cargo"
                      : formatCentsAsPesos(order.shipping_cents)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-[22px] border border-petroleo/10 bg-white p-5 shadow-sm">
            <label className="block text-sm font-medium text-petroleo">
              Estado del pedido
              <select
                value={order.status}
                disabled={saving}
                onChange={(e) => save({ status: e.target.value })}
                className={cn(adminUi.inputPlain, "mt-2 w-full")}
              >
                {STORE_ORDER_STATUSES.filter((s) => !s.label.includes("anterior") || s.value === order.status).map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>

            {order.status === "awaiting_payment" ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => save({ status: "paid" })}
                className={cn(adminUi.primaryBtn, "mt-4 w-full")}
              >
                Marcar como pagado
              </button>
            ) : null}

            <div className="mt-4 grid gap-2">
              <a
                href={whatsappLink(
                  order.customer_phone,
                  `Hola ${order.customer_name}, te escribimos de SOSme por tu pedido ${number}.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(adminUi.secondaryBtn, "w-full justify-center")}
              >
                <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp
              </a>
              {order.public_token ? (
                <a
                  href={`/pedido/${order.public_token}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(adminUi.editBtn, "w-full justify-center py-2.5")}
                >
                  <ExternalLink className="h-4 w-4" aria-hidden /> Ver como cliente
                </a>
              ) : null}
            </div>
          </div>

          {error ? (
            <p role="alert" className={adminUi.alertError}>
              {error}
            </p>
          ) : null}
        </aside>
      </div>
    </div>
  );
}