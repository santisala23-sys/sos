"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, X } from "lucide-react";
import { adminUi } from "@/components/admin/adminUi";
import { EXPENSE_CATEGORIES } from "@/lib/admin/expense-categories";
import type { ExpenseRow } from "@/lib/db/queries-expenses";
import { centsToPesosInput, formatCentsAsPesos, pesosInputToCents } from "@/lib/store/store-pricing";

export type ExpenseForm = {
  spent_on: string;
  concept: string;
  category: string;
  supplier: string;
  cost_pesos: string;
  quantity: string;
  note: string;
};

export function todayIsoDate(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function emptyExpenseForm(): ExpenseForm {
  return {
    spent_on: todayIsoDate(),
    concept: "",
    category: "produccion",
    supplier: "",
    cost_pesos: "",
    quantity: "1",
    note: "",
  };
}

export function expenseToForm(expense: ExpenseRow): ExpenseForm {
  return {
    spent_on: expense.spent_on,
    concept: expense.concept,
    category: expense.category,
    supplier: expense.supplier ?? "",
    cost_pesos: centsToPesosInput(expense.unit_cost_cents),
    quantity: String(expense.quantity),
    note: expense.note,
  };
}

export function expenseFormTotal(form: ExpenseForm): string {
  const unit = pesosInputToCents(form.cost_pesos);
  const qty = Number(form.quantity);
  return unit != null && qty > 0 ? formatCentsAsPesos(unit * qty) : "—";
}

export function ExpenseFields({
  form,
  onChange,
  concepts,
  idPrefix,
}: {
  form: ExpenseForm;
  onChange: (form: ExpenseForm) => void;
  concepts: string[];
  idPrefix: string;
}) {
  const set = (patch: Partial<ExpenseForm>) => onChange({ ...form, ...patch });
  const input = `mt-1 w-full ${adminUi.inputPlain}`;
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <label className={adminUi.label}>
        Fecha
        <input required type="date" value={form.spent_on} onChange={(e) => set({ spent_on: e.target.value })} className={input} />
      </label>
      <label className={`${adminUi.label} xl:col-span-2`}>
        Concepto
        <input
          required
          maxLength={160}
          list={`${idPrefix}-conceptos`}
          value={form.concept}
          onChange={(e) => set({ concept: e.target.value })}
          placeholder="Ej. Llaveros patita celeste"
          className={input}
        />
        <datalist id={`${idPrefix}-conceptos`}>
          {concepts.map((concept) => (
            <option key={concept} value={concept} />
          ))}
        </datalist>
      </label>
      <label className={adminUi.label}>
        Categoría
        <select value={form.category} onChange={(e) => set({ category: e.target.value })} className={input}>
          {EXPENSE_CATEGORIES.map((category) => (
            <option key={category.id} value={category.id}>
              {category.label}
            </option>
          ))}
        </select>
      </label>
      <label className={adminUi.label}>
        Costo unitario ($)
        <input required inputMode="decimal" value={form.cost_pesos} onChange={(e) => set({ cost_pesos: e.target.value })} placeholder="1.200" className={input} />
      </label>
      <label className={adminUi.label}>
        Cantidad
        <input required type="number" min={1} max={100000} step={1} value={form.quantity} onChange={(e) => set({ quantity: e.target.value })} className={input} />
      </label>
      <label className={adminUi.label}>
        Proveedor <span className="font-normal text-neutral-500">(opcional)</span>
        <input maxLength={120} value={form.supplier} onChange={(e) => set({ supplier: e.target.value })} placeholder="Ej. Imprenta 3D" className={input} />
      </label>
      <label className={adminUi.label}>
        Nota <span className="font-normal text-neutral-500">(opcional)</span>
        <input maxLength={500} value={form.note} onChange={(e) => set({ note: e.target.value })} placeholder="Ej. lote de diciembre" className={input} />
      </label>
    </div>
  );
}

export function AdminExpenseEditDialog({
  expense,
  concepts,
  onClose,
  onSaved,
}: {
  expense: ExpenseRow;
  concepts: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<ExpenseForm>(() => expenseToForm(expense));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [saving, onClose]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/expenses/${expense.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, quantity: Number(form.quantity) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "No se pudo guardar el gasto");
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

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="presentation">
      <button type="button" className={adminUi.panelOverlay} aria-label="Cerrar" disabled={saving} onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-expense-title"
        className="relative flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] border border-petroleo/10 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-petroleo/10 bg-celeste px-5 py-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-petroleo/75">Editar gasto</p>
            <h2 id="edit-expense-title" className="text-lg font-semibold text-petroleo">
              {expense.concept}
            </h2>
          </div>
          <button type="button" onClick={onClose} disabled={saving} className="rounded-xl p-2 text-neutral-500 hover:bg-white/80" aria-label="Cerrar">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-5">
          <ExpenseFields form={form} onChange={setForm} concepts={concepts} idPrefix="edit-expense" />
          <p className="mt-4 text-sm">
            Total: <strong className="text-lg font-medium tabular-nums">{expenseFormTotal(form)}</strong>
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
