import { admin, tutor } from "../fixtures.mjs";

export default async function expensesSuite(ctx) {
  const a = await admin(ctx);
  const t = await tutor(ctx);

  await ctx.check("Gastos: un tutor común no puede ver ni cargar gastos", async () => {
    ctx.expectStatus(await t.client.get("/api/admin/expenses"), 403);
    ctx.expectStatus(await t.client.post("/api/admin/expenses", { concept: "x", category: "otros", cost_pesos: "1", quantity: 1 }), 403);
  }, { severity: "critical" });

  await ctx.check("Gastos: valida concepto, categoría y costo", async () => {
    ctx.expectStatus(await a.client.post("/api/admin/expenses", { concept: "", category: "otros", cost_pesos: "10", quantity: 1 }), 400, "sin concepto");
    ctx.expectStatus(await a.client.post("/api/admin/expenses", { concept: "x", category: "nada", cost_pesos: "10", quantity: 1 }), 400, "categoría");
    ctx.expectStatus(await a.client.post("/api/admin/expenses", { concept: "x", category: "otros", cost_pesos: "", quantity: 1 }), 400, "sin costo");
  }, { severity: "medium" });

  let id = null;
  await ctx.check("Gastos: cargar, listar, editar y borrar un gasto", async () => {
    const created = await a.client.post("/api/admin/expenses", {
      concept: "Llaveros QA",
      category: "produccion",
      supplier: "Taller QA",
      cost_pesos: "1500,50",
      quantity: 100,
      spent_on: "2026-11-20",
      note: "lote de prueba",
    });
    ctx.expectStatus(created, 201, "crear");
    id = created.json.id;

    const list = await a.client.get("/api/admin/expenses");
    ctx.expectStatus(list, 200, "listar");
    const row = list.json.expenses.find((e) => e.id === id);
    ctx.expect(row, "no aparece en la lista");
    ctx.expect(Number(row.unit_cost_cents) === 150050, `unit_cost_cents=${row.unit_cost_cents}`);
    ctx.expect(row.quantity === 100 && row.spent_on === "2026-11-20", JSON.stringify(row));
    ctx.expect(Array.isArray(list.json.salesByMonth), "falta salesByMonth");

    const patched = await a.client.patch(`/api/admin/expenses/${id}`, {
      concept: "Llaveros QA",
      category: "produccion",
      cost_pesos: "1400",
      quantity: 120,
      spent_on: "2026-11-21",
    });
    ctx.expectStatus(patched, 200, "editar");
    const after = (await a.client.get("/api/admin/expenses")).json.expenses.find((e) => e.id === id);
    ctx.expect(Number(after.unit_cost_cents) === 140000 && after.quantity === 120, JSON.stringify(after));

    ctx.expectStatus(await a.client.del(`/api/admin/expenses/${id}`), 200, "borrar");
    const gone = (await a.client.get("/api/admin/expenses")).json.expenses.some((e) => e.id === id);
    ctx.expect(!gone, "sigue en la lista");
    ctx.expectStatus(await a.client.del(`/api/admin/expenses/${id}`), 404, "borrar de nuevo");
  }, { severity: "high" });
}
