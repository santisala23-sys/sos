import { isExpenseCategory, type ExpenseCategory } from "@/lib/admin/expense-categories";
import { pesosInputToCents } from "@/lib/store/store-pricing";

const MAX_UNIT_COST_CENTS = 100_000_000_000;

export type ExpenseInput = {
  concept: string;
  category: ExpenseCategory;
  supplier: string | null;
  unitCostCents: number;
  quantity: number;
  spentOn: string;
  note: string;
};

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function parseExpenseBody(
  body: Record<string, unknown> | null,
): { ok: true; data: ExpenseInput } | { ok: false; error: string } {
  const concept = text(body?.concept);
  if (!concept || concept.length > 160) {
    return { ok: false, error: "Cargá el concepto (hasta 160 caracteres)" };
  }
  if (!isExpenseCategory(body?.category)) {
    return { ok: false, error: "Elegí una categoría" };
  }
  const supplier = text(body?.supplier);
  if (supplier.length > 120) {
    return { ok: false, error: "El proveedor admite hasta 120 caracteres" };
  }
  const unitCostCents = pesosInputToCents(text(body?.cost_pesos));
  if (unitCostCents == null || unitCostCents > MAX_UNIT_COST_CENTS) {
    return { ok: false, error: "Costo inválido" };
  }
  const quantity = Number(body?.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000) {
    return { ok: false, error: "La cantidad tiene que ser un número entero entre 1 y 100.000" };
  }
  const spentOn = text(body?.spent_on);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(spentOn) || Number.isNaN(Date.parse(spentOn))) {
    return { ok: false, error: "Fecha inválida" };
  }
  const note = text(body?.note);
  if (note.length > 500) {
    return { ok: false, error: "La nota admite hasta 500 caracteres" };
  }
  return {
    ok: true,
    data: {
      concept,
      category: body?.category as ExpenseCategory,
      supplier: supplier || null,
      unitCostCents,
      quantity,
      spentOn,
      note,
    },
  };
}
