"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, ExternalLink, MessageCircle, X } from "lucide-react";
import { AdminEmptyState, AdminLoading } from "@/components/admin/AdminUiParts";
import { adminUi } from "@/components/admin/adminUi";
import type { StoreOrderRow, WithdrawalRow } from "@/lib/db/queries-orders";
import {
  PAYMENT_METHOD_LABELS,
  formatOrderNumber,
  getDeliveryMethod,
  knownShippingCents,
  orderQualifiesFreeCabaShipping,
} from "@/lib/store/checkout";
import type { DeliveryMethod } from "@/lib/store/checkout";
import { STORE_ORDER_STATUSES, getStoreOrderStatusLabel, type StoreOrderStatus } from "@/lib/store/product-types";
import { centsToPesosInput, formatCentsAsPesos } from "@/lib/store/store-pricing";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";

const KANBAN_COLUMNS: { id: string; label: string; statuses: StoreOrderStatus[] }[] = [
  { id: "cotizar", label: "A cotizar", statuses: ["quoting", "pending"] },
  { id: "pago", label: "Esperando pago", statuses: ["awaiting_payment"] },
  { id: "despachar", label: "Para despachar", statuses: ["paid", "preparing"] },
  { id: "cerrados", label: "Enviados y cerrados", statuses: ["shipped", "delivered", "cancelled", "contacted", "confirmed"] },
];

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
  const known = knownShippingCents(
    order.delivery_method as DeliveryMethod,
    order.subtotal_cents ?? 0,
  );
  if (known === 0) return "0";
  return "";
}

function OrderDetailContent({
  order,
  onSave,
}: {
  order: StoreOrderRow;
  onSave: (body: object) => Promise<string | null>;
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
    <>
      <span className={cn("rounded-full px-3 py-1 text-xs font-medium", STATUS_TONE[order.status] ?? "bg-neutral-100 text-neutral-700")}>
        {getStoreOrderStatusLabel(order.status)}
      </span>

      <div className="mt-4 space-y-1 text-sm text-neutral-600">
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
    </>
  );
}

function OrderKanbanCard({
  order,
  onOpen,
}: {
  order: StoreOrderRow;
  onOpen: () => void;
}) {
  const number = formatOrderNumber(order.order_number);
  const freeCaba = orderQualifiesFreeCabaShipping(order.subtotal_cents, order.delivery_method);

  return (
    <article className="rounded-2xl border border-petroleo/10 bg-white p-3 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-petroleo">
            {number} · {order.customer_name}
          </p>
          <p className="mt-0.5 text-xs text-neutral-500">{formatDateTime(order.created_at)}</p>
          {order.total_cents != null && (
            <p className="mt-1 text-sm font-medium text-petroleo">{formatCentsAsPesos(order.total_cents)}</p>
          )}
          {freeCaba && order.shipping_cents !== 0 && (
            <p className="mt-1 text-xs font-medium text-amber-800">Revisar envío (gratis CABA)</p>
          )}
        </div>
        <button
          type="button"
          onClick={onOpen}
          className="shrink-0 rounded-full border border-petroleo/15 bg-celeste/60 p-2 text-petroleo transition-colors hover:bg-celeste"
          aria-label={`Ver detalle del pedido ${number}`}
        >
          <Eye className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <p className="mt-2 line-clamp-2 text-xs text-neutral-600">
        {order.items.map((i) => `${i.quantity}× ${i.product_name}`).join(" · ")}
      </p>
    </article>
  );
}

function OrderDetailDrawer({
  order,
  onClose,
  onSave,
}: {
  order: StoreOrderRow;
  onClose: () => void;
  onSave: (body: object) => Promise<string | null>;
}) {
  if (typeof document === "undefined") return null;
  const number = formatOrderNumber(order.order_number);

  return createPortal(
    <div className="fixed inset-0 z-[70]">
      <button type="button" className={adminUi.panelOverlay} aria-label="Cerrar detalle" onClick={onClose} />
      <aside className={`${adminUi.panelAside} absolute right-0`} role="dialog" aria-modal="true" aria-label={`Pedido ${number}`}>
        <div className={adminUi.panelHeader}>
          <div className="min-w-0 pr-2">
            <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">Pedido</p>
            <p className="truncate text-lg font-medium text-petroleo">
              {number} · {order.customer_name}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-xl p-2 text-neutral-500 hover:bg-violet-50" aria-label="Cerrar">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className={adminUi.panelBody}>
          <OrderDetailContent key={`${order.id}-${order.status}-${order.shipping_cents}`} order={order} onSave={onSave} />
        </div>
      </aside>
    </div>,
    document.body,
  );
}

export function AdminOrdersPanel({ onChange }: { onChange: () => void }) {
  const [orders, setOrders] = useState<StoreOrderRow[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detailOrder, setDetailOrder] = useState<StoreOrderRow | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/store-orders");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "No se pudieron cargar los pedidos.");
        return;
      }
      setOrders(data.orders);
      setWithdrawals(data.withdrawals);
      setError(null);
      setDetailOrder((prev) => (prev ? data.orders.find((o: StoreOrderRow) => o.id === prev.id) ?? null : null));
    } catch {
      setError("Error de conexión");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function send(url: string, body: object): Promise<string | null> {
    try {
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return data.error ?? "No se pudo guardar";
      await load();
      onChange();
      return null;
    } catch {
      return "Error de conexión";
    }
  }

  if (loading) return <AdminLoading label="Cargando pedidos..." />;

  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className={adminUi.alertError}>
          {error}
        </p>
      )}

      {withdrawals.some((w) => !w.resolved) && (
        <section className="rounded-[22px] border border-red-200 bg-red-50 p-5">
          <h2 className="font-medium text-red-900">Arrepentimientos de compra sin resolver</h2>
          <ul className="mt-3 space-y-3">
            {withdrawals
              .filter((w) => !w.resolved)
              .map((w) => (
                <li key={w.id} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl bg-white p-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {w.code} · {w.customer_name}
                    </p>
                    <p className="break-all text-neutral-600">
                      {w.customer_email} · pedido: {w.order_reference || "sin indicar"} · {formatDateTime(w.created_at)}
                    </p>
                    {w.message && <p className="mt-1 break-words text-neutral-600">{w.message}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => send(`/api/admin/withdrawals/${w.id}`, { resolved: true })}
                    className={adminUi.editBtn}
                  >
                    Marcar resuelto
                  </button>
                </li>
              ))}
          </ul>
        </section>
      )}

      <div className="flex gap-4 overflow-x-auto pb-2 lg:grid lg:grid-cols-4 lg:overflow-visible">
        {KANBAN_COLUMNS.map((col) => {
          const columnOrders = orders.filter((o) => col.statuses.includes(o.status));
          return (
            <section
              key={col.id}
              className="flex w-[min(100%,18rem)] shrink-0 flex-col rounded-[22px] border border-petroleo/10 bg-celeste/35 lg:w-auto"
              aria-label={col.label}
            >
              <header className="border-b border-petroleo/10 px-4 py-3">
                <h2 className="text-sm font-medium text-petroleo">
                  {col.label}
                  <span className="ml-1.5 text-neutral-500">({columnOrders.length})</span>
                </h2>
              </header>
              <div className="flex min-h-[12rem] flex-1 flex-col gap-2 p-3">
                {columnOrders.length === 0 ? (
                  <p className="py-6 text-center text-xs text-neutral-500">Sin pedidos</p>
                ) : (
                  columnOrders.map((order) => (
                    <OrderKanbanCard key={order.id} order={order} onOpen={() => setDetailOrder(order)} />
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>

      {orders.length === 0 && <AdminEmptyState>No hay pedidos todavía.</AdminEmptyState>}

      {detailOrder && (
        <OrderDetailDrawer
          order={detailOrder}
          onClose={() => setDetailOrder(null)}
          onSave={(body) => send(`/api/admin/store-orders/${detailOrder.id}`, body)}
        />
      )}
    </div>
  );
}