import { readFileSync } from "node:fs";
import { otherTutor, petProfile, tutor, tutorPush } from "../fixtures.mjs";

const today = () => new Date().toISOString().slice(0, 10);
const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export default async function petHealth(ctx) {
  const t = await tutor(ctx);
  const o = await otherTutor(ctx);
  const pet = await petProfile(ctx);
  const push = await tutorPush(ctx);
  const base = `/api/qr-profiles/${pet.id}`;

  await ctx.check("Libreta sanitaria abre para el dueño", async () => {
    ctx.expectStatus(await t.client.get(`/dashboard/perfiles/${pet.id}/libreta`), 200, "página");
    const res = await t.client.get(`${base}/medical-records`);
    ctx.expectStatus(res, 200, "API");
    ctx.expect(Array.isArray(res.json.visits), JSON.stringify(res.json).slice(0, 200));
  }, { severity: "high" });

  await ctx.check("Raza y fecha de nacimiento se editan; fecha futura se rechaza", async () => {
    ctx.expectStatus(await t.client.patch(base, { pet_breed: "Caniche", pet_birth_date: "2019-03-01" }), 200, "editar");
    ctx.expectStatus(await t.client.patch(base, { pet_birth_date: inDays(30) }), 400, "fecha futura");
  }, { severity: "medium" });

  await ctx.check("Peso: alta válida y rechazo de 0 kg y 500 kg", async () => {
    ctx.expectStatus(await t.client.post(`${base}/weight-entries`, { weight_kg: 12.5, notes: "control QA" }), 201, "12.5 kg");
    ctx.expectStatus(await t.client.post(`${base}/weight-entries`, { weight_kg: 0 }), 400, "0 kg");
    ctx.expectStatus(await t.client.post(`${base}/weight-entries`, { weight_kg: 500 }), 400, "500 kg");
    const list = await t.client.get(`${base}/weight-entries`);
    ctx.expect(list.json.entries.some((e) => Number(e.weight_kg) === 12.5), "no aparece el peso");
  }, { severity: "medium" });

  await ctx.check("Visita cargada por el tutor se guarda; datos inválidos se rechazan", async () => {
    ctx.expectStatus(await t.client.post(`${base}/medical-records`, { visit_date: today(), summary: "Control anual QA", tags: ["control"] }), 201, "visita");
    ctx.expectStatus(await t.client.post(`${base}/medical-records`, { visit_date: "03/11/2026", summary: "Control" }), 400, "fecha mal formada");
    ctx.expectStatus(await t.client.post(`${base}/medical-records`, { visit_date: today(), summary: "x" }), 400, "resumen corto");
  }, { severity: "high" });

  let itemId = null;
  await ctx.check("Vacunas y desparasitaciones: alta, edición y baja", async () => {
    const created = await t.client.post(`${base}/preventive`, { kind: "vaccine", name: "Antirrábica QA", last_applied_at: today(), next_due_at: inDays(1) });
    ctx.expectStatus(created, 201, "alta");
    itemId = created.json.item.id;
    ctx.expectStatus(await t.client.post(`${base}/preventive`, { kind: "otra", name: "x" }), 400, "tipo inválido");
    ctx.expectStatus(await t.client.patch(`${base}/preventive/${itemId}`, { name: "Antirrábica QA (refuerzo)" }), 200, "edición");
  }, { severity: "high" });

  const itemOf = async (id) =>
    (await t.client.get(`${base}/medical-records`)).json.preventive.find((i) => i.id === id);
  const dates = (item) => item.doses.map((d) => d.applied_at).join();

  await ctx.check("Historial de dosis: cada aplicación se guarda sin pisar la anterior", async () => {
    const created = await t.client.post(`${base}/preventive`, { kind: "vaccine", name: "Quíntuple QA", last_applied_at: inDays(-400), next_due_at: inDays(-35) });
    ctx.expectStatus(created, 201, "alta");
    const id = created.json.item.id;
    const url = `${base}/preventive/${id}/doses`;
    const applied = await t.client.post(url, { applied_at: today(), next_due_at: inDays(365) });
    ctx.expectStatus(applied, 201, "marcar aplicada");
    ctx.expect(dates(applied.json.item) === `${today()},${inDays(-400)}`, dates(applied.json.item));
    ctx.expect(applied.json.item.last_applied_at === today() && applied.json.item.next_due_at === inDays(365), JSON.stringify(applied.json.item));

    const old = await t.client.post(url, { applied_at: inDays(-765), next_due_at: inDays(-400) });
    ctx.expectStatus(old, 201, "dosis vieja");
    ctx.expect(old.json.item.next_due_at === inDays(365) && old.json.item.doses.length === 3, "una dosis vieja cambió la próxima");
    ctx.expect((await t.client.post(url, { applied_at: today() })).json.item.doses.length === 3, "duplicó la misma fecha");

    const renamed = await t.client.patch(`${base}/preventive/${id}`, { name: "Quíntuple", last_applied_at: today(), next_due_at: inDays(200) });
    ctx.expect(renamed.json.item.doses.length === 3, "editar el nombre agregó una dosis");

    const [latest] = (await itemOf(id)).doses;
    const removed = await t.client.del(`${url}/${latest.id}`);
    ctx.expectStatus(removed, 200, "quitar dosis");
    ctx.expect(removed.json.item.last_applied_at === inDays(-400), `última=${removed.json.item.last_applied_at}`);

    ctx.expectStatus(await t.client.post(url, { applied_at: inDays(10) }), 400, "fecha futura");
    ctx.expectStatus(await t.client.post(url, { applied_at: "2026-02-31" }), 400, "fecha inexistente");
    ctx.expectStatus(await t.client.post(url, { applied_at: today(), next_due_at: inDays(-1) }), 400, "próxima anterior");
    ctx.expectStatus(await o.client.post(url, { applied_at: today() }), 404, "otra cuenta agrega");
    ctx.expectStatus(await o.client.del(`${url}/${removed.json.item.doses[0].id}`), 404, "otra cuenta quita");

    ctx.expectStatus(await t.client.del(`${base}/preventive/${id}`), 200, "borrar ítem");
    const [{ n }] = await ctx.sql("SELECT count(*)::int AS n FROM pet_preventive_doses WHERE item_id = $1", [id]);
    ctx.expect(n === 0, `quedaron ${n} dosis`);
  }, { severity: "high" });

  await ctx.check("Lo cargado antes del historial pasa a ser la primera dosis (migración 045)", async () => {
    const [row] = await ctx.sql("INSERT INTO pet_preventive_items (pet_id, kind, name, last_applied_at) VALUES ($1, 'vaccine', 'Vieja QA', '2024-05-01') RETURNING id", [pet.id]);
    const migration = readFileSync(new URL("../../../db/migrations/045_preventive_doses.sql", import.meta.url), "utf8");
    const backfill = migration.slice(migration.indexOf("INSERT INTO pet_preventive_doses"));
    await ctx.sql(backfill);
    await ctx.sql(backfill);
    ctx.expect(dates(await itemOf(row.id)) === "2024-05-01", JSON.stringify(await itemOf(row.id)));
    await t.client.del(`${base}/preventive/${row.id}`);
  }, { severity: "high" });

  await ctx.check("Otra cuenta no accede a la libreta ajena", async () => {
    ctx.expectStatus(await o.client.get(`${base}/medical-records`), [403, 404], "leer visitas");
    ctx.expectStatus(await o.client.post(`${base}/weight-entries`, { weight_kg: 5 }), [403, 404], "cargar peso");
    ctx.expectStatus(await o.client.post(`${base}/preventive`, { kind: "vaccine", name: "x" }), [403, 404], "cargar vacuna");
    ctx.expectStatus(await o.client.post(`${base}/vet-token`, {}), [403, 404], "generar QR vet");
  }, { severity: "critical" });

  let vet = null;
  await ctx.check("QR para veterinario: genera un enlace de 24 h", async () => {
    const res = await t.client.post(`${base}/vet-token`, {});
    ctx.expectStatus(res, 200);
    vet = res.json;
    const hours = (new Date(vet.expires_at) - Date.now()) / 3600000;
    ctx.expect(hours > 23 && hours <= 24.1, `vence en ${hours.toFixed(1)} h`);
    ctx.expectStatus(await ctx.client().get(`/vet-view/${vet.token}`), 200, "página vet");
    ctx.expectStatus(await ctx.client().get(`/api/vet-view/${vet.token}`), 200, "API vet");
  }, { severity: "critical" });

  await ctx.check("El veterinario debe identificarse con nombre y matrícula", async () => {
    ctx.expectStatus(await ctx.client().post(`/api/vet-view/${vet.token}/records`, { visit_date: today(), summary: "Consulta" }), 400);
  }, { severity: "high" });

  await ctx.check("Visita cargada por el veterinario avisa al tutor por push", async () => {
    const before = await ctx.pushCount(push);
    const res = await ctx.client().post(`/api/vet-view/${vet.token}/records`, {
      visit_date: today(), summary: "Vacunación y control QA", vet_name: "Dra. QA", vet_license: "MP 1234", weight_kg: 13,
    });
    ctx.expectStatus(res, 201);
    const payload = await ctx.waitPush(push, (x) => /visita|veterin/i.test(x.title + x.body), { after: before });
    return { note: `«${payload.title}» — «${payload.body}»` };
  }, { severity: "high" });

  await ctx.check("Adjunto HTML subido por el veterinario no se sirve como página", async () => {
    const html = Buffer.from("<html><body><script>document.title='xss-qa'</script></body></html>").toString("base64");
    const res = await ctx.client().post(`/api/vet-view/${vet.token}/records`, {
      visit_date: today(), summary: "Adjunto QA", vet_name: "Dra. QA", vet_license: "MP 1234",
      attachments: [{ filename: "informe.html", mime: "text/html", data: html }],
    });
    if (res.status !== 201) return { note: `rechazado con ${res.status}` };
    const list = await t.client.get(`${base}/medical-records`);
    const visit = list.json.visits.find((v) => v.summary === "Adjunto QA");
    const att = visit?.attachments?.[0];
    ctx.expect(att?.id, `no encuentro el adjunto en la visita: ${JSON.stringify(visit).slice(0, 200)}`);
    const file = await t.client.get(`${base}/visit-attachments/${att.id}`);
    const type = file.headers.get("content-type") ?? "";
    const disposition = file.headers.get("content-disposition") ?? "";
    const csp = file.headers.get("content-security-policy") ?? "";
    const rendersInline = type.includes("text/html") && !disposition.includes("attachment");
    if (rendersInline) {
      ctx.finding({
        severity: "high",
        title: "XSS almacenado vía adjunto de visita veterinaria",
        detail: `Quien tenga el link de veterinario (24 h, sin cuenta) puede subir un adjunto text/html. El tutor lo abre desde ${base}/visit-attachments/:id y se sirve como ${type} inline desde sosme.com.ar${csp ? ` (CSP: ${csp.slice(0, 80)}…)` : " sin CSP"}. Validar MIME (pdf/jpg/png/webp), forzar Content-Disposition: attachment y X-Content-Type-Options: nosniff en las rutas de adjuntos.`,
      });
      ctx.expect(false, `se sirve como ${type} inline`);
    }
    return { note: `Content-Type ${type}; Content-Disposition ${disposition || "(ninguno)"}` };
  }, { severity: "high" });

  await ctx.check("Adjunto PNG del veterinario: el tutor lo descarga y otra cuenta no", async () => {
    const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
    const res = await ctx.client().post(`/api/vet-view/${vet.token}/records`, {
      visit_date: today(), summary: "Radiografía QA", vet_name: "Dra. QA", vet_license: "MP 1234",
      attachments: [{ filename: "placa.png", mime: "image/png", data: png }],
    });
    ctx.expectStatus(res, 201, "subir");
    const list = await t.client.get(`${base}/medical-records`);
    const att = list.json.visits.find((v) => v.summary === "Radiografía QA")?.attachments?.[0];
    ctx.expect(att?.id, "no encuentro el adjunto");
    const file = await t.client.get(`${base}/visit-attachments/${att.id}`);
    ctx.expectStatus(file, 200, "descargar");
    ctx.expect((file.headers.get("content-type") ?? "").startsWith("image/png"), `content-type ${file.headers.get("content-type")}`);
    ctx.expectStatus(await o.client.get(`${base}/visit-attachments/${att.id}`), [403, 404], "otra cuenta");
    ctx.expectStatus(await ctx.client().get(`/api/vet-view/${vet.token}/attachments/${att.id}`), 200, "el vet lo ve con su enlace");
  }, { severity: "high" });

  await ctx.check("Veterinario puede cargar vacunas con el mismo enlace", async () => {
    const res = await ctx.client().post(`/api/vet-view/${vet.token}/preventive`, { kind: "deworming", name: "Antiparasitario QA", last_applied_at: today() });
    ctx.expectStatus(res, [200, 201]);
  }, { severity: "medium" });

  await ctx.check("Si el veterinario actualiza una vacuna, queda en el historial", async () => {
    const created = await t.client.post(`${base}/preventive`, { kind: "vaccine", name: "Rabia QA", last_applied_at: inDays(-365), next_due_at: today() });
    const id = created.json.item.id;
    ctx.expectStatus(await ctx.client().post(`/api/vet-view/${vet.token}/preventive`, { id, name: "Rabia QA", last_applied_at: today(), next_due_at: inDays(365) }), 200);
    const item = await itemOf(id);
    ctx.expect(item.doses.length === 2 && item.doses[0].source === "vet", JSON.stringify(item.doses));
  }, { severity: "high" });

  await ctx.check("El veterinario carga varias aplicaciones junto con la visita", async () => {
    const url = `/api/vet-view/${vet.token}/records`;
    const visit = { visit_date: today(), summary: "Refuerzos QA", vet_name: "Dra. QA", vet_license: "MP 1234" };
    const bad = await ctx.client().post(url, { ...visit, summary: "No debe guardarse", applications: [{ kind: "vaccine", name: "X", next_due_at: today() }] });
    ctx.expectStatus(bad, 400, "próxima fecha igual a la aplicación");
    const before = (await t.client.get(`${base}/medical-records`)).json;
    ctx.expect(!before.visits.some((v) => v.summary === "No debe guardarse"), "guardó la visita igual");
    const existing = before.preventive.find((i) => i.name === "Rabia QA");
    const res = await ctx.client().post(url, { ...visit, applications: [
      { id: existing.id, kind: existing.kind, name: existing.name, next_due_at: inDays(200) },
      { kind: "vaccine", name: "Nueva por vet QA", next_due_at: inDays(365) },
      { id: "00000000-0000-4000-8000-000000000000", kind: "vaccine", name: "Ajena QA" },
    ] });
    ctx.expectStatus(res, 201);
    ctx.expect(JSON.stringify(res.json.calendar_failed) === '["Ajena QA"]', JSON.stringify(res.json.calendar_failed));
    const after = (await t.client.get(`${base}/medical-records`)).json.preventive;
    ctx.expect(after.find((i) => i.id === existing.id).next_due_at === inDays(200), "no actualizó la próxima");
    ctx.expect(after.find((i) => i.name === "Nueva por vet QA")?.doses[0]?.source === "vet", "no creó la nueva");
  });

  await ctx.check("El peso que carga el veterinario hoy queda como el último", async () => {
    await t.client.post(`${base}/weight-entries`, { weight_kg: 10 });
    const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
    ctx.expectStatus(await ctx.client().post(`/api/vet-view/${vet.token}/records`, { visit_date: hoy, summary: "Pesaje QA", vet_name: "Dra. QA", vet_license: "MP 1234", weight_kg: 14.5 }), 201);
    const { entries } = (await t.client.get(`${base}/weight-entries`)).json;
    // Otras pruebas fechan visitas en UTC: solo importa el orden entre estos dos.
    const at = (kg) => entries.findIndex((e) => e.weight_kg === kg);
    ctx.expect(at(14.5) >= 0 && at(14.5) < at(10), JSON.stringify(entries.slice(0, 4)));
  });

  await ctx.check("El veterinario programa la próxima visita con su motivo", async () => {
    const url = `/api/vet-view/${vet.token}/records`;
    const visit = { visit_date: today(), summary: "Cita QA", vet_name: "Dra. QA", vet_license: "MP 1234" };
    ctx.expectStatus(await ctx.client().post(url, { ...visit, next_visit: { reason: "", date: inDays(10) } }), 400, "sin motivo");
    ctx.expectStatus(await ctx.client().post(url, { ...visit, next_visit: { reason: "Sacar puntos", date: today() } }), 400, "fecha no futura");
    ctx.expectStatus(await ctx.client().post(url, { ...visit, next_visit: { reason: "Sacar puntos QA", date: inDays(10) } }), 201);
    const find = async () => (await t.client.get(`${base}/medical-records`)).json.preventive.filter((i) => i.name === "Sacar puntos QA");
    const [item] = await find();
    ctx.expect(item?.kind === "checkup" && item.next_due_at === inDays(10) && !item.last_applied_at && item.doses.length === 0, JSON.stringify(item));
    ctx.expectStatus(await ctx.client().post(url, { ...visit, next_visit: { id: item.id, reason: "Sacar puntos QA", date: inDays(20) } }), 201);
    const again = await find();
    ctx.expect(again.length === 1 && again[0].next_due_at === inDays(20), JSON.stringify(again));
  });

  await ctx.check("Enlace de veterinario vencido o inventado no funciona", async () => {
    ctx.expectStatus(await ctx.client().get(`/api/vet-view/00000000-0000-4000-8000-000000000000`), 404, "token inventado");
    await ctx.sql("UPDATE vet_access_tokens SET expires_at = NOW() - interval '1 minute' WHERE token::text = $1", [vet.token]);
    ctx.expectStatus(await ctx.client().get(`/api/vet-view/${vet.token}`), 404, "token vencido");
    ctx.expectStatus(await ctx.client().post(`/api/vet-view/${vet.token}/records`, { visit_date: today(), summary: "Tarde", vet_name: "Dra. QA", vet_license: "MP 1" }), [403, 404, 410], "cargar con token vencido");
  }, { severity: "critical" });

  await ctx.check("El PDF clínico viejo responde 410 (retirado)", async () => {
    ctx.expectStatus(await t.client.get(`${base}/clinical-pdf`), 410);
  }, { severity: "low" });

  await ctx.check("Borrar un ítem preventivo", async () => {
    ctx.expectStatus(await t.client.del(`${base}/preventive/${itemId}`), 200);
  }, { severity: "low" });
}
