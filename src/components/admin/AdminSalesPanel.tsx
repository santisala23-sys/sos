"use client";

import { useCallback, useEffect, useState } from "react";
import { DollarSign, Package, Pencil, Plus, Receipt, Trash2 } from "lucide-react";
import type { ManualSaleRow, SalesSummary } from "@/lib/db/queries-sales";
import type { StoreProductRow } from "@/lib/db/queries-store";
import { centsToPesosInput, formatCentsAsPesos, pesosInputToCents, resolveStoreProductPricing } from "@/lib/store/store-pricing";
import { formatDateTime } from "@/lib/utils/format";
import { AdminConfirmDialog } from "@/components/admin/AdminConfirmDialog";
import { AdminSaleEditDialog } from "@/components/admin/AdminSaleEditDialog";
import { AdminEmptyState, AdminLoading, AdminStatCard } from "@/components/admin/AdminUiParts";
import { adminUi } from "@/components/admin/adminUi";

const emptyForm = { customer_name: "", product_name: "", price_pesos: "", quantity: "1" };

export function AdminSalesPanel() {
  const [sales, setSales] = useState<ManualSaleRow[]>([]);
  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [products, setProducts] = useState<StoreProductRow[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saleToDelete, setSaleToDelete] = useState<ManualSaleRow | null>(null);
  const [saleToEdit, setSaleToEdit] = useState<ManualSaleRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/sales");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "No se pudieron cargar las ventas.");
        return;
      }
      setSales(data.sales);
      setSummary(data.summary);
    } catch {
      setError("Error de conexión");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    fetch("/api/admin/store-products")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setProducts(data?.products ?? []))
      .catch(() => {});
  }, [load]);

  function setProduct(name: string) {
    const match = products.find((p) => p.name === name);
    const sale = match ? resolveStoreProductPricing(match).saleCents : null;
    setForm((f) => ({
      ...f,
      product_name: name,
      price_pesos: sale ? centsToPesosInput(sale) : f.price_pesos,
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, quantity: Number(form.quantity) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "No se pudo guardar la venta");
        return;
      }
      setForm(emptyForm);
      await load();
    } catch {
      setError("Error de conexión");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!saleToDelete) return;
    setDeleting(true);
    setError(null);
    const res = await fetch(`/api/admin/sales/${saleToDelete.id}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) {
      setError("No se pudo borrar la venta");
      setDeleting(false);
      return;
    }
    setSaleToDelete(null);
    setDeleting(false);
    await load();
  }

  const unitCents = pesosInputToCents(form.price_pesos);
  const quantity = Number(form.quantity);
  const preview = unitCents != null && quantity > 0 ? formatCentsAsPesos(unitCents * quantity) : "—";

  return (
    <div className="space-y-4">
      {summary && (
        <div className="grid gap-4 sm:grid-cols-3">
          <AdminStatCard label="Vendido este mes" value={formatCentsAsPesos(summary.month_cents)} accent="violet" icon={<DollarSign className="h-5 w-5" />} />
          <AdminStatCard label="Total histórico" value={formatCentsAsPesos(summary.total_cents)} accent="green" icon={<Receipt className="h-5 w-5" />} />
          <AdminStatCard label="Unidades vendidas" value={summary.units} sub={`${summary.count} ${summary.count === 1 ? "venta" : "ventas"}`} accent="blue" icon={<Package className="h-5 w-5" />} />
        </div>
      )}

      <form onSubmit={handleSubmit} className={adminUi.card}>
        <h2 className={adminUi.sectionTitle}>Cargar venta</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1.4fr_1fr_0.6fr]">
          <label className={adminUi.label}>
            Nombre
            <input required maxLength={120} value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} placeholder="Quién compró" className={`mt-1 w-full ${adminUi.inputPlain}`} />
          </label>
          <label className={adminUi.label}>
            Producto
            <input required maxLength={160} list="productos-tienda" value={form.product_name} onChange={(e) => setProduct(e.target.value)} placeholder="Elegí o escribí" className={`mt-1 w-full ${adminUi.inputPlain}`} />
            <datalist id="productos-tienda">
              {products.map((p) => (
                <option key={p.id} value={p.name} />
              ))}
            </datalist>
          </label>
          <label className={adminUi.label}>
            Precio unitario ($)
            <input required inputMode="decimal" value={form.price_pesos} onChange={(e) => setForm({ ...form, price_pesos: e.target.value })} placeholder="24.000" className={`mt-1 w-full ${adminUi.inputPlain}`} />
          </label>
          <label className={adminUi.label}>
            Cantidad
            <input required type="number" min={1} max={10000} step={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className={`mt-1 w-full ${adminUi.inputPlain}`} />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">Total de esta venta: <strong className="text-lg font-medium tabular-nums">{preview}</strong></p>
          <button type="submit" disabled={saving} className={adminUi.primaryBtn}>
            <Plus className="h-4 w-4" aria-hidden />
            {saving ? "Guardando…" : "Agregar venta"}
          </button>
        </div>
        {error && <p role="alert" className={`mt-3 ${adminUi.alertError}`}>{error}</p>}
      </form>

      {loading ? (
        <AdminLoading />
      ) : sales.length === 0 ? (
        <AdminEmptyState>Todavía no hay ventas cargadas.</AdminEmptyState>
      ) : (
        <div className={adminUi.tableWrap}>
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className={adminUi.tableHead}>
              <tr>
                {["Fecha", "Nombre", "Producto", "Precio", "Cantidad", "Total", ""].map((h, i) => (
                  <th key={i} className="px-4 py-3 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {sales.map((sale) => (
                <tr key={sale.id} className={adminUi.tableRow}>
                  <td className="px-4 py-3 text-xs text-neutral-500">{formatDateTime(sale.created_at)}</td>
                  <td className="px-4 py-3">{sale.customer_name}</td>
                  <td className="px-4 py-3">{sale.product_name}</td>
                  <td className="px-4 py-3 tabular-nums">{formatCentsAsPesos(sale.unit_price_cents)}</td>
                  <td className="px-4 py-3 tabular-nums">{sale.quantity}</td>
                  <td className="px-4 py-3 font-medium tabular-nums">{formatCentsAsPesos(sale.unit_price_cents * sale.quantity)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setSaleToEdit(sale)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-petroleo hover:bg-celeste"
                        aria-label={`Editar venta de ${sale.customer_name}`}
                      >
                        <Pencil className="h-4 w-4" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSaleToDelete(sale)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-red-700 hover:bg-red-50"
                        aria-label={`Borrar venta de ${sale.customer_name}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <AdminSaleEditDialog
        sale={saleToEdit}
        products={products}
        onClose={() => setSaleToEdit(null)}
        onSaved={load}
      />
      <AdminConfirmDialog
        open={saleToDelete != null}
        title="¿Borrar esta venta?"
        description={
          saleToDelete ? (
            <>
              Se va a eliminar la venta de <strong>{saleToDelete.product_name}</strong> a{" "}
              <strong>{saleToDelete.customer_name}</strong>. Esta acción no se puede deshacer.
            </>
          ) : null
        }
        confirmLabel="Borrar venta"
        cancelLabel="Cancelar"
        destructive
        loading={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => {
          if (!deleting) setSaleToDelete(null);
        }}
      />
    </div>
  );
}
