"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, X } from "lucide-react";
import type { ManualSaleRow } from "@/lib/db/queries-sales";
import type { StoreProductRow } from "@/lib/db/queries-store";
import { adminUi } from "@/components/admin/adminUi";
import {
  centsToPesosInput,
  formatCentsAsPesos,
  pesosInputToCents,
  resolveStoreProductPricing,
} from "@/lib/store/store-pricing";
import { formatDateTime } from "@/lib/utils/format";

type SaleForm = {
  customer_name: string;
  product_name: string;
  price_pesos: string;
  quantity: string;
};

export function AdminSaleEditDialog({
  sale,
  products,
  onClose,
  onSaved,
}: {
  sale: ManualSaleRow | null;
  products: StoreProductRow[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [form, setForm] = useState<SaleForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!sale) {
      setForm(null);
      return;
    }
    setForm({
      customer_name: sale.customer_name,
      product_name: sale.product_name,
      price_pesos: centsToPesosInput(sale.unit_price_cents),
      quantity: String(sale.quantity),
    });
    setError(null);
  }, [sale]);

  useEffect(() => {
    if (!sale) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [sale, saving, onClose]);

  function setProduct(name: string) {
    const match = products.find((p) => p.name === name);
    const price = match ? resolveStoreProductPricing(match).saleCents : null;
    setForm((f) =>
      f
        ? {
            ...f,
            product_name: name,
            price_pesos: price ? centsToPesosInput(price) : f.price_pesos,
          }
        : f,
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!sale || !form) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/sales/${sale.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, quantity: Number(form.quantity) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "No se pudo guardar la venta");
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError("Error de conexión");
    } finally {
      setSaving(false);
    }
  }

  if (!sale || !form || !mounted) return null;

  const unitCents = pesosInputToCents(form.price_pesos);
  const qty = Number(form.quantity);
  const preview = unitCents != null && qty > 0 ? formatCentsAsPesos(unitCents * qty) : "—";

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="presentation">
      <button type="button" className={adminUi.panelOverlay} aria-label="Cerrar" disabled={saving} onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-sale-title"
        className="relative flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-[28px] border border-petroleo/10 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-petroleo/10 bg-celeste px-5 py-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-petroleo/75">Editar venta</p>
            <h2 id="edit-sale-title" className="text-lg font-semibold text-petroleo">
              {sale.customer_name}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">Registrada el {formatDateTime(sale.created_at)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl p-2 text-neutral-500 hover:bg-white/80"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={`${adminUi.label} sm:col-span-2`}>
              Nombre
              <input
                required
                maxLength={120}
                value={form.customer_name}
                onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                className={`mt-1 w-full ${adminUi.inputPlain}`}
              />
            </label>
            <label className={`${adminUi.label} sm:col-span-2`}>
              Producto
              <input
                required
                maxLength={160}
                list="productos-tienda-edit"
                value={form.product_name}
                onChange={(e) => setProduct(e.target.value)}
                className={`mt-1 w-full ${adminUi.inputPlain}`}
              />
              <datalist id="productos-tienda-edit">
                {products.map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>
            </label>
            <label className={adminUi.label}>
              Precio unitario ($)
              <input
                required
                inputMode="decimal"
                value={form.price_pesos}
                onChange={(e) => setForm({ ...form, price_pesos: e.target.value })}
                className={`mt-1 w-full ${adminUi.inputPlain}`}
              />
            </label>
            <label className={adminUi.label}>
              Cantidad
              <input
                required
                type="number"
                min={1}
                max={10000}
                step={1}
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className={`mt-1 w-full ${adminUi.inputPlain}`}
              />
            </label>
          </div>
          <p className="mt-4 text-sm">
            Total: <strong className="text-lg font-medium tabular-nums">{preview}</strong>
          </p>
          {error && (
            <p role="alert" className={`mt-3 ${adminUi.alertError}`}>
              {error}
            </p>
          )}
          <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-petroleo/10 pt-4">
            <button type="button" disabled={saving} onClick={onClose} className={adminUi.secondaryBtn}>
              Cancelar
            </button>
            <button type="submit" disabled={saving} className={adminUi.primaryBtn}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  Guardando…
                </>
              ) : (
                "Guardar cambios"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}