import { admin, tutor } from "../fixtures.mjs";

const piece = (id, extra = {}) => ({
  id,
  month: "2099-12",
  data: {
    fecha: "2099-12-01 10:00", tipo: "post", pilar: "mascotas", tema: "mascotas", red: ["instagram", "tiktok"],
    idea: "Pieza de prueba", alt: "Prueba", destacada: null, copy: "Hola", hashtags: ["sosme"], caption: "Hola\n\n#sosme",
    estado: "pendiente", comentario: "", avisos: [], publicacion: {}, ...extra,
  },
  media: { images: ["abcDEF123456"], story: null, reel: null, tiktok: null },
});

export default async function cmSuite(ctx) {
  const a = await admin(ctx);
  const t = await tutor(ctx);
  let auth = null;
  const mac = {
    pull: (headers = auth) => ctx.client().get("/api/cm/sync", { headers }),
    push: (body, headers = auth) => ctx.client().post("/api/cm/sync", body, { headers }),
  };
  const overview = async () => (await a.client.get("/api/admin/cm?month=2099-12")).json;
  const find = async (id) => (await overview()).pieces.find((p) => p.id === id);
  const change = (id, body) => a.client.patch(`/api/admin/cm/pieces/${id}`, body);
  const published = { estado: "aprobada", publicacion: { instagram: { estado: "publicada", link: "https://www.instagram.com/p/x/" } } };
  const list = () => [piece("qa-uno"), piece("qa-publicada", published)];

  await ctx.check("CM: solo un admin puede ver, cambiar o generar la clave", async () => {
    ctx.expectStatus(await t.client.get("/api/admin/cm"), 403, "ver");
    ctx.expectStatus(await t.client.patch("/api/admin/cm/pieces/qa-uno", { action: "estado", estado: "aprobada" }), 403, "cambiar");
    ctx.expectStatus(await t.client.post("/api/admin/cm/token", {}), 403, "clave");
    ctx.expectStatus(await ctx.client().get("/api/admin/cm"), 401, "sin sesión");
  }, { severity: "critical" });

  await ctx.check("CM: la sincronización exige la clave vigente", async () => {
    ctx.expectStatus(await mac.pull({}), 401, "sin clave");
    const first = (await a.client.post("/api/admin/cm/token", {})).json.token;
    const second = (await a.client.post("/api/admin/cm/token", {})).json.token;
    ctx.expectStatus(await mac.pull({ authorization: `Bearer ${first}` }), 401, "clave reemplazada");
    ctx.expectStatus(await mac.push({ pieces: [] }, { authorization: "Bearer cm_" + "0".repeat(64) }), 401, "clave inventada");
    ctx.expectStatus(await t.client.get("/api/cm/sync"), 401, "sesión de tutor");
    auth = { authorization: `Bearer ${second}` };
    ctx.expectStatus(await mac.pull(), 200, "clave vigente");
  }, { severity: "critical" });

  await ctx.check("CM: la Mac manda las piezas y se ven en el admin", async () => {
    ctx.expectStatus(await mac.push({ pieces: list(), guiones: { "2099-12": "# Guion" }, applied: [] }), 200);
    const data = await overview();
    ctx.expect(data.pieces.length === 2 && data.guiones === "# Guion" && data.connected && data.lastSyncAt, JSON.stringify(data).slice(0, 300));
    ctx.expectStatus(await mac.push({ pieces: [{ id: "../x", month: "2099-12" }] }), 400, "id inválido");
    const links = piece("qa-uno", { publicacion: { instagram: { estado: "publicada", link: "javascript:alert(1)" } } });
    await mac.push({ pieces: [links, list()[1]] });
    ctx.expect(!(await find("qa-uno")).publicacion.instagram.link, "link no permitido");
    await mac.push({ pieces: list(), guiones: {} });
  }, { severity: "high" });

  await ctx.check("CM: lo decidido en la web queda pendiente hasta que la Mac lo aplica", async () => {
    ctx.expectStatus(await change("qa-uno", { action: "estado", estado: "cambios" }), 400, "cambios sin comentario");
    ctx.expectStatus(await change("qa-uno", { action: "fecha", fecha: "2099-02-31 10:00" }), 400, "fecha inexistente");
    ctx.expectStatus(await change("no-existe", { action: "estado", estado: "aprobada" }), 404, "pieza inexistente");
    ctx.expectStatus(await change("qa-uno", { action: "estado", estado: "aprobada" }), 200, "aprobar");
    ctx.expectStatus(await change("qa-uno", { action: "textos", copy: "Nuevo", hashtags: ["#uno"] }), 200, "texto");
    const edited = await find("qa-uno");
    ctx.expect(edited.waiting && edited.estado === "pendiente" && edited.caption === "Nuevo\n\n#uno", JSON.stringify(edited));
    await change("qa-uno", { action: "estado", estado: "aprobada" });
    // Si la Mac manda su estado viejo sin haber aplicado, la decisión de la web no se pierde.
    await mac.push({ pieces: list(), applied: [] });
    ctx.expect((await find("qa-uno")).estado === "aprobada", "se perdió el cambio");
  }, { severity: "critical" });

  await ctx.check("CM: confirmar un cambio viejo no borra uno más nuevo", async () => {
    const [seen] = (await mac.pull()).json.changes;
    ctx.expect(seen.id === "qa-uno" && seen.changes.estado === "aprobada" && seen.changes.copy === "Nuevo", JSON.stringify(seen));
    await change("qa-uno", { action: "estado", estado: "rechazada" });
    await mac.push({ pieces: list(), applied: [{ id: seen.id, rev: seen.rev }] });
    const [newer] = (await mac.pull()).json.changes;
    ctx.expect(newer?.changes.estado === "rechazada", JSON.stringify(newer));
    await mac.push({ pieces: list(), applied: [{ id: newer.id, rev: newer.rev }] });
    ctx.expect((await mac.pull()).json.changes.length === 0, "quedaron pendientes");
  }, { severity: "critical" });

  await ctx.check("CM: lo publicado no se puede cambiar y lo borrado en la Mac desaparece", async () => {
    ctx.expectStatus(await change("qa-publicada", { action: "estado", estado: "rechazada" }), 409, "estado");
    ctx.expectStatus(await change("qa-publicada", { action: "textos", copy: "x", hashtags: [] }), 409, "texto");
    ctx.expectStatus(await change("qa-publicada", { action: "tiktok_subida" }), 200, "tiktok");
    await mac.push({ pieces: [list()[1]] });
    ctx.expect(!(await find("qa-uno")), "sigue estando");
    ctx.expectStatus(await a.client.del("/api/admin/cm/token"), 200, "desconectar");
    ctx.expectStatus(await mac.pull(), 401, "tras desconectar");
  }, { severity: "high" });
}
