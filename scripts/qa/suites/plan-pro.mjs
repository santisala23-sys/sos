import { admin, activationCodes, PET_DATA, registerPush, scan } from "../fixtures.mjs";

const PERMS = { can_receive_alerts: true, can_view_profile: true, can_view_health_book: true };

export default async function planPro(ctx) {
  const owner = await ctx.createVerifiedUser({ email: "pro-duena@qa.test", fullName: "Dueña Pro" });
  const cos = [];
  for (const n of [1, 2, 3, 4]) cos.push(await ctx.createVerifiedUser({ email: `pro-co${n}@qa.test`, fullName: `Co ${n}` }));
  const [{ code }] = await activationCodes(ctx, "pet", 1);
  const claimed = await owner.client.rotateIp().post(`/api/activar/${code}`, { ...PET_DATA, beneficiary_name: "Pro QA" });
  const pet = claimed.json.profile;
  const base = `/api/qr-profiles/${pet.id}`;
  const own = async () => (await owner.client.get("/api/qr-profiles")).json.profiles.find((p) => p.id === pet.id);
  const age = (interval) => ctx.sql(`UPDATE qr_activations SET claimed_at = NOW() - INTERVAL '${interval}' WHERE profile_id = $1`, [pet.id]);
  const sharedIds = async (co) => (await co.client.get("/api/qr-profiles/shared-with-me")).json.profiles.map((p) => p.id);
  const secret = ctx.env.CRON_SECRET;
  let vetToken = null;
  const pushes = [];

  await ctx.check("Con Pro vigente: 3 co-tutores, libreta y enlace para el veterinario", async () => {
    for (const co of cos.slice(0, 3)) {
      ctx.expectStatus(await owner.client.post(`${base}/shares`, { email: co.email, permissions: PERMS }), 200, co.email);
    }
    for (const co of cos.slice(0, 3)) pushes.push((await registerPush(ctx, co)).sub);
    ctx.expectStatus(await owner.client.post(`${base}/weight-entries`, { weight_kg: 10 }), 201, "peso");
    const token = await owner.client.post(`${base}/vet-token`, {});
    ctx.expectStatus(token, 200, "token vet");
    vetToken = token.json.token;
    const profile = await own();
    ctx.expect(profile.pro_active === true && profile.pro_until, `pro_active=${profile.pro_active}`);
  }, { severity: "high" });

  await ctx.check("Sin renovar: siguen los 2 primeros co-tutores y el tercero queda en pausa", async () => {
    await age("13 months");
    ctx.expect((await own()).pro_active === false, "el Pro sigue vigente");
    ctx.expect((await sharedIds(cos[0])).includes(pet.id), "el 1º perdió el acceso");
    ctx.expect((await sharedIds(cos[1])).includes(pet.id), "el 2º perdió el acceso");
    ctx.expect(!(await sharedIds(cos[2])).includes(pet.id), "el 3º sigue viendo el perfil");
    ctx.expectStatus(await cos[2].client.get(base), 404, "el 3º abre el perfil");
    const list = (await owner.client.get(`${base}/shares`)).json;
    ctx.expect(list.maxShares === 2 && list.shares.length === 3, `max ${list.maxShares}, ${list.shares.length} accesos`);
    ctx.expect(list.shares.filter((s) => s.paused).length === 1, "no marca el acceso en pausa");
  }, { severity: "critical" });

  await ctx.check("Sin renovar: la alerta llega a los 2 primeros y no al pausado, que tampoco ve el escaneo", async () => {
    const before = await Promise.all(pushes.map((s) => ctx.pushCount(s)));
    ctx.expectStatus(await ctx.client().post("/api/alerts/sos", { slug: pet.slug }), 200, "SOS");
    await ctx.waitPush(pushes[0], (x) => x.title.includes("SOS"), { after: before[0] });
    await ctx.waitPush(pushes[1], (x) => x.title.includes("SOS"), { after: before[1] });
    ctx.expect((await ctx.noPush(pushes[2], { after: before[2] })).length === 0, "el pausado recibió la alerta");
    const logs = (await cos[2].client.get("/api/scan-logs")).json.logs;
    ctx.expect(!logs.some((l) => l.profile_id === pet.id), "el pausado ve la actividad");
  }, { severity: "critical" });

  await ctx.check("Sin renovar: no se puede sumar un tutor más ni crear otra invitación", async () => {
    ctx.expectStatus(await owner.client.post(`${base}/shares`, { email: cos[3].email, permissions: PERMS }), 400, "sumar");
    ctx.expectStatus(await owner.client.post(`${base}/shares/invite-link`, { permissions: PERMS }), 400, "link");
  }, { severity: "high" });

  await ctx.check("Sin renovar: la libreta queda en pausa para el tutor, los co-tutores y el veterinario", async () => {
    for (const path of ["medical-records", "weight-entries", "preventive"]) {
      ctx.expectStatus(await owner.client.get(`${base}/${path}`), [403, 404], `dueño ${path}`);
      ctx.expectStatus(await cos[0].client.get(`${base}/${path}`), [403, 404], `co-tutor ${path}`);
    }
    ctx.expectStatus(await owner.client.post(`${base}/weight-entries`, { weight_kg: 11 }), [403, 404], "cargar peso");
    ctx.expectStatus(await owner.client.post(`${base}/vet-token`, {}), 403, "nuevo enlace vet");
    ctx.expectStatus(await ctx.client().get(`/api/vet-view/${vetToken}`), [404, 410], "enlace vet anterior");
    ctx.expectStatus(await ctx.client().post(`/api/vet-view/${vetToken}/records`, { visit_date: "2026-01-10", summary: "No debería", vet_name: "Dr", vet_license: "MP 1" }), [404, 410], "el vet escribe");
  }, { severity: "critical" });

  await ctx.check("Sin renovar: la página de emergencia sigue funcionando", async () => {
    const res = await scan(ctx, pet.slug);
    ctx.expectStatus(res.res, 200, "escaneo");
  }, { severity: "critical" });

  await ctx.check("Sin renovar: no salen recordatorios de la libreta", async () => {
    const [{ sub }] = [await registerPush(ctx, owner)];
    await ctx.sql(
      `INSERT INTO pet_preventive_items (pet_id, kind, name, next_due_at)
       VALUES ($1, 'vaccine', 'Pausada QA', (CURRENT_TIMESTAMP AT TIME ZONE 'America/Argentina/Buenos_Aires')::date + 1)`,
      [pet.id],
    );
    ctx.expectStatus(await ctx.client().get("/api/cron/preventive-reminders", { headers: { authorization: `Bearer ${secret}` } }), 200, "cron");
    const got = await ctx.noPush(sub, { waitMs: 1500 });
    ctx.expect(!got.some((x) => x.payload.body.includes("Pausada QA")), "mandó el recordatorio");
  }, { severity: "medium" });

  await ctx.check("El admin renueva 1 año y vuelve todo; solo el admin puede", async () => {
    const adm = await admin(ctx);
    ctx.expectStatus(await owner.client.patch(`/api/admin/profiles/${pet.id}`, { renew_pro: true }), [401, 403], "el tutor se renueva solo");
    ctx.expectStatus(await adm.client.patch(`/api/admin/profiles/${pet.id}`, { renew_pro: true }), 200, "renovar");
    const profile = await own();
    const days = (new Date(profile.pro_until) - Date.now()) / 86400000;
    ctx.expect(profile.pro_active === true && days > 360 && days < 370, `vence en ${days} días`);
    ctx.expect((await sharedIds(cos[2])).includes(pet.id), "el 3º no recuperó el acceso");
    const weights = await owner.client.get(`${base}/weight-entries`);
    ctx.expectStatus(weights, 200, "libreta");
    ctx.expect(weights.json.entries.length === 1, "se perdieron datos");
  }, { severity: "critical" });
}
