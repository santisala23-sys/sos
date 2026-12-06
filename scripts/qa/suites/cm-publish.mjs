import { admin } from "../fixtures.mjs";

const argentinaDay = (offsetDays) =>
  new Date(Date.now() + offsetDays * 86400000).toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });

const piece = (id, fecha, extra = {}, media = {}) => ({
  id,
  month: "2099-12",
  data: {
    fecha, tipo: "post", pilar: "mascotas", tema: "mascotas", red: ["instagram"], idea: "Prueba", alt: "Prueba", destacada: null,
    copy: "Hola", hashtags: ["sosme"], caption: "Hola\n\n#sosme", estado: "aprobada", comentario: "", avisos: [], publicacion: {}, ...extra,
  },
  media: { images: ["qaimagen1"], story: "qaimagen2", reel: null, tiktok: null, ...media },
});

export default async function cmPublish(ctx) {
  const a = await admin(ctx);
  const secret = { authorization: `Bearer ${ctx.env.CRON_SECRET}` };
  const run = async () => {
    const res = await ctx.client().post("/api/cron/cm-publish", {}, { headers: secret });
    ctx.expectStatus(res, 200, "cron");
    return res.json;
  };
  const infra = "http://127.0.0.1:5499";
  const ig = async () => (await fetch(`${infra}/qa/ig`)).json();
  const setIg = (body) => fetch(`${infra}/qa/ig`, { method: "POST", body: JSON.stringify(body) });
  const overview = async () => (await a.client.get("/api/admin/cm")).json;
  const find = async (id) => (await overview()).pieces.find((p) => p.id === id);

  const token = (await a.client.post("/api/admin/cm/token", {})).json.token;
  const mac = { authorization: `Bearer ${token}` };
  const yesterday = argentinaDay(-1);
  const list = () => [
    piece("qa-pub-post", `${yesterday} 10:00`),
    piece("qa-pub-reel", `${yesterday} 11:00`, { tipo: "reel" }, { images: [], story: null, reel: "qavideo1" }),
    piece("qa-pub-futura", "2099-12-01 10:00"),
    piece("qa-pub-pendiente", `${yesterday} 09:00`, { estado: "pendiente" }),
    piece("qa-pub-vieja", "2020-01-01 10:00"),
  ];

  await ctx.check("Publicador web: sin el secreto del cron no hace nada", async () => {
    ctx.expectStatus(await ctx.client().post("/api/cron/cm-publish", {}), 401, "sin secreto");
    ctx.expectStatus(await ctx.client().post("/api/cron/cm-publish", {}, { headers: { authorization: "Bearer otro" } }), 401, "secreto falso");
  }, { severity: "critical" });

  await ctx.check("Publicador web: publica lo aprobado y vencido, una por pasada, y deja las demás", async () => {
    ctx.expectStatus(await ctx.client().post("/api/cm/sync", { pieces: list(), guiones: {}, applied: [] }, { headers: mac }), 200, "sync");
    const first = await run();
    ctx.expect(first.published.length === 1 && first.published[0] === "qa-pub-post", JSON.stringify(first));
    ctx.expect(first.skippedOld.includes("qa-pub-vieja"), "la pieza vieja no debía salir sola");
    const state = await ig();
    ctx.expect(state.published.length === 1 && state.published[0].container.caption === "Hola\n\n#sosme" && state.published[0].container.image_url.includes("qaimagen1"), JSON.stringify(state.published));
    const p = await find("qa-pub-post");
    ctx.expect(p.publicacion.instagram.estado === "publicada" && p.publicacion.instagram.link.startsWith("https://www.instagram.com/"), JSON.stringify(p.publicacion));
    for (const id of ["qa-pub-futura", "qa-pub-pendiente", "qa-pub-vieja"])
      ctx.expect(!(await find(id)).publicacion.instagram, `${id} no debía publicarse`);
  }, { severity: "critical" });

  await ctx.check("Publicador web: la story va en la pasada siguiente y respeta los 5 minutos entre posts", async () => {
    const second = await run();
    ctx.expect(second.stories.includes("qa-pub-post"), JSON.stringify(second));
    ctx.expect(!second.published.length && !second.continued.length, "el reel no debía salir todavía: pasaron menos de 5 minutos");
    const stories = (await ig()).published.map((x) => x.container).filter((c) => c.media_type === "STORIES");
    ctx.expect(stories.length === 1 && stories[0].image_url.includes("qaimagen2"), JSON.stringify(stories));
    ctx.expect((await find("qa-pub-post")).publicacion.instagram.historia?.id, "falta la story en el estado");
  }, { severity: "high" });

  await ctx.check("Publicador web: la Mac recibe lo publicado y su sincronización no lo pisa", async () => {
    const pull = (await ctx.client().get("/api/cm/sync", { headers: mac })).json;
    const sent = pull.published.find((x) => x.id === "qa-pub-post");
    ctx.expect(sent?.instagram.estado === "publicada" && sent.instagram.link && !("creation_id" in sent.instagram), JSON.stringify(pull.published));
    await ctx.client().post("/api/cm/sync", { pieces: list(), guiones: {}, applied: [] }, { headers: mac });
    ctx.expect((await find("qa-pub-post")).publicacion.instagram.estado === "publicada", "la sincronización pisó lo publicado");
    ctx.expectStatus(await a.client.patch("/api/admin/cm/pieces/qa-pub-post", { action: "estado", estado: "rechazada" }), 409, "una publicada no se cambia");
  }, { severity: "high" });

  await ctx.check("Publicador web: un reel que Instagram todavía procesa se termina en la pasada siguiente, con su story", async () => {
    await ctx.sql(`UPDATE cm_publish SET instagram = jsonb_set(jsonb_set(instagram, '{cuando}', to_jsonb(to_char(now() - interval '10 minutes', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))), '{historia,cuando}', to_jsonb(to_char(now() - interval '10 minutes', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))) WHERE piece_id = 'qa-pub-post'`);
    const waiting = await run();
    ctx.expect(waiting.continued.includes("qa-pub-reel"), JSON.stringify(waiting));
    ctx.expect((await find("qa-pub-reel")).publicacion.instagram.estado === "publicando", "debía quedar publicando");
    await setIg({ release: true });
    const done = await run();
    ctx.expect(done.published.includes("qa-pub-reel"), JSON.stringify(done));
    const reel = (await ig()).published.map((x) => x.container).find((c) => c.media_type === "REELS");
    ctx.expect(reel && reel.video_url.includes("qavideo1") && reel.share_to_feed === "true", JSON.stringify(reel));
    await ctx.sql(`UPDATE cm_publish SET instagram = jsonb_set(instagram, '{cuando}', to_jsonb(to_char(now() - interval '10 minutes', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))) WHERE piece_id = 'qa-pub-reel'`);
    const story = await run();
    ctx.expect(story.stories.includes("qa-pub-reel"), JSON.stringify(story));
    const stories = (await ig()).published.map((x) => x.container).filter((c) => c.media_type === "STORIES" && c.video_url);
    ctx.expect(stories.length === 1, "la story del reel debe ser el mismo video");
  }, { severity: "high" });

  await ctx.check("Publicador web: sin archivos en Drive queda en error con reintento y se puede reintentar desde el panel", async () => {
    const broken = piece("qa-pub-sin-archivos", `${yesterday} 12:00`, {}, { images: [] });
    await ctx.client().post("/api/cm/sync", { pieces: [...list(), broken], guiones: {}, applied: [] }, { headers: mac });
    await ctx.sql(`UPDATE cm_publish SET instagram = jsonb_set(instagram, '{cuando}', to_jsonb(to_char(now() - interval '10 minutes', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))) WHERE piece_id = 'qa-pub-reel'`);
    const result = await run();
    ctx.expect(result.errors.some((e) => e.id === "qa-pub-sin-archivos"), JSON.stringify(result));
    const state = (await find("qa-pub-sin-archivos")).publicacion.instagram;
    ctx.expect(state.estado === "error" && state.intentos === 1 && state.proximo_intento && /Drive/.test(state.error), JSON.stringify(state));
    const retry = await a.client.patch("/api/admin/cm/pieces/qa-pub-sin-archivos", { action: "reintentar" });
    ctx.expectStatus(retry, 200, "reintentar");
    ctx.expectStatus(await a.client.patch("/api/admin/cm/pieces/qa-pub-post", { action: "reintentar" }), 409, "reintentar una publicada");
  }, { severity: "medium" });
}
