"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AdminOrderDetail } from "@/components/admin/AdminOrderDetail";
import { AdminLoading } from "@/components/admin/AdminUiParts";
import { adminUi } from "@/components/admin/adminUi";
import type { StoreOrderRow } from "@/lib/db/queries-orders";

export default function AdminOrderDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [order, setOrder] = useState<StoreOrderRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const res = await fetch(`/api/admin/store-orders/${id}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "No se encontró el pedido.");
        setOrder(null);
        return;
      }
      setOrder(data.order);
      setError(null);
    } catch {
      setError("Error de conexión");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function save(body: object): Promise<string | null> {
    try {
      const res = await fetch(`/api/admin/store-orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return data.error ?? "No se pudo guardar";
      setOrder(data.order);
      return null;
    } catch {
      return "Error de conexión";
    }
  }

  if (loading) {
    return (
      <div className={`${adminUi.main} ${adminUi.shell}`}>
        <AdminLoading label="Cargando pedido..." />
      </div>
    );
  }

  if (!order) {
    return (
      <div className={`${adminUi.main} ${adminUi.shell}`}>
        <p role="alert" className={adminUi.alertError}>
          {error ?? "Pedido no encontrado."}
        </p>
      </div>
    );
  }

  return (
    <div className={`${adminUi.main} ${adminUi.shell}`}>
      <AdminOrderDetail key={`${order.id}-${order.status}-${order.shipping_cents}`} order={order} onSave={save} />
    </div>
  );
}