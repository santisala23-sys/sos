import { admin, tutor } from "../fixtures.mjs";

export default async function veterinariesSuite(ctx) {
  const a = await admin(ctx);
  const t = await tutor(ctx);

  await ctx.check("Veterinarias: tutor no accede al ABM de admin", async () => {
    ctx.expectStatus(await t.client.get("/api/admin/veterinaries"), 403);
    ctx.expectStatus(
      await t.client.post("/api/admin/veterinaries", { name: "X" }),
      403,
    );
  }, { severity: "critical" });

  await ctx.check("Veterinarias: lista pública sin login", async () => {
    ctx.expectStatus(await ctx.client().get("/api/veterinaries"), 200);
  }, { severity: "medium" });

  let id = null;
  await ctx.check("Veterinarias: alta, listado y selector público", async () => {
    const created = await a.client.post("/api/admin/veterinaries", {
      name: "Vet QA Centro",
      address: "Calle Falsa 123",
      phone: "1112345678",
      sort_order: 0,
      is_active: true,
    });
    ctx.expectStatus(created, 201, "crear");
    id = created.json.id;

    const adminList = await a.client.get("/api/admin/veterinaries");
    ctx.expectStatus(adminList, 200, "admin list");
    ctx.expect(
      adminList.json.veterinaries.some((v) => v.id === id),
      "no aparece en admin",
    );

    const pub = await ctx.client().get("/api/veterinaries");
    ctx.expectStatus(pub, 200, "público");
    ctx.expect(pub.json.veterinaries.some((v) => v.id === id), "no aparece en público");
  }, { severity: "high" });

  await ctx.check("Veterinarias: editar y borrar", async () => {
    if (!id) throw new Error("sin id");
    ctx.expectStatus(
      await a.client.patch(`/api/admin/veterinaries/${id}`, {
        name: "Vet QA Centro (edit)",
        address: "",
        phone: "",
        sort_order: 1,
        is_active: false,
      }),
      200,
    );
    const pub = await ctx.client().get("/api/veterinaries");
    ctx.expect(!pub.json.veterinaries.some((v) => v.id === id), "activa oculta en público");
    ctx.expectStatus(await a.client.del(`/api/admin/veterinaries/${id}`), 200, "borrar");
  }, { severity: "medium" });
}