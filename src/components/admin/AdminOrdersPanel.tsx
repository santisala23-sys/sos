"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, GripVertical, ShoppingBag } from "lucide-react";
import { getStoreOrderStatusLabel, type StoreOrderStatus } from "@/lib/store/product-types";
import { AdminEmptyState, AdminLoading } from "@/components/admin/AdminUiParts";
import { adminUi } from "@/components/admin/adminUi";
import type { StoreOrderRow, WithdrawalRow } from "@/lib/db/queries-orders";
import {
  KANBAN_COLUMNS,
  defaultStatusForKanbanColumn,
  orderFitsKanbanColumn,
} from "@/lib/store/order-kanban";
import { formatOrderNumber } from "@/lib/store/checkout";
import { orderQualifiesFreeCabaShipping } from "@/lib/store/checkout";
import { formatCentsAsPesos } from "@/lib/store/store-pricing";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";

const DRAG_MIME = "application/x-sosme-order-id";

const CARD_STATUS_ACCENT: Partial<Record<StoreOrderStatus, string>> = {
  quoting: "from-amarillo/80",
  pending: "from-amarillo/80",
  awaiting_payment: "from-celeste",
  paid: "from-menta",
  preparing: "from-menta",
  shipped: "from-violeta/40",
  delivered: "from-violeta/40",
};

function OrderKanbanCard({
  order,
  dragging,
  onDragStart,
  onDragEnd,
}: {
  order: StoreOrderRow;
  dragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
}) {
  const number = formatOrderNumber(order.order_number);
  const freeCaba = orderQualifiesFreeCabaShipping(order.subtotal_cents, order.delivery_method);

  const accent = CARD_STATUS_ACCENT[order.status] ?? "from-celeste/60";

  return (
    <article
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(DRAG_MIME, order.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={cn(
        "group relative overflow-hidden rounded-[20px] border border-petroleo/10 bg-white shadow-[0_8px_24px_rgba(33,80,90,0.08)] transition-all",
        "cursor-grab active:cursor-grabbing hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(33,80,90,0.12)]",
        dragging && "opacity-50 ring-2 ring-violeta/30",
      )}
    >
      <div className={cn("h-1.5 bg-gradient-to-r to-transparent", accent)} aria-hidden />
      <div className="p-3.5 pt-3">
        <div className="flex items-start gap-2">
          <span
            className="mt-0.5 flex h-8 w-5 shrink-0 items-center justify-center text-petroleo/35 transition-colors group-hover:text-petroleo/55"
            aria-hidden
          >
            <GripVertical className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1 select-none">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-petroleo px-2 py-0.5 font-mono text-[11px] font-semibold text-crema">
                {number}
              </span>
              <span className="truncate text-sm font-medium text-petroleo">{order.customer_name}</span>
            </div>
            <p className="mt-2 text-[11px] uppercase tracking-wide text-neutral-400">{formatDateTime(order.created_at)}</p>
            {order.total_cents != null && (
              <p className="mt-2 font-titulo text-xl font-bold tabular-nums text-petroleo">
                {formatCentsAsPesos(order.total_cents)}
              </p>
            )}
          </div>
          <Link
            href={`/admin/pedidos/${order.id}`}
            draggable={false}
            onDragStart={(e) => e.preventDefault()}
            className="shrink-0 rounded-full bg-violeta p-2.5 text-crema shadow-md shadow-violeta/25 transition-transform hover:scale-105 hover:bg-petroleo"
            aria-label={`Ver detalle del pedido ${number}`}
          >
            <Eye className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        <div className="mt-3 flex flex-wrap gap-1">
          {order.items.slice(0, 2).map((i) => (
            <span
              key={i.id}
              className="inline-flex max-w-full items-center gap-1 truncate rounded-full bg-celeste/50 px-2.5 py-1 text-[11px] font-medium text-petroleo"
            >
              <ShoppingBag className="h-3 w-3 shrink-0 opacity-70" aria-hidden />
              {i.quantity}× {i.product_name}
            </span>
          ))}
          {order.items.length > 2 ? (
            <span className="rounded-full bg-neutral-100 px-2 py-1 text-[11px] text-neutral-600">
              +{order.items.length - 2}
            </span>
          ) : null}
        </div>

        <p className="mt-2.5 text-[10px] font-medium uppercase tracking-[0.12em] text-neutral-400">
          {getStoreOrderStatusLabel(order.status)}
        </p>
        {freeCaba && order.shipping_cents !== 0 && (
          <p className="mt-1 rounded-lg bg-amber-100 px-2 py-1 text-[11px] font-medium text-amber-900">
            Revisar envío gratis CABA
          </p>
        )}
      </div>
    </article>
  );
}

export function AdminOrdersPanel({ onChange }: { onChange: () => void }) {
  const [orders, setOrders] = useState<StoreOrderRow[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropColumn, setDropColumn] = useState<string | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);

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

  async function moveOrderToColumn(orderId: string, columnId: string) {
    const order = orders.find((o) => o.id === orderId);
    if (!order || orderFitsKanbanColumn(order.status, columnId)) return;

    const nextStatus = defaultStatusForKanbanColumn(columnId);
    const previousOrders = orders;
    setOrders((list) =>
      list.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)),
    );
    setMoveError(null);

    const err = await send(`/api/admin/store-orders/${orderId}`, { status: nextStatus });
    if (err) {
      setOrders(previousOrders);
      setMoveError(err);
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
      {moveError && (
        <p role="alert" className={adminUi.alertError}>
          {moveError}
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
          const isDropTarget = dropColumn === col.id && draggingId != null;

          return (
            <section
              key={col.id}
              className={cn(
                "flex w-[min(100%,19rem)] shrink-0 flex-col rounded-[24px] border border-petroleo/10 bg-gradient-to-b from-celeste/50 to-white/60 transition-colors lg:w-auto",
                isDropTarget && "ring-2 ring-violeta ring-offset-2 ring-offset-crema",
              )}
              aria-label={col.label}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                setDropColumn(col.id);
              }}
              onDragLeave={(e) => {
                if (e.currentTarget.contains(e.relatedTarget as Node)) return;
                setDropColumn((current) => (current === col.id ? null : current));
              }}
              onDrop={(e) => {
                e.preventDefault();
                const orderId = e.dataTransfer.getData(DRAG_MIME);
                setDropColumn(null);
                setDraggingId(null);
                if (orderId) void moveOrderToColumn(orderId, col.id);
              }}
            >
              <header className="border-b border-petroleo/10 px-4 py-3.5">
                <h2 className="text-sm font-semibold text-petroleo">
                  {col.label}
                  <span className="ml-2 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-white px-2 text-xs font-bold text-petroleo shadow-sm">
                    {columnOrders.length}
                  </span>
                </h2>
              </header>
              <div className="flex min-h-[14rem] flex-1 flex-col gap-3 p-3">
                {columnOrders.length === 0 ? (
                  <p className="py-6 text-center text-xs text-neutral-500">Sin pedidos</p>
                ) : (
                  columnOrders.map((order) => (
                    <OrderKanbanCard
                      key={order.id}
                      order={order}
                      dragging={draggingId === order.id}
                      onDragStart={() => setDraggingId(order.id)}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDropColumn(null);
                      }}
                    />
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>

      {orders.length === 0 && <AdminEmptyState>No hay pedidos todavía.</AdminEmptyState>}
    </div>
  );
}