import { BrandPage } from "@/components/landing/BrandPage";
import { HomeNav } from "@/components/landing/HomeNav";
import { getSession } from "@/lib/auth/session";
import { withRedirect } from "@/lib/utils/safe-redirect";

type ActivarMarketingLayoutProps = {
  children: React.ReactNode;
  /** Pantalla a la que volver si ingresa desde la barra. */
  redirectPath?: string;
};

export async function ActivarMarketingLayout({
  children,
  redirectPath = "/activar",
}: ActivarMarketingLayoutProps) {
  const session = await getSession();

  return (
    <BrandPage
      nav={
        <HomeNav
          base="/"
          comprarHref="/#catalogo"
          loginHref={withRedirect("/login", redirectPath)}
          sesion={Boolean(session)}
        />
      }
    >
      {session ? (
        <div className="bg-celeste px-4 py-2.5 text-center text-sm">
          Sesión iniciada como <strong className="break-all font-semibold">{session.email}</strong>
        </div>
      ) : null}
      {children}
    </BrandPage>
  );
}
