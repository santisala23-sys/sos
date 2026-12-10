import { admin, tutor } from "../fixtures.mjs";
import { createClient } from "../lib.mjs";

const tokenOf = (link) => link.split("/v/")[1];

export default async function sellersSuite(ctx) {
  const a = await admin(ctx);
  const t = await tutor(ctx);
  const seller = () => createClient(ctx.baseUrl ?? `http://localhost:3100`, { label: "vendedor" });

  await ctx.check("Vendedores: solo el admin invita y ve vendedores", async () => {
    ctx.expectStatus(await t.client.get("/api/admin/sellers"), 403);
    ctx.expectStatus(await t.client.post("/api/admin/sellers", { name: "X" }), 403);
    ctx.expectStatus(await t.client.post("/api/admin/content-requests", {}), 403);
    ctx.expectStatus(await createClient("http://localhost:3100").get("/api/admin/sellers"), 401);
  }, { severity: "critical" });

  let cata, link;
  await ctx.check("Invitar: crea el cupón desde el nombre y devuelve el link personal", async () => {
    ctx.expectStatus(await a.client.post("/api/admin/sellers", { name: "  " }), 400, "sin nombre");
    const res = await a.client.post("/api/admin/sellers", { name: "Cata Pérez" });
    ctx.expectStatus(res, 201);
    cata = res.json.seller;
    link = res.json.link;
    ctx.expect(cata.coupon_code === "CATAPEREZ", `cupón=${cata.coupon_code}`);
    ctx.expect(!("access_token_hash" in cata) && !JSON.stringify(res.json).includes("hash"), "filtra el hash del link");
    ctx.expect(/\/v\/[A-Za-z0-9_-]{20,}$/.test(link), link);
    ctx.expectStatus(await a.client.post("/api/admin/sellers", { name: "Otra", coupon: "cataperez" }), 409, "cupón repetido");
    ctx.expectStatus(await a.client.post("/api/admin/sellers", { name: "Otra", coupon: "a b" }), 400, "cupón inválido");
  }, { severity: "high" });

  const s = createClient("http://localhost:3100", { label: "vendedor" });
  await ctx.check("Link personal: deja entrar, sin link no se ve el panel y un link falso no sirve", async () => {
    const anon = createClient("http://localhost:3100");
    ctx.expect((await anon.get("/vendedor")).location?.includes("/vendedor/sin-acceso"), "sin sesión debe ir a sin-acceso");
    const fake = await anon.get("/v/" + "x".repeat(32));
    ctx.expect(fake.location?.includes("/vendedor/sin-acceso"), "link falso");
    const ok = await s.get(`/v/${tokenOf(link)}`);
    ctx.expect(ok.status >= 300 && ok.status < 400 && ok.location?.endsWith("/vendedor"), `status=${ok.status} loc=${ok.location}`);
    const home = await s.get("/vendedor");
    ctx.expectStatus(home, 200);
    ctx.expect(home.text.includes("Cata Pérez") && !home.text.includes("CATAPEREZ"), "falta el saludo o todavía muestra el cupón");
  }, { severity: "critical" });

  let requestId;
  await ctx.check("Pedido: se crea con cortes, valida y le llega al vendedor", async () => {
    const body = {
      title: "Mostrá el collar", intro: "Es cortito", kind: "video", suggestedDate: "2026-12-20",
      steps: [
        { title: "Mostrá el collar a la cámara", instruction: "Dura 5 segundos" },
        { title: "Decí tu nombre", instruction: "", example: "https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/view" },
      ],
      sellerIds: [cata.id],
    };
    ctx.expectStatus(await a.client.post("/api/admin/content-requests", { ...body, steps: [] }), 400, "sin cortes");
    ctx.expectStatus(await a.client.post("/api/admin/content-requests", { ...body, sellerIds: [] }), 400, "sin vendedores");
    ctx.expectStatus(await a.client.post("/api/admin/content-requests", { ...body, steps: [{ title: "x", example: "no es drive!" }] }), 400, "ejemplo inválido");
    const res = await a.client.post("/api/admin/content-requests", body);
    ctx.expectStatus(res, 201);
    requestId = res.json.id;
    const home = await s.get("/vendedor");
    ctx.expect(home.text.includes("Mostrá el collar") && home.text.includes("2 cortes cortitos"), "no aparece el pedido");
  }, { severity: "high" });

  let sellerRequest;
  await ctx.check("Subida: abre sesión en Drive, confirma el archivo y lo guarda en el corte", async () => {
    const list = await a.client.get("/api/admin/content-requests");
    const request = list.json.requests.find((r) => r.id === requestId);
    sellerRequest = request.assignments[0];
    const stepId = request.steps[0].id;
    const base = { sellerRequestId: sellerRequest.id, stepId };

    ctx.expectStatus(await createClient("http://localhost:3100").post("/api/vendedor/subida/iniciar", { ...base, mime: "video/mp4", size: 10 }), 401, "sin sesión");
    ctx.expectStatus(await s.post("/api/vendedor/subida/iniciar", { ...base, mime: "image/jpeg", size: 10 }), 400, "foto en pedido de video");
    ctx.expectStatus(await s.post("/api/vendedor/subida/iniciar", { ...base, mime: "video/mp4", size: 9e9 }), 413, "muy pesado");
    ctx.expectStatus(await t.client.post("/api/vendedor/subida/iniciar", { ...base, mime: "video/mp4", size: 10 }), 401, "un tutor no es vendedor");

    const start = await s.post("/api/vendedor/subida/iniciar", { ...base, mime: "video/mp4", size: 5 });
    ctx.expectStatus(start, 200);
    const put = await fetch(start.json.uploadUrl, { method: "PUT", body: "hello", headers: { "content-type": "video/mp4" } });
    const { id: fileId } = await put.json();
    ctx.expectStatus(await s.post("/api/vendedor/subida/terminar", { ...base, fileId: "noexiste123456" }), 422, "archivo que no está en Drive");
    ctx.expectStatus(await s.post("/api/vendedor/subida/terminar", { ...base, fileId }), 200);
    const drive = await (await fetch("http://127.0.0.1:5499/qa/drive")).json();
    ctx.expect(drive.shared.includes(fileId), "no se compartió el archivo");

    const after = (await a.client.get("/api/admin/content-requests")).json.requests.find((r) => r.id === requestId);
    ctx.expect(after.assignments[0].uploads.length === 1 && after.assignments[0].status === "todo", JSON.stringify(after.assignments[0]));
  }, { severity: "critical" });

  await ctx.check("Otro vendedor no puede subir ni tocar el pedido ajeno", async () => {
    const other = (await a.client.post("/api/admin/sellers", { name: "Otro Vendedor" })).json;
    const o = createClient("http://localhost:3100");
    await o.get(`/v/${tokenOf(other.link)}`);
    const request = (await a.client.get("/api/admin/content-requests")).json.requests.find((r) => r.id === requestId);
    ctx.expectStatus(await o.post("/api/vendedor/subida/iniciar", { sellerRequestId: sellerRequest.id, stepId: request.steps[0].id, mime: "video/mp4", size: 5 }), 404);
    ctx.expectStatus(await o.post(`/api/vendedor/pedidos/${sellerRequest.id}/terminar`, {}), 404);
    ctx.expectStatus(await o.post(`/api/vendedor/pedidos/${sellerRequest.id}/publicado`, {}), 409);
    ctx.expect(!(await o.get(`/vendedor/pedido/${sellerRequest.id}`)).text?.includes("Mostrá el collar a la cámara"), "ve el pedido ajeno");
  }, { severity: "critical" });

  await ctx.check("Flujo: terminar → revisar → pedir repetir → aprobar → publicada", async () => {
    ctx.expectStatus(await s.post(`/api/vendedor/pedidos/${sellerRequest.id}/publicado`, {}), 409, "no se publica antes de estar lista");
    ctx.expectStatus(await s.post(`/api/vendedor/pedidos/${sellerRequest.id}/terminar`, {}), 200);
    const status = async () => (await a.client.get("/api/admin/content-requests")).json.requests.find((r) => r.id === requestId).assignments[0];
    ctx.expect((await status()).status === "uploaded", "debería quedar subido");
    ctx.expectStatus(await a.client.patch(`/api/admin/seller-requests/${sellerRequest.id}`, { status: "redo" }), 400, "repetir exige una nota");
    ctx.expectStatus(await a.client.patch(`/api/admin/seller-requests/${sellerRequest.id}`, { status: "redo", note: "Hacelo con más luz" }), 200);
    ctx.expect((await s.get("/vendedor")).text.includes("Hacelo con más luz"), "el vendedor no ve la nota");
    ctx.expectStatus(await s.post(`/api/vendedor/pedidos/${sellerRequest.id}/terminar`, {}), 200, "reenvía");
    ctx.expectStatus(await a.client.patch(`/api/admin/seller-requests/${sellerRequest.id}`, { status: "ready" }), 400, "aprobar exige la pieza lista");
    ctx.expectStatus(await s.get(`/api/vendedor/pedidos/${sellerRequest.id}/pieza`), 404, "la pieza no se ve antes de aprobar");
    ctx.expectStatus(await a.client.patch(`/api/admin/seller-requests/${sellerRequest.id}`, {
      status: "ready",
      finalLink: "https://drive.google.com/file/d/1FinalPieceAbCdEf/view",
      caption: "Mirá esto 💜 Usá mi cupón CATAPEREZ",
    }), 200);
    ctx.expect((await status()).note === "", "la nota vieja debería borrarse");
    const screen = await s.get(`/vendedor/pedido/${sellerRequest.id}`);
    ctx.expect(screen.text.includes("Compartir") && screen.text.includes("Usá mi cupón CATAPEREZ"), "falta Compartir o el texto");
    const piece = await s.get(`/api/vendedor/pedidos/${sellerRequest.id}/pieza`);
    ctx.expect(piece.status === 200 && piece.headers.get("content-type") === "video/mp4", `pieza ${piece.status}`);
    const part = await s.get(`/api/vendedor/pedidos/${sellerRequest.id}/pieza`, { headers: { range: "bytes=2-5" } });
    ctx.expect(part.status === 206 && part.headers.get("content-range")?.startsWith("bytes 2-5/"), `range ${part.status}`);
    ctx.expectStatus(await createClient("http://localhost:3100").get(`/api/vendedor/pedidos/${sellerRequest.id}/pieza`), 401, "sin sesión");
    ctx.expectStatus(await s.post(`/api/vendedor/pedidos/${sellerRequest.id}/publicado`, {}), 200);
    ctx.expect((await status()).status === "published", "debería quedar publicada");
  }, { severity: "high" });

  await ctx.check("Link nuevo y pausa: la sesión anterior deja de servir", async () => {
    const fresh = await a.client.patch(`/api/admin/sellers/${cata.id}`, { newLink: true });
    ctx.expectStatus(fresh, 200);
    ctx.expect(fresh.json.link && fresh.json.link !== link, "no devolvió link nuevo");
    ctx.expect((await s.get("/vendedor")).location?.includes("sin-acceso"), "la sesión vieja sigue entrando");
    const again = createClient("http://localhost:3100");
    ctx.expect((await again.get(`/v/${tokenOf(link)}`)).location?.includes("sin-acceso"), "el link viejo sigue sirviendo");
    ctx.expect((await again.get(`/v/${tokenOf(fresh.json.link)}`)).location?.endsWith("/vendedor"), "el link nuevo no entra");
    ctx.expectStatus(await a.client.patch(`/api/admin/sellers/${cata.id}`, { active: false }), 200);
    ctx.expect((await again.get("/vendedor")).location?.includes("sin-acceso"), "pausado igual entra");
  }, { severity: "critical" });

  // ---- Plan mensual automático ----
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
  const month = today.slice(0, 7);
  const plusDays = (n) => new Date(Date.parse(`${today}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
  const plan = (extra = {}) => ({
    mes: month,
    compartir: [
      { clave: "qa-hoy", fecha: today, titulo: "Placa de hoy", pieza: "qa-pieza-posteo", texto: "Usá mi cupón {cupon} 💜" },
      { clave: "qa-futuro", fecha: plusDays(3).startsWith(month) ? plusDays(3) : today, titulo: "Placa futura", pieza: "qa-pieza-posteo", texto: "x" },
    ],
    grabar: [{ clave: "qa-grabar", entrega: plusDays(10), titulo: "Grabá el collar", intro: "Cortito", pasos: [{ titulo: "Mostralo", ayuda: "5 segundos" }, { titulo: "Decí tu nombre" }] }],
    ...extra,
  });

  await ctx.check("Plan: solo el admin o la Mac con su clave lo cargan, y valida", async () => {
    ctx.expectStatus(await t.client.post("/api/admin/seller-plan", plan()), 401, "tutor");
    ctx.expectStatus(await createClient("http://localhost:3100").post("/api/admin/seller-plan", plan()), 401, "sin sesión");
    ctx.expectStatus(await createClient("http://localhost:3100").post("/api/admin/seller-plan", plan(), { headers: { authorization: "Bearer clave-falsa" } }), 401, "clave falsa");
    ctx.expectStatus(await a.client.post("/api/admin/seller-plan", { mes: "mal" }), 400, "sin mes");
    ctx.expectStatus(await a.client.post("/api/admin/seller-plan", plan({ compartir: [{ clave: "x", fecha: "2020-01-01", titulo: "t", pieza: "p" }] })), 400, "fecha de otro mes");
    ctx.expectStatus(await a.client.post("/api/admin/seller-plan", plan({ grabar: [{ clave: "g", entrega: today, titulo: "t", pasos: [] }] })), 400, "sin pasos");
  }, { severity: "critical" });

  let planSeller;
  await ctx.check("Plan: importa usando las placas de CM, avisa de las que faltan y asigna a los vendedores", async () => {
    await ctx.sql("INSERT INTO cm_pieces (id, month, data, media) VALUES ('qa-pieza-posteo', $1, '{}'::jsonb, $2::jsonb) ON CONFLICT (id) DO NOTHING", [
      month, JSON.stringify({ images: ["qaimagen00000001", "qaimagen00000002"], story: null, reel: null, tiktok: null }),
    ]);
    const body = plan();
    body.compartir.push({ clave: "qa-sin-pieza", fecha: today, titulo: "Sin pieza", pieza: "no-existe" });
    const res = await a.client.post("/api/admin/seller-plan", body);
    ctx.expectStatus(res, 200);
    ctx.expect(res.json.shares === 2 && res.json.records === 1, JSON.stringify(res.json));
    ctx.expect(res.json.warnings.length === 1 && res.json.warnings[0].includes("no-existe"), JSON.stringify(res.json.warnings));
    const again = await a.client.post("/api/admin/seller-plan", plan());
    ctx.expect(again.json.shares === 2, "reimportar debería actualizar, no duplicar");
    ctx.expect((await ctx.sql("SELECT 1 FROM seller_share_items")).length === 2, "se duplicaron las tareas");
    // Nada es automático: una vendedora nueva no recibe nada hasta que se vuelve a importar el plan.
    const late = (await a.client.post("/api/admin/sellers", { name: "Llegué Tarde" })).json;
    const before = await ctx.sql("SELECT 1 FROM seller_requests WHERE seller_id = $1", [late.seller.id]);
    ctx.expect(before.length === 0, "recibió pedidos sin importar el plan");
    ctx.expectStatus(await a.client.post("/api/admin/seller-plan", plan()), 200, "reimportar");
    planSeller = createClient("http://localhost:3100");
    await planSeller.get(`/v/${tokenOf(late.link)}`);
    const rows = await ctx.sql("SELECT 1 FROM seller_requests sr JOIN content_requests cr ON cr.id = sr.request_id WHERE cr.plan_key = 'qa-grabar' AND sr.seller_id = $1", [late.seller.id]);
    ctx.expect(rows.length === 1, "no recibió el pedido de grabar");
  }, { severity: "high" });

  await ctx.check("Calendario: hoy se comparte con su cupón; lo futuro no se abre; grabar tiene fecha", async () => {
    const home = (await planSeller.get("/vendedor")).text;
    ctx.expect(home.includes("Para compartir") && home.includes("Placa de hoy"), "falta lo de hoy");
    ctx.expect(home.includes("Para grabar") && home.includes("Grabá el collar") && home.includes("Entregalo antes del"), "falta lo de grabar con fecha");
    const items = await ctx.sql("SELECT id, title FROM seller_share_items ORDER BY title");
    const todayItem = items.find((i) => i.title === "Placa de hoy");
    const page = await planSeller.get(`/vendedor/compartir/${todayItem.id}`);
    ctx.expectStatus(page, 200);
    ctx.expect(page.text.includes("Usá mi cupón LLEGUETARDE"), "el cupón no se completó en el texto");
    ctx.expect((await planSeller.get("/vendedor/mes")).text.includes("Placa de hoy"), "no aparece en Mi mes");
    await ctx.sql("UPDATE seller_share_items SET day = day + 5 WHERE title = 'Placa futura'");
    const future = (await ctx.sql("SELECT id FROM seller_share_items WHERE title = 'Placa futura'"))[0];
    ctx.expectStatus(await planSeller.get(`/vendedor/compartir/${future.id}`), 404, "pantalla futura");
    ctx.expectStatus(await planSeller.get(`/api/vendedor/compartir/${future.id}/archivo/0`), 404, "archivo futuro");
    ctx.expectStatus(await planSeller.post(`/api/vendedor/compartir/${future.id}/hecho`, {}), 409, "marcar antes de tiempo");
  }, { severity: "critical" });

  await ctx.check("Calendario: la placa se baja por nuestro dominio y 'ya lo compartí' se guarda por vendedor", async () => {
    const todayItem = (await ctx.sql("SELECT id FROM seller_share_items WHERE title = 'Placa de hoy'"))[0];
    ctx.expectStatus(await createClient("http://localhost:3100").get(`/api/vendedor/compartir/${todayItem.id}/archivo/0`), 401, "sin sesión");
    ctx.expectStatus(await planSeller.get(`/api/vendedor/compartir/${todayItem.id}/archivo/9`), 404, "archivo inexistente");
    const file = await planSeller.get(`/api/vendedor/compartir/${todayItem.id}/archivo/1`);
    ctx.expect(file.status === 200 && file.headers.get("content-type") === "image/jpeg", `archivo ${file.status}`);
    ctx.expectStatus(await planSeller.post(`/api/vendedor/compartir/${todayItem.id}/hecho`, {}), 200);
    ctx.expect((await planSeller.get("/vendedor")).text.includes("Ya lo compartiste"), "la tarjeta no muestra que ya lo compartió");
    const rows = await ctx.sql("SELECT 1 FROM seller_share_done WHERE item_id = $1", [todayItem.id]);
    ctx.expect(rows.length === 1, "debería haber una marca");
    const overview = await a.client.get("/api/admin/seller-plan");
    ctx.expect(overview.json.items.find((i) => i.id === todayItem.id)?.done === 1, JSON.stringify(overview.json.items));
  }, { severity: "high" });

  await ctx.check("Plan: cada pedido va a su persona, y sacar las placas del plan las oculta", async () => {
    const jorge = (await a.client.post("/api/admin/sellers", { name: "Jorge" })).json.seller;
    const video = (para, clave) => ({ para, clave, entrega: plusDays(9), titulo: `Video de ${para}`, pasos: [{ titulo: "Decí tu frase" }] });
    const res = await a.client.post("/api/admin/seller-plan", { mes: month, compartir: [], grabar: [video("jorge", "qa-jorge"), video("Nadie", "qa-nadie")] });
    ctx.expectStatus(res, 200);
    ctx.expect(res.json.warnings.length === 1 && res.json.warnings[0].includes("Nadie"), JSON.stringify(res.json.warnings));
    const rows = await ctx.sql("SELECT cr.plan_key, sr.seller_id FROM seller_requests sr JOIN content_requests cr ON cr.id = sr.request_id WHERE cr.plan_key IN ('qa-jorge', 'qa-nadie')");
    ctx.expect(rows.length === 1 && rows[0].seller_id === jorge.id, JSON.stringify(rows));
    const old = await ctx.sql("SELECT 1 FROM seller_requests sr JOIN content_requests cr ON cr.id = sr.request_id WHERE cr.plan_key = 'qa-grabar' AND sr.seller_id = $1", [jorge.id]);
    ctx.expect(old.length === 0, "recibió pedidos de un plan anterior");
    ctx.expect((await ctx.sql("SELECT 1 FROM seller_share_items WHERE month = $1", [month])).length === 0, "quedaron placas fuera del plan");
  }, { severity: "high" });

  await ctx.check("Tomas para editar: solo la Mac con su clave, y solo lo aprobado", async () => {
    const anon = createClient("http://localhost:3100");
    ctx.expectStatus(await anon.get("/api/cm/vendedores"), 401, "sin clave");
    ctx.expectStatus(await anon.get("/api/cm/vendedores", { headers: { authorization: "Bearer cm_falsa" } }), 401, "clave falsa");
    ctx.expectStatus(await a.client.get("/api/cm/vendedores"), 401, "la sesión de admin no alcanza");
    const { token } = (await a.client.post("/api/admin/cm/token", {})).json;
    const auth = { headers: { authorization: `Bearer ${token}` } };
    const [row] = await ctx.sql("SELECT id FROM seller_requests ORDER BY created_at LIMIT 1");
    await ctx.sql("UPDATE seller_requests SET status = 'uploaded' WHERE id = $1", [row.id]);
    ctx.expect((await anon.get("/api/cm/vendedores", auth)).json.pedidos.length === 0, "entregó algo sin aprobar");
    ctx.expectStatus(await a.client.patch(`/api/admin/seller-requests/${row.id}`, { status: "editing" }), 200, "aprobar");
    const res = await anon.get("/api/cm/vendedores", auth);
    ctx.expect(res.json.pedidos.length === 1 && res.json.pedidos[0].id === row.id && res.json.pedidos[0].tomas.length > 0, JSON.stringify(res.json));
  }, { severity: "critical" });

  await ctx.check("Equipo: graba desde el admin, pasa solo a revisión, se repite un corte y se borra", async () => {
    const tomi = (await a.client.post("/api/admin/sellers", { name: "Tomi Equipo", team: true })).json.seller;
    ctx.expect(tomi.team === true, "no quedó en el equipo");
    const created = await a.client.post("/api/admin/content-requests", {
      title: "Video del equipo", kind: "video", sellerIds: [tomi.id], steps: [{ title: "Uno" }, { title: "Dos" }],
    });
    const find = async () => (await a.client.get("/api/admin/content-requests")).json.requests.find((r) => r.id === created.json.id);
    const request = await find();
    const item = request.assignments[0];
    ctx.expect(item.seller_team === true, "la lista no dice que es del equipo");
    const base = `/api/admin/seller-requests/${item.id}`;
    const upload = async (stepId) => {
      const start = await a.client.post(`${base}/subida/iniciar`, { stepId, mime: "video/mp4", size: 5 });
      ctx.expectStatus(start, 200);
      const put = await fetch(start.json.uploadUrl, { method: "PUT", body: "hello", headers: { "content-type": "video/mp4" } });
      ctx.expectStatus(await a.client.post(`${base}/subida/terminar`, { stepId, fileId: (await put.json()).id }), 200);
    };
    const [one, two] = request.steps.map((step) => step.id);
    ctx.expectStatus(await t.client.post(`${base}/subida/iniciar`, { stepId: one, mime: "video/mp4", size: 5 }), 403, "un tutor no sube");
    ctx.expectStatus(await t.client.del(base), 403, "un tutor no borra");
    await upload(one);
    ctx.expect((await find()).assignments[0].status === "todo", "con un corte de dos sigue por grabar");
    ctx.expectStatus(await a.client.patch(base, { status: "redo", stepId: two, note: "x" }), 404, "repetir un corte sin archivo");
    await upload(two);
    ctx.expect((await find()).assignments[0].status === "uploaded", "completo debería pasar a revisión");
    ctx.expectStatus(await a.client.patch(base, { status: "redo", stepId: two, note: "Con más luz" }), 200);
    let now = (await find()).assignments[0];
    ctx.expect(now.status === "redo" && now.note === "Corte 2: Con más luz", JSON.stringify(now));
    ctx.expect(now.uploads.find((u) => u.step_id === two).redo_note === "Con más luz", "no marcó el corte");
    await upload(two);
    now = (await find()).assignments[0];
    ctx.expect(now.status === "uploaded" && now.note === "" && now.uploads.every((u) => !u.redo_note), JSON.stringify(now));
    ctx.expectStatus(await a.client.patch(base, { status: "published" }), 404, "no se publica sin estar listo");
    ctx.expectStatus(await a.client.del(base), 200);
    ctx.expect((await find()) === undefined, "debería borrarse el pedido entero");
    ctx.expectStatus(await a.client.del(base), 404, "borrar dos veces");
  }, { severity: "high" });

  await ctx.check("Voz: un corte «Voz:» acepta audio y los demás no", async () => {
    const who = (await a.client.post("/api/admin/sellers", { name: "Voz Equipo", team: true })).json.seller;
    const { id } = (await a.client.post("/api/admin/content-requests", {
      title: "Voz", kind: "video", sellerIds: [who.id], steps: [{ title: "Voz: «Creá tu cuenta»" }, { title: "Mostralo" }],
    })).json;
    const request = (await a.client.get("/api/admin/content-requests")).json.requests.find((r) => r.id === id);
    const base = `/api/admin/seller-requests/${request.assignments[0].id}/subida/iniciar`;
    const [spoken, filmed] = request.steps.map((step) => step.id);
    ctx.expectStatus(await a.client.post(base, { stepId: spoken, mime: "audio/mp4", size: 5 }), 200);
    ctx.expectStatus(await a.client.post(base, { stepId: spoken, mime: "image/jpeg", size: 5 }), 400, "foto como voz");
    ctx.expectStatus(await a.client.post(base, { stepId: filmed, mime: "audio/mp4", size: 5 }), 400, "audio en un corte filmado");
  }, { severity: "high" });

  await ctx.check("Mac: carga una toma al panel solo con su clave, sin duplicar el video", async () => {
    const anon = createClient("http://localhost:3100");
    const who = (await a.client.post("/api/admin/sellers", { name: "Toma Mac", team: true })).json.seller;
    const body = { persona: "toma mac", guion: "tutorial-mascota", corte: 1, mime: "video/quicktime", size: 5 };
    ctx.expectStatus(await anon.post("/api/cm/vendedores/toma", body), 401, "sin clave");
    ctx.expectStatus(await a.client.post("/api/cm/vendedores/toma", body), 401, "la sesión de admin no alcanza");
    const { token } = (await a.client.post("/api/admin/cm/token", {})).json;
    const auth = { headers: { authorization: `Bearer ${token}` } };
    ctx.expectStatus(await anon.post("/api/cm/vendedores/toma", { ...body, persona: "Nadie" }, auth), 404);
    const start = await anon.post("/api/cm/vendedores/toma", body, auth);
    ctx.expectStatus(start, 200);
    const put = await fetch(start.json.uploadUrl, { method: "PUT", body: "hello", headers: { "content-type": "video/quicktime" } });
    const { sellerRequestId, stepId } = start.json;
    ctx.expectStatus(await anon.post("/api/cm/vendedores/toma", { accion: "terminar", sellerRequestId, stepId, fileId: (await put.json()).id }, auth), 200);
    const again = await anon.post("/api/cm/vendedores/toma", body, auth);
    ctx.expect(again.json.sellerRequestId === sellerRequestId, "duplicó el video");
    const mine = (await a.client.get("/api/admin/content-requests")).json.requests.flatMap((r) => r.assignments.filter((i) => i.seller_id === who.id));
    ctx.expect(mine.length === 1 && mine[0].uploads.length === 1 && mine[0].status === "todo", JSON.stringify(mine));
  }, { severity: "critical" });
}
