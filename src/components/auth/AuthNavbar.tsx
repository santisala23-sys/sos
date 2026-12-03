import { HomeNav } from "@/components/landing/HomeNav";
import { withRedirect } from "@/lib/utils/safe-redirect";

type AuthNavbarProps = {
  /** Se conserva al pasar de iniciar sesión a registrarse y viceversa. */
  redirectTo?: string | null;
};

/** La misma barra de la home en las pantallas de acceso. */
export function AuthNavbar({ redirectTo }: AuthNavbarProps) {
  return <HomeNav base="/" comprarHref="/#catalogo" loginHref={withRedirect("/login", redirectTo)} />;
}
