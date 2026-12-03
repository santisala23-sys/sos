import { admin, tutor } from "../fixtures.mjs";

export default async function supportSuite(ctx) {
  const a = await admin(ctx);
  const t = await tutor(ctx);
  let ticketNumber = null;
  let ticketId = null;

  await ctx.check("Reportes: sin sesión o con datos inválidos se rechazan", async () => {
    const anon = await ctx.client().post("/api/tickets", { category: "qr", message: "No me llega la alerta del QR" });
    ctx.expectStatus(anon, 401, "sin sesión");
    ctx.expectStatus(await t.client.post("/api/tickets", { category: "qr", message: "corto" }), 400, "mensaje corto");
    ctx.expectStatus(await t.client.post("/api/tickets", { message: "x".repeat(2001) }), 400, "mensaje largo");
  }, { severity: "high" });

  await ctx.check("Reportes: el tutor manda un problema y llega al panel de admin", async () => {
    const res = await t.client.post("/api/tickets", {
      category: "alertas",
      message: "No me llega la alerta del QR de prueba",
      phone: "+54 9 11 5555-0000",
      page: "/dashboard",
    });
    ctx.expectStatus(res, 201);
    ticketNumber = res.json.number;
    const list = await a.client.get("/api/admin/tickets?status=nuevo");
    const found = list.json.tickets.find((x) => x.ticket_number === ticketNumber);
    ctx.expect(found?.email === t.email && found.category === "alertas", JSON.stringify(found));
    ctx.expect(list.json.counts.nuevo >= 1, JSON.stringify(list.json.counts));
    ticketId = found.id;
  }, { severity: "critical" });

  await ctx.check("Reportes: el admin cambia estado y nota; un tutor no puede", async () => {
    ctx.expectStatus(await t.client.patch(`/api/admin/tickets/${ticketId}`, { status: "resuelto" }), 403, "tutor");
    ctx.expectStatus(await a.client.patch(`/api/admin/tickets/${ticketId}`, { status: "otro" }), 400, "estado inválido");
    ctx.expectStatus(await a.client.patch(`/api/admin/tickets/${ticketId}`, { status: "resuelto", admin_note: "Listo" }), 200);
    const list = await a.client.get("/api/admin/tickets?status=resuelto");
    const found = list.json.tickets.find((x) => x.id === ticketId);
    ctx.expect(found?.admin_note === "Listo", JSON.stringify(found));
  }, { severity: "high" });

  await ctx.check("Reportes: se limita la cantidad por cuenta", async () => {
    let last = null;
    for (let i = 0; i < 6; i++) {
      last = await t.client.post("/api/tickets", { message: `Reporte repetido de prueba ${i}` });
      if (last.status === 429) break;
    }
    ctx.expectStatus(last, 429);
  }, { severity: "medium" });

  await ctx.check("Ventas: el admin carga, ve los totales y borra", async () => {
    const before = (await a.client.get("/api/admin/sales")).json.summary;
    const res = await a.client.post("/api/admin/sales", { customer_name: "Cliente QA", product_name: "Chapita", price_pesos: "24.000,50", quantity: 3 });
    ctx.expectStatus(res, 201);
    const after = (await a.client.get("/api/admin/sales")).json;
    const sale = after.sales.find((x) => x.id === res.json.id);
    ctx.expect(sale?.unit_price_cents === 2400050 && sale.quantity === 3, JSON.stringify(sale));
    ctx.expect(after.summary.total_cents - before.total_cents === 7200150, JSON.stringify(after.summary));
    ctx.expect(after.summary.month_cents - before.month_cents === 7200150, JSON.stringify(after.summary));
    ctx.expectStatus(await a.client.del(`/api/admin/sales/${res.json.id}`), 200, "borrar");
    ctx.expectStatus(await a.client.del(`/api/admin/sales/${res.json.id}`), 404, "borrar dos veces");
  }, { severity: "high" });

  await ctx.check("Ventas: datos inválidos y usuarios comunes se rechazan", async () => {
    const base = { customer_name: "x", product_name: "y", price_pesos: "100", quantity: 1 };
    for (const bad of [{ customer_name: "" }, { product_name: "" }, { price_pesos: "abc" }, { quantity: 0 }, { quantity: 1.5 }]) {
      ctx.expectStatus(await a.client.post("/api/admin/sales", { ...base, ...bad }), 400, JSON.stringify(bad));
    }
    ctx.expectStatus(await t.client.post("/api/admin/sales", base), 403, "tutor");
  }, { severity: "high" });
}
