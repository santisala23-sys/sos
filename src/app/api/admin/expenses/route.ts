import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { parseExpenseBody } from "@/lib/admin/parse-expense-body";
import { createExpense, listExpenses, listSalesByMonth } from "@/lib/db/queries-expenses";
import { getSalesSummary } from "@/lib/db/queries-sales";

export const GET = withApi({ requireAdmin: true, rateLimit: "admin" }, async () => {
  const [expenses, salesByMonth, salesSummary] = await Promise.all([
    listExpenses(),
    listSalesByMonth(),
    getSalesSummary(),
  ]);
  return NextResponse.json({ expenses, salesByMonth, salesTotalCents: salesSummary.total_cents });
});

export const POST = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request, _context, meta) => {
  const body = await request.json().catch(() => null);
  const parsed = parseExpenseBody(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const id = await createExpense(parsed.data, meta.userId);
  return NextResponse.json({ id }, { status: 201 });
});
