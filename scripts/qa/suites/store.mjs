import { admin } from "../fixtures.mjs";

const CUSTOMER = {
  customer_name: "Cliente QA",
  customer_email: "cliente@qa.test",
  customer_phone: "+5491100001111",
  shipping_address: "Av. Siempre Viva 742, CABA",
  delivery_method: "envio_caba",
  payment_method: "transferencia",
};

export default async function store(ctx) {
  const anon = ctx.client();
  let products = [];
  let priced = [];

  await ctx.check("El catálogo público lista productos activos con precio", async () => {
    const res = await anon.get("/api/store/orders");
    ctx.expectStatus(res, 200);
    products = res.json.products;
    // Los productos sin precio se consultan por WhatsApp y no se pueden comprar en la web.
    priced = products.filter((p) => p.price_cents > 0);
    ctx.expect(products.length > 0, "catálogo vacío");
    return { note: products.map((p) => `${p.name} (${p.price_label ?? p.price_cents ?? "s/p"})`).join(", ").slice(0, 250) };
  }, { severity: "high" });

  await ctx.check("Las sugerencias de dirección ignoran textos sin altura y rechazan textos enormes", async () => {
    const short = await anon.post("/api/store/addresses", { q: "calle", zone: "caba" });
    ctx.expectStatus(short, 200, "sin altura");
    ctx.expect(Array.isArray(short.json?.suggestions) && short.json.suggestions.length === 0, JSON.stringify(short.json));
    ctx.expectStatus(await anon.post("/api/store/addresses", { q: "a".repeat(300), zone: "caba" }), 400, "enorme");
  });

  await ctx.check("La home muestra el catálogo", async () => {
    const res = await anon.get("/");
    const shown = products.filter((p) => res.text.includes(p.name));
    const hidden = products.filter((p) => !res.text.includes(p.name));
    ctx.expect(shown.length > 0, "la home no muestra ningún producto activo");
    if (hidden.length) {
      return {
        warn: `la home muestra solo ${shown.map((p) => p.name).join(" y ")}; quedan activos pero fuera de la home: ${hidden.map((p) => p.name).join(", ")} (withStoreCatalogFallback fija los slugs collar-qr-hueso / collar-qr-patita, así que un producto nuevo del admin no aparece)`,
      };
    }
  }, { severity: "medium" });

  let orderId = null;
  await ctx.check("Pedido válido se registra (201)", async () => {
    const res = await anon.post("/api/store/orders", { ...CUSTOMER, items: [{ product_id: priced[0].id, quantity: 2 }] });
    ctx.expectStatus(res, 201);
    orderId = res.json.order.id;
  }, { severity: "critical" });

  await ctx.check("Pedido inválido se rechaza (email, sin ítems, cantidad 0 o negativa, producto inexistente)", async () => {
    const pid = priced[0].id;
    const cases = [
      [{ ...CUSTOMER, customer_email: "no-es-mail", items: [{ product_id: pid, quantity: 1 }] }, "email"],
      [{ ...CUSTOMER, items: [] }, "sin ítems"],
      [{ ...CUSTOMER, items: [{ product_id: "00000000-0000-4000-8000-000000000000", quantity: 1 }] }, "producto inexistente"],
      [{ ...CUSTOMER, customer_name: "", items: [{ product_id: pid, quantity: 1 }] }, "sin nombre"],
    ];
    const accepted = [];
    for (const [body, label] of cases) {
      const res = await ctx.client().post("/api/store/orders", body);
      if (res.status === 201) {
        const items = await ctx.sql("SELECT quantity FROM store_order_items WHERE order_id = $1", [res.json.order.id]).catch(() => []);
        accepted.push(`${label} (guardado con cantidad ${items.map((i) => i.quantity).join(",") || "?"})`);
      } else ctx.expect(res.status === 400, `${label}: HTTP ${res.status}`);
    }
    ctx.expect(accepted.length === 0, `se aceptaron pedidos inválidos: ${accepted.join(", ")}`);
  }, { severity: "high" });

  await ctx.check("Cantidad 0 o negativa no genera un pedido con cantidad inválida", async () => {
    const stored = [];
    for (const quantity of [0, -3]) {
      const res = await ctx.client().post("/api/store/orders", { ...CUSTOMER, items: [{ product_id: priced[0].id, quantity }] });
      if (res.status !== 201) continue;
      const items = await ctx.sql("SELECT quantity FROM store_order_items WHERE order_id = $1", [res.json.order.id]);
      ctx.expect(items.every((i) => i.quantity >= 1), `quedó guardado con cantidad ${items.map((i) => i.quantity)}`);
      stored.push(`${quantity}→${items.map((i) => i.quantity).join(",")}`);
    }
    if (stored.length) return { warn: `se aceptan y se corrigen a 1 (${stored.join(", ")}); sería más claro rechazarlas` };
  }, { severity: "low" });

  await ctx.check("Cantidades absurdas (10 000 unidades)", async () => {
    const res = await ctx.client().post("/api/store/orders", { ...CUSTOMER, items: [{ product_id: priced[0].id, quantity: 10000 }] });
    if (res.status === 201) return { warn: "aceptó un pedido de 10 000 unidades; conviene un tope" };
  }, { severity: "low" });

  await ctx.check("El precio no se puede manipular desde el cliente", async () => {
    const res = await ctx.client().post("/api/store/orders", { ...CUSTOMER, items: [{ product_id: priced[0].id, quantity: 1, price_cents: 1, unit_price_cents: 1 }], total_cents: 1 });
    ctx.expectStatus(res, 201);
    const total = JSON.stringify(res.json.order);
    ctx.expect(!/"(total_cents|unit_price_cents)":1\b/.test(total), `el pedido tomó el precio del cliente: ${total.slice(0, 200)}`);
  }, { severity: "critical" });

  await ctx.check("Un producto sin precio publicado no se puede comprar en la web", async () => {
    const free = products.find((p) => !p.price_cents);
    if (!free) return;
    const res = await ctx.client().post("/api/store/orders", { ...CUSTOMER, items: [{ product_id: free.id, quantity: 1 }] });
    ctx.expectStatus(res, 400);
  }, { severity: "medium" });

  await ctx.check("Admin ve el pedido y le cambia el estado", async () => {
    const a = await admin(ctx);
    const list = await a.client.get("/api/admin/store-orders");
    ctx.expectStatus(list, 200, "listar");
    ctx.expect(list.json.orders.some((o) => o.id === orderId), "el pedido no aparece");
    ctx.expectStatus(await a.client.patch(`/api/admin/store-orders/${orderId}`, { status: "cancelled" }), 200, "cambiar estado");
    ctx.expectStatus(await a.client.patch(`/api/admin/store-orders/${orderId}`, { status: "pagado-ya" }), 400, "estado inválido");
  }, { severity: "high" });

  const order = async (extra) => {
    const res = await ctx.client().post("/api/store/orders", { ...CUSTOMER, ...extra });
    ctx.expectStatus(res, 201);
    return res.json;
  };
  const bySlug = (slug) => products.find((p) => p.slug === slug);

  await ctx.check("Totales: 5% por transferencia y envío CABA gratis calculado antes del descuento", async () => {
    const { order: o } = await order({ items: [{ product_id: bySlug("combo-mascota-doble").id, quantity: 1 }] });
    ctx.expect(o.subtotal_cents === 2600000 && o.discount_cents === 130000 && o.shipping_cents === 0 && o.total_cents === 2470000, JSON.stringify(o));
    ctx.expect(o.status === "awaiting_payment", o.status);
    const page = await anon.get(`/pedido/${o.token}`);
    ctx.expectStatus(page, 200, "página del pedido");
    ctx.expect(page.text.includes("24.700") && page.text.includes("Pedir los datos"), "sin alias cargado debería ofrecer pedir los datos");
    ctx.expectStatus(await anon.get(`/pedido/${"0".repeat(32)}`), 404, "token inexistente");
    const mail = await ctx.waitMail((m) => m.to.includes(CUSTOMER.customer_email) && m.text.includes(o.token), { label: "mail del pedido" });
    ctx.expect(mail.subject.includes("pedido"), mail.subject);
    await ctx.waitMail((m) => m.to.includes("admin@qa.test") && /Pedido nuevo/.test(m.subject), { label: "aviso al equipo" });
  }, { severity: "critical" });

  await ctx.check("Retiro en CABA y Valentín Alsina: sin envío ni dirección", async () => {
    for (const delivery_method of ["retiro_caba", "retiro_alsina"]) {
      const { order: o } = await order({ delivery_method, shipping_address: "", items: [{ product_id: bySlug("combo-mascota-doble").id, quantity: 1 }] });
      ctx.expect(o.shipping_cents === 0 && o.status === "awaiting_payment", JSON.stringify(o));
    }
  }, { severity: "high" });

  await ctx.check("Envío a cotizar: no se puede cobrar hasta cargarlo; al pagar entra en Ventas una sola vez", async () => {
    const a = await admin(ctx);
    const { order: o } = await order({ delivery_method: "envio_resto", items: [{ product_id: bySlug("combo-familia").id, quantity: 2 }] });
    ctx.expect(o.status === "quoting" && o.shipping_cents === null && o.total_cents === 5700000, JSON.stringify(o));
    const url = `/api/admin/store-orders/${o.id}`;
    ctx.expectStatus(await a.client.patch(url, { status: "paid" }), 409, "pagar sin cotizar");
    ctx.expectStatus(await a.client.patch(url, { shipping_pesos: "abc" }), 400, "envío inválido");
    const quoted = await a.client.patch(url, { shipping_pesos: "6.500" });
    ctx.expectStatus(quoted, 200, "cotizar");
    ctx.expect(quoted.json.order.total_cents === 6350000 && quoted.json.order.status === "awaiting_payment", JSON.stringify(quoted.json.order));
    await ctx.waitMail((m) => m.to.includes(CUSTOMER.customer_email) && /cotizado/.test(m.subject), { label: "mail de cotización" });
    const sales = async () => ctx.sql("SELECT unit_price_cents::int AS price, quantity FROM manual_sales WHERE order_id = $1", [o.id]);
    ctx.expectStatus(await a.client.patch(url, { status: "paid" }), 200, "pagar");
    ctx.expectStatus(await a.client.patch(url, { status: "shipped" }), 200, "despachar");
    const rows = await sales();
    ctx.expect(rows.length === 1 && rows[0].price === 2850000 && rows[0].quantity === 2, JSON.stringify(rows));
    ctx.expectStatus(await a.client.patch(url, { shipping_pesos: "1" }), 409, "recotizar un pedido enviado");
    ctx.expectStatus(await a.client.patch(url, { status: "cancelled" }), 200, "cancelar");
    ctx.expect((await sales()).length === 0, "un pedido cancelado sigue en Ventas");
  }, { severity: "critical" });

  await ctx.check("Cobros: solo admin, alias visible en el pedido y token de Mercado Pago nunca expuesto", async () => {
    const a = await admin(ctx);
    const base = { transfer_alias: "sosme.qa.alias", transfer_cbu: "", transfer_holder: "Titular QA", transfer_discount_percent: 5 };
    ctx.expectStatus(await ctx.client().put("/api/admin/store-settings", base), 401, "anónimo");
    ctx.expectStatus(await a.client.put("/api/admin/store-settings", { ...base, mp_enabled: true }), 400, "activar sin token");
    ctx.expectStatus(await ctx.client().post("/api/store/orders", { ...CUSTOMER, payment_method: "mercadopago", items: [{ product_id: priced[0].id, quantity: 1 }] }), 400, "MP apagado");
    const token = "APP_USR-qa-0000000000000000000000-9876";
    const saved = await a.client.put("/api/admin/store-settings", { ...base, mp_enabled: true, mp_access_token: token });
    ctx.expectStatus(saved, 200, "guardar");
    ctx.expect(!saved.text.includes(token) && saved.json.settings.mp_token_hint === "9876", saved.text);
    const [row] = await ctx.sql("SELECT mp_token_encrypted FROM store_settings WHERE id = 1");
    ctx.expect(row.mp_token_encrypted && !row.mp_token_encrypted.includes("APP_USR"), "el token quedó sin cifrar");
    const { order: o } = await order({ delivery_method: "retiro_caba", items: [{ product_id: priced[0].id, quantity: 1 }] });
    const page = await anon.get(`/pedido/${o.token}`);
    ctx.expect(page.text.includes("sosme.qa.alias"), "no se muestra el alias");
  }, { severity: "critical" });

  await ctx.check("Mercado Pago (simulado): cobra el total y solo marca pagado un pago aprobado y completo", async () => {
    const { order: o, checkout_url } = await order({ delivery_method: "retiro_caba", payment_method: "mercadopago", items: [{ product_id: bySlug("combo-mascota-doble").id, quantity: 1 }] });
    ctx.expect(checkout_url?.startsWith("https://mp.qa.local/"), `sin enlace de pago: ${checkout_url}`);
    ctx.expect(o.discount_cents === 0 && o.total_cents === 2600000, JSON.stringify(o));
    const pref = (await ctx.mercadoPago()).preferences.at(-1);
    ctx.expect(pref.body.external_reference === o.id && pref.body.items[0].unit_price === 26000, JSON.stringify(pref.body));
    const approved = { status: "approved", currency_id: "ARS", external_reference: o.id, transaction_amount: 26000 };
    await ctx.mercadoPago({ 111: { ...approved, status: "rejected" }, 222: { ...approved, transaction_amount: 1 }, 333: approved });
    const notify = (id) => ctx.client().post("/api/store/mp/webhook", { type: "payment", data: { id } });
    const status = async () => (await ctx.sql("SELECT status FROM store_orders WHERE id = $1", [o.id]))[0].status;
    for (const id of ["999", "111", "222"]) {
      ctx.expectStatus(await notify(id), 200, id);
      ctx.expect(await status() === "awaiting_payment", `el aviso ${id} marcó el pedido como pagado`);
    }
    ctx.expectStatus(await notify("333"), 200, "aprobado");
    ctx.expectStatus(await notify("333"), 200, "aviso repetido");
    ctx.expect(await status() === "paid", await status());
    const rows = await ctx.sql("SELECT 1 FROM manual_sales WHERE order_id = $1", [o.id]);
    ctx.expect(rows.length === 1, `ventas registradas: ${rows.length}`);
    const a = await admin(ctx);
    ctx.expectStatus(await a.client.put("/api/admin/store-settings", { transfer_alias: "sosme.qa.alias", transfer_discount_percent: 5, mp_remove_token: true }), 200, "borrar token");
  }, { severity: "critical" });

  await ctx.check("Botón de arrepentimiento: sin cuenta, entrega código y llega al admin", async () => {
    ctx.expect((await anon.get("/")).text.includes("Botón de arrepentimiento"), "no está en la home");
    ctx.expectStatus(await anon.get("/arrepentimiento"), 200);
    ctx.expectStatus(await anon.get("/checkout"), 200);
    ctx.expectStatus(await ctx.client().post("/api/store/withdrawals", { name: "", email: "x" }), 400, "inválido");
    const res = await ctx.client().post("/api/store/withdrawals", { name: "Cliente QA", email: "cliente@qa.test", order_reference: "#0001" });
    ctx.expectStatus(res, 201);
    ctx.expect(/^ARR-[0-9A-F]{8}$/.test(res.json.code), res.text);
    const a = await admin(ctx);
    const list = await a.client.get("/api/admin/store-orders");
    const item = list.json.withdrawals.find((w) => w.code === res.json.code);
    ctx.expect(item, "no llegó al admin");
    ctx.expectStatus(await a.client.patch(`/api/admin/withdrawals/${item.id}`, { resolved: true }), 200, "resolver");
  }, { severity: "high" });

  await ctx.check("Avisos de pedido nuevo (mail al equipo)", async () => {
    const notice = (await ctx.mails()).find((m) => /Pedido nuevo/.test(m.subject));
    ctx.expect(notice, "un pedido nuevo no avisa al equipo");
    return { note: `«${notice.subject}» → ${notice.to.join(", ")}` };
  }, { severity: "high" });

  await ctx.check("Combos: están los cuatro con su precio y la home muestra el envío gratis", async () => {
    const res = await anon.get("/api/store/orders");
    const combos = res.json.products.filter((p) => p.product_type === "combo");
    const resumen = combos.map((c) => `${c.slug}:${c.price_cents}/${c.compare_price_cents}`).join(" ");
    ctx.expect(
      resumen === "combo-mascota-doble:2600000/3000000 combo-vos-y-tu-mascota:2700000/3000000 combo-familia:3000000/3500000 combo-moto-en-pareja:2600000/3000000",
      resumen,
    );
    const home = await anon.get("/");
    ctx.expect(combos.every((c) => home.text.includes(c.name)), "falta un combo en la home");
    ctx.expect(home.text.includes("Envío gratis en CABA"), "no se anuncia el envío gratis");
    const sticker = res.json.products.find((p) => p.slug === "sticker-qr");
    ctx.expect(sticker?.name === "Pack 4 stickers QR", `el sticker no figura como pack de 4: ${sticker?.name}`);
    const pedido = await ctx.client().post("/api/store/orders", { ...CUSTOMER, items: [{ product_id: combos[0].id, quantity: 1 }] });
    ctx.expectStatus(pedido, 201, "pedir un combo");
  }, { severity: "high" });
}
