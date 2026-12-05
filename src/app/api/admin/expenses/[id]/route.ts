import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { parseExpenseBody } from "@/lib/admin/parse-expense-body";
import { deleteExpense, updateExpense } from "@/lib/db/queries-expenses";
import { isUuid } from "@/lib/utils/uuid";

function invalidId() {
  return NextResponse.json({ error: "ID inválido" }, { status: 400 });
}

export const PATCH = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request, context) => {
  const id = (await context.params)?.id;
  if (!id || !isUuid(id)) return invalidId();

  const body = await request.json().catch(() => null);
  const parsed = parseExpenseBody(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const expense = await updateExpense(id, parsed.data);
  if (!expense) return NextResponse.json({ error: "Gasto no encontrado" }, { status: 404 });
  return NextResponse.json({ expense });
});

export const DELETE = withApi({ requireAdmin: true, rateLimit: "admin" }, async (_request, context) => {
  const id = (await context.params)?.id;
  if (!id || !isUuid(id)) return invalidId();
  if (!(await deleteExpense(id))) {
    return NextResponse.json({ error: "Gasto no encontrado" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
});
