export const EXPENSE_CATEGORIES = [
  { id: "produccion", label: "Producción (llaveros, chapitas)" },
  { id: "insumos", label: "Insumos y materiales" },
  { id: "envios", label: "Envíos y logística" },
  { id: "publicidad", label: "Publicidad" },
  { id: "software", label: "Software y servicios" },
  { id: "otros", label: "Otros" },
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]["id"];

export function isExpenseCategory(value: unknown): value is ExpenseCategory {
  return EXPENSE_CATEGORIES.some((category) => category.id === value);
}

export function expenseCategoryLabel(id: string): string {
  return EXPENSE_CATEGORIES.find((category) => category.id === id)?.label ?? id;
}
