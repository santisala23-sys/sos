import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

export async function mobileNavSuite(ctx) {
  await ctx.check("Menú móvil: drawer en portal y sin overflow en body", async () => {
    const drawer = readFileSync(
      path.join(root, "src/components/shared/MobileNavDrawer.tsx"),
      "utf8",
    );
    ctx.expect(drawer.includes("createPortal"), "MobileNavDrawer sin portal");
    ctx.expect(
      drawer.includes('document.documentElement'),
      "scroll lock debe aplicar en html, no body",
    );
    ctx.expect(
      !drawer.includes("document.body.style.overflow"),
      "evitar bloqueo de scroll en body (jank en iOS)",
    );

    for (const file of [
      "src/components/marketing/MarketingNavbar.tsx",
      "src/components/auth/AuthNavbar.tsx",
      "src/components/dashboard/DashboardNavbar.tsx",
    ]) {
      const src = readFileSync(path.join(root, file), "utf8");
      ctx.expect(
        !src.includes("document.body.style.overflow"),
        `${file} no debe bloquear scroll en body`,
      );
    }
  }, { severity: "high" });

  await ctx.check("Hamburguesa excluida del overlay de carga móvil", async () => {
    const loading = readFileSync(
      path.join(root, "src/components/shared/MobileNavigationLoading.tsx"),
      "utf8",
    );
    ctx.expect(
      loading.includes("header") && loading.includes("data-skip-nav-loading"),
      "MobileNavigationLoading debe ignorar header y controles del menú",
    );
  }, { severity: "medium" });

  await ctx.check("Home incluye controles del menú móvil", async () => {
    const res = await ctx.anon.get("/");
    ctx.expectStatus(res, 200, "home");
    ctx.expect(
      res.text.includes('id="mobile-nav"') && res.text.includes("data-skip-nav-loading"),
      "home sin markup de menú móvil",
    );
  }, { severity: "medium" });
}