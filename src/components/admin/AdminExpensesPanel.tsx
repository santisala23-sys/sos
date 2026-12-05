"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Scale, Trash2, TrendingDown, Wallet } from "lucide-react";
import { AdminConfirmDialog } from "@/components/admin/AdminConfirmDialog";
import {
  AdminExpenseEditDialog,
  ExpenseFields,
  emptyExpenseForm,
  expenseFormTotal,
  todayIsoDate,
  type ExpenseForm,
} from "@/components/admin/AdminExpenseFields";
import { AdminEmptyState, AdminLoading, AdminStatCard } from "@/components/admin/AdminUiParts";
import { adminUi } from "@/components/admin/adminUi";
import { EXPENSE_CATEGORIES, expenseCategoryLabel } from "@/lib/admin/expense-categories";
import type { ExpenseRow, MonthlyTotal } from "@/lib/db/queries-expenses";
import { formatCentsAsPesos } from "@/lib/store/store-pricing";
import { cn } from "@/lib/utils/cn";

const CHART_MONTHS = 6;

type ExpensesResponse = {
  expenses: ExpenseRow[];
  salesByMonth: MonthlyTotal[];
  salesTotalCents: number;
};

const totalOf = (expense: ExpenseRow) => expense.unit_cost_cents * expense.quantity;

function formatDay(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

function monthLabel(key: string): string {
  return new Date(`${key}-01T12:00:00`).toLocaleDateString("es-AR", { month: "short" });
}

function lastMonthKeys(count: number): string[] {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  });
}

function MonthlyChart({ expenses, sales }: { expenses: ExpenseRow[]; sales: MonthlyTotal[] }) {
  const months = lastMonthKeys(CHART_MONTHS);
  const rows = months.map((month) => ({
    month,
    spent: expenses.filter((e) => e.spent_on.startsWith(month)).reduce((sum, e) => sum + totalOf(e), 0),
    sold: sales.find((s) => s.month === month)?.total_cents ?? 0,
  }));
  const max = Math.max(...rows.flatMap((row) => [row.spent, row.sold]), 1);

  return (
    <div className={adminUi.card}>
      <p className={adminUi.cardTitle}>Ventas vs. gastos por mes</p>
      <div className="mt-2 flex gap-4 text-xs text-neutral-600">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-menta ring-1 ring-petroleo/20" />Ventas</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-red-400" />Gastos</span>
      </div>
      <div className="mt-4 flex h-44 items-end gap-3 rounded-2xl bg-celeste/40 p-3 pt-5">
        {rows.map((row) => (
          <div key={row.month} className="flex h-full flex-1 flex-col items-center justify-end">
            <div className="flex h-full w-full items-end justify-center gap-1">
              <div
                className="w-1/2 max-w-6 rounded-t-md bg-menta ring-1 ring-petroleo/15"
                style={{ height: `${row.sold ? Math.max(3, (row.sold / max) * 100) : 0}%` }}
                title={`Ventas ${monthLabel(row.month)}: ${formatCentsAsPesos(row.sold)}`}
              />
              <div
                className="w-1/2 max-w-6 rounded-t-md bg-red-400"
                style={{ height: `${row.spent ? Math.max(3, (row.spent / max) * 100) : 0}%` }}
                title={`Gastos ${monthLabel(row.month)}: ${formatCentsAsPesos(row.spent)}`}
              />
            </div>
            <span className="mt-2 text-[11px] font-medium capitalize text-neutral-600">{monthLabel(row.month)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CategoryChart({ expenses }: { expenses: ExpenseRow[] }) {
  const total = expenses.reduce((sum, e) => sum + totalOf(e), 0);
  const rows = EXPENSE_CATEGORIES.map((category) => ({
    ...category,
    cents: expenses.filter((e) => e.category === category.id).reduce((sum, e) => sum + totalOf(e), 0),
  }))
    .filter((row) => row.cents > 0)
    .sort((a, b) => b.cents - a.cents);

  return (
    <div className={adminUi.card}>
      <p className={adminUi.cardTitle}>Gastos por categoría</p>
      <p className={adminUi.cardSubtitle}>Total histórico</p>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-neutral-500">Sin gastos cargados.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map((row) => {
            const pct = (row.cents / total) * 100;
            return (
              <li key={row.id}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-petroleo">{row.label}</span>
                  <span className="tabular-nums text-neutral-600">
                    {formatCentsAsPesos(row.cents)} · {Math.round(pct)}%
                  </span>
                </div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-neutral-100">
                  <div className="h-full rounded-full bg-violeta" style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function ConceptCosts({ expenses }: { expenses: ExpenseRow[] }) {
  const rows = useMemo(() => {
    const byConcept = new Map<string, { concept: string; units: number; cents: number }>();
    for (const expense of expenses) {
      const key = expense.concept.trim().toLowerCase();
      const row = byConcept.get(key) ?? { concept: expense.concept, units: 0, cents: 0 };
      row.units += expense.quantity;
      row.cents += totalOf(expense);
      byConcept.set(key, row);
    }
    return [...byConcept.values()].sort((a, b) => b.cents - a.cents);
  }, [expenses]);

  if (rows.length === 0) return null;

  return (
    <div className={adminUi.card}>
      <p className={adminUi.cardTitle}>¿Cuánto nos salió cada cosa?</p>
      <p className={adminUi.cardSubtitle}>Agrupado por concepto, con el costo promedio por unidad</p>
      <div className={cn(adminUi.tableWrap, "mt-4")}>
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className={adminUi.tableHead}>
            <tr>
              <th className="px-4 py-3 font-medium">Concepto</th>
              <th className="px-4 py-3 text-right font-medium">Unidades</th>
              <th className="px-4 py-3 text-right font-medium">Total</th>
              <th className="px-4 py-3 text-right font-medium">Por unidad</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {rows.map((row) => (
              <tr key={row.concept} className={adminUi.tableRow}>
                <td className="px-4 py-3">{row.concept}</td>
                <td className="px-4 py-3 text-right tabular-nums">{row.units.toLocaleString("es-AR")}</td>
                <td className="px-4 py-3 text-right font-medium tabular-nums">{formatCentsAsPesos(row.cents)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatCentsAsPesos(Math.round(row.cents / row.units))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminExpensesPanel() {
  const [data, setData] = useState<ExpensesResponse | null>(null);
  const [form, setForm] = useState<ExpenseForm>(emptyExpenseForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toEdit, setToEdit] = useState<ExpenseRow | null>(null);
  const [toDelete, setToDelete] = useState<ExpenseRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/expenses");
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "No se pudieron cargar los gastos.");
        return;
      }
      setData(body);
    } catch {
      setError("Error de conexión");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const first = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(first);
  }, [load]);

  const expenses = useMemo(() => data?.expenses ?? [], [data]);
  const concepts = useMemo(() => [...new Set(expenses.map((e) => e.concept))], [expenses]);
  const totalCents = expenses.reduce((sum, e) => sum + totalOf(e), 0);
  const monthKey = todayIsoDate().slice(0, 7);
  const monthCents = expenses.filter((e) => e.spent_on.startsWith(monthKey)).reduce((sum, e) => sum + totalOf(e), 0);
  const balanceCents = (data?.salesTotalCents ?? 0) - totalCents;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, quantity: Number(form.quantity) }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "No se pudo guardar el gasto");
        return;
      }
      setForm({ ...emptyExpenseForm(), spent_on: form.spent_on, category: form.category });
      await load();
    } catch {
      setError("Error de conexión");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    setError(null);
    const res = await fetch(`/api/admin/expenses/${toDelete.id}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) {
      setError("No se pudo borrar el gasto");
      setDeleting(false);
      return;
    }
    setToDelete(null);
    setDeleting(false);
    await load();
  }

  return (
    <div className="space-y-4">
      {data && (
        <div className="grid gap-4 sm:grid-cols-3">
          <AdminStatCard label="Gastado este mes" value={formatCentsAsPesos(monthCents)} accent="amber" icon={<Wallet className="h-5 w-5" />} />
          <AdminStatCard label="Total gastado" value={formatCentsAsPesos(totalCents)} sub={`${expenses.length} ${expenses.length === 1 ? "gasto" : "gastos"}`} accent="red" icon={<TrendingDown className="h-5 w-5" />} />
          <AdminStatCard
            label="Balance (ventas − gastos)"
            value={`${balanceCents < 0 ? "−" : ""}${formatCentsAsPesos(Math.abs(balanceCents))}`}
            sub={`Ventas: ${formatCentsAsPesos(data.salesTotalCents)}`}
            accent={balanceCents >= 0 ? "green" : "red"}
            icon={<Scale className="h-5 w-5" />}
          />
        </div>
      )}

      <form onSubmit={handleSubmit} className={adminUi.card}>
        <h2 className={adminUi.sectionTitle}>Cargar gasto</h2>
        <div className="mt-4">
          <ExpenseFields form={form} onChange={setForm} concepts={concepts} idPrefix="new-expense" />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">
            Total de este gasto: <strong className="text-lg font-medium tabular-nums">{expenseFormTotal(form)}</strong>
          </p>
          <button type="submit" disabled={saving} className={adminUi.primaryBtn}>
            <Plus className="h-4 w-4" aria-hidden />
            {saving ? "Guardando…" : "Agregar gasto"}
          </button>
        </div>
        {error && <p role="alert" className={`mt-3 ${adminUi.alertError}`}>{error}</p>}
      </form>

      {loading ? (
        <AdminLoading />
      ) : expenses.length === 0 ? (
        <AdminEmptyState>Todavía no hay gastos cargados.</AdminEmptyState>
      ) : (
        <>
          <div className="grid gap-4 xl:grid-cols-2">
            <MonthlyChart expenses={expenses} sales={data?.salesByMonth ?? []} />
            <CategoryChart expenses={expenses} />
          </div>

          <ConceptCosts expenses={expenses} />

          <div className={adminUi.tableWrap}>
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className={adminUi.tableHead}>
                <tr>
                  {["Fecha", "Concepto", "Categoría", "Proveedor", "Costo", "Cant.", "Total", ""].map((h, i) => (
                    <th key={i} className="px-4 py-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {expenses.map((expense) => (
                  <tr key={expense.id} className={adminUi.tableRow}>
                    <td className="px-4 py-3 text-xs text-neutral-500">{formatDay(expense.spent_on)}</td>
                    <td className="px-4 py-3">
                      {expense.concept}
                      {expense.note && <span className="block text-xs text-neutral-500">{expense.note}</span>}
                    </td>
                    <td className="px-4 py-3 text-xs">{expenseCategoryLabel(expense.category)}</td>
                    <td className="px-4 py-3 text-xs text-neutral-600">{expense.supplier ?? "—"}</td>
                    <td className="px-4 py-3 tabular-nums">{formatCentsAsPesos(expense.unit_cost_cents)}</td>
                    <td className="px-4 py-3 tabular-nums">{expense.quantity}</td>
                    <td className="px-4 py-3 font-medium tabular-nums">{formatCentsAsPesos(totalOf(expense))}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setToEdit(expense)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-petroleo hover:bg-celeste"
                          aria-label={`Editar gasto ${expense.concept}`}
                        >
                          <Pencil className="h-4 w-4" aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => setToDelete(expense)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-red-700 hover:bg-red-50"
                          aria-label={`Borrar gasto ${expense.concept}`}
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
        </>
      )}

      {toEdit && (
        <AdminExpenseEditDialog
          key={toEdit.id}
          expense={toEdit}
          concepts={concepts}
          onClose={() => setToEdit(null)}
          onSaved={() => void load()}
        />
      )}
      <AdminConfirmDialog
        open={toDelete != null}
        title="¿Borrar este gasto?"
        description={
          toDelete ? (
            <>
              Se va a eliminar <strong>{toDelete.concept}</strong> ({formatCentsAsPesos(totalOf(toDelete))}). Esta acción no se puede deshacer.
            </>
          ) : null
        }
        confirmLabel="Borrar gasto"
        cancelLabel="Cancelar"
        destructive
        loading={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => {
          if (!deleting) setToDelete(null);
        }}
      />
    </div>
  );
}
