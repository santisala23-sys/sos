import type { ExpenseInput } from "@/lib/admin/parse-expense-body";
import { getSql } from "@/lib/db/index";
import { ensureDeferredMigrations } from "@/lib/db/ensure-schema";

export type ExpenseRow = {
  id: string;
  concept: string;
  category: string;
  supplier: string | null;
  unit_cost_cents: number;
  quantity: number;
  /** YYYY-MM-DD */
  spent_on: string;
  note: string;
  created_at: string;
};

export type MonthlyTotal = { month: string; total_cents: number };

const EXPENSE_COLUMNS = `
  id, concept, category, supplier, unit_cost_cents, quantity,
  to_char(spent_on, 'YYYY-MM-DD') AS spent_on, note, created_at
`;

function mapExpense(row: Record<string, unknown>): ExpenseRow {
  return {
    ...(row as unknown as ExpenseRow),
    unit_cost_cents: Number(row.unit_cost_cents),
    quantity: Number(row.quantity),
  };
}

export async function listExpenses(limit = 2000): Promise<ExpenseRow[]> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT ${sql.unsafe(EXPENSE_COLUMNS)}
    FROM expenses
    ORDER BY spent_on DESC, created_at DESC
    LIMIT ${limit}
  `;
  return (rows as Record<string, unknown>[]).map(mapExpense);
}

/** Ventas por mes (zona Argentina) para comparar contra los gastos. */
export async function listSalesByMonth(months = 12): Promise<MonthlyTotal[]> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      to_char(date_trunc('month', created_at AT TIME ZONE 'America/Argentina/Buenos_Aires'), 'YYYY-MM') AS month,
      SUM(unit_price_cents * quantity)::float8 AS total_cents
    FROM manual_sales
    WHERE created_at >= (
      date_trunc('month', NOW() AT TIME ZONE 'America/Argentina/Buenos_Aires')
        - make_interval(months => ${months - 1})
    ) AT TIME ZONE 'America/Argentina/Buenos_Aires'
    GROUP BY 1
    ORDER BY 1
  `;
  return (rows as { month: string; total_cents: number }[]).map((row) => ({
    month: row.month,
    total_cents: Number(row.total_cents),
  }));
}

export async function createExpense(input: ExpenseInput, createdBy: string | null): Promise<string> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO expenses (concept, category, supplier, unit_cost_cents, quantity, spent_on, note, created_by)
    VALUES (
      ${input.concept}, ${input.category}, ${input.supplier}, ${input.unitCostCents},
      ${input.quantity}, ${input.spentOn}, ${input.note}, ${createdBy}
    )
    RETURNING id
  `;
  return (rows[0] as { id: string }).id;
}

export async function updateExpense(id: string, input: ExpenseInput): Promise<ExpenseRow | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    UPDATE expenses
    SET
      concept = ${input.concept},
      category = ${input.category},
      supplier = ${input.supplier},
      unit_cost_cents = ${input.unitCostCents},
      quantity = ${input.quantity},
      spent_on = ${input.spentOn},
      note = ${input.note}
    WHERE id = ${id}
    RETURNING ${sql.unsafe(EXPENSE_COLUMNS)}
  `;
  return rows[0] ? mapExpense(rows[0] as Record<string, unknown>) : null;
}

export async function deleteExpense(id: string): Promise<boolean> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`DELETE FROM expenses WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}
