"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, MessageCircle } from "lucide-react";
import { AdminEmptyState, AdminLoading } from "@/components/admin/AdminUiParts";
import { adminUi } from "@/components/admin/adminUi";
import type { StoreOrderRow, WithdrawalRow } from "@/lib/db/queries-orders";
import { PAYMENT_METHOD_LABELS, formatOrderNumber, getDeliveryMethod } from "@/lib/store/checkout";
import { STORE_ORDER_STATUSES, getStoreOrderStatusLabel, type StoreOrderStatus } from "@/lib/store/product-types";
import { centsToPesosInput, formatCentsAsPesos } from "@/lib/store/store-pricing";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";

const FILTERS: { id: string; label: string; statuses: StoreOrderStatus[] | null }[] = [
  { id: "todos", label: "Todos", statuses: null },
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

function OrderCard({ order, onSave }: { order: StoreOrderRow; onSave: (body: object) => Promise<string | null> }) {
  const [shipping, setShipping] = useState(centsToPesosInput(order.shipping_cents));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const number = formatOrderNumber(order.order_number);
  const delivery = getDeliveryMethod(order.delivery_method);
  const canQuote =
    order.subtotal_cents != null && !delivery?.pickup && (order.status === "quoting" || order.status === "awaiting_payment");

  async function save(body: object) {
    setSaving(true);
    setError(await onSave(body));
    setSaving(false);
  }

  return (
    <article className={adminUi.card} aria-label={`Pedido ${number}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium text-petroleo">
            {number} · {order.customer_name}
          </p>
          <p className="mt-1 break-all text-sm text-neutral-600">{order.customer_email} · {order.customer_phone}</p>
          <p className="mt-1 text-xs text-neutral-500">
            {formatDateTime(order.created_at)}
            {order.user_email ? ` · cuenta: ${order.user_email}` : ""}
          </p>
        </div>
        <span className={cn("rounded-full px-3 py-1 text-xs font-medium", STATUS_TONE[order.status] ?? "bg-neutral-100 text-neutral-700")}>
          {getStoreOrderStatusLabel(order.status)}
        </span>
      </div>

      <ul className="mt-4 space-y-1 text-sm text-neutral-700">
        {order.items.map((item) => (
          <li key={item.id}>
            {item.quantity} × {item.product_name} <span className="text-neutral-500">({item.unit_price_label})</span>
          </li>
        ))}
      </ul>

      <div className="mt-3 space-y-1 text-sm text-neutral-600">
        {delivery && <p><span className="font-medium">Entrega:</span> {delivery.label}</p>}
        {order.shipping_address && <p className="break-words"><span className="font-medium">Dirección:</span> {order.shipping_address}</p>}
        {order.payment_method && (
          <p>
            <span className="font-medium">Pago:</span> {PAYMENT_METHOD_LABELS[order.payment_method]}
            {order.mp_payment_id ? ` · operación ${order.mp_payment_id}` : ""}
          </p>
        )}
        {order.customer_notes && <p className="break-words"><span className="font-medium">Notas:</span> {order.customer_notes}</p>}
      </div>

      {order.total_cents != null && (
        <p className="mt-3 text-lg font-medium text-petroleo">
          {order.shipping_cents == null ? "Total sin envío" : "Total"}: {formatCentsAsPesos(order.total_cents)}
          <span className="ml-2 text-sm font-normal text-neutral-500">
            {order.discount_cents > 0 ? `descuento ${formatCentsAsPesos(order.discount_cents)}` : ""}
            {order.shipping_cents ? ` · envío ${formatCentsAsPesos(order.shipping_cents)}` : ""}
          </span>
        </p>
      )}

      {canQuote && (
        <form
          className="mt-3 flex flex-wrap items-end gap-2 rounded-2xl bg-celeste/60 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            save({ shipping_pesos: shipping });
          }}
        >
          <label className={adminUi.label}>
            Costo de envío en pesos
            <input inputMode="decimal" required value={shipping} onChange={(e) => setShipping(e.target.value)} placeholder="Ej. 6.500" className={`mt-1.5 block w-40 ${adminUi.inputPlain}`} />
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
          <select value={order.status} disabled={saving} onChange={(e) => save({ status: e.target.value })} className={adminUi.inputPlain}>
            {STORE_ORDER_STATUSES.filter((s) => !s.label.includes("anterior") || s.value === order.status).map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </label>
        <a
          href={whatsappLink(
            order.customer_phone,
            `Hola ${order.customer_name}, te escribimos de SOSme por tu pedido ${number}.`,
          )}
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
      {error && <p role="alert" className={`mt-3 ${adminUi.alertError}`}>{error}</p>}
    </article>
  );
}

export function AdminOrdersPanel({ onChange }: { onChange: () => void }) {
  const [orders, setOrders] = useState<StoreOrderRow[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRow[]>([]);
  const [filter, setFilter] = useState("todos");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const statuses = FILTERS.find((f) => f.id === filter)!.statuses;
  const shown = statuses ? orders.filter((o) => statuses.includes(o.status)) : orders;

  return (
    <div className="space-y-4">
      {error && <p role="alert" className={adminUi.alertError}>{error}</p>}

      {withdrawals.some((w) => !w.resolved) && (
        <section className="rounded-[22px] border border-red-200 bg-red-50 p-5">
          <h2 className="font-medium text-red-900">Arrepentimientos de compra sin resolver</h2>
          <ul className="mt-3 space-y-3">
            {withdrawals.filter((w) => !w.resolved).map((w) => (
              <li key={w.id} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl bg-white p-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{w.code} · {w.customer_name}</p>
                  <p className="break-all text-neutral-600">{w.customer_email} · pedido: {w.order_reference || "sin indicar"} · {formatDateTime(w.created_at)}</p>
                  {w.message && <p className="mt-1 break-words text-neutral-600">{w.message}</p>}
                </div>
                <button type="button" onClick={() => send(`/api/admin/withdrawals/${w.id}`, { resolved: true })} className={adminUi.editBtn}>
                  Marcar resuelto
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={cn(filter === f.id ? adminUi.subTabActive : cn(adminUi.subTabInactive, "bg-white"))}
          >
            {f.label}
            {f.statuses && ` (${orders.filter((o) => f.statuses!.includes(o.status)).length})`}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <AdminEmptyState>No hay pedidos en esta vista.</AdminEmptyState>
      ) : (
        shown.map((order) => (
          <OrderCard
            key={`${order.id}-${order.status}-${order.shipping_cents}`}
            order={order}
            onSave={(body) => send(`/api/admin/store-orders/${order.id}`, body)}
          />
        ))
      )}
    </div>
  );
}
