"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { HamburgerButton } from "@/components/shared/HamburgerButton";
import { MobileNavDrawer } from "@/components/shared/MobileNavDrawer";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";
import { withRedirect } from "@/lib/utils/safe-redirect";

const NAV_LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/tienda", label: "Tienda" },
] as const;

type AuthNavbarProps = {
  mode: "login" | "register";
  /** Se conserva al pasar de iniciar sesión a registrarse y viceversa. */
  redirectTo?: string | null;
};

export function AuthNavbar({ mode, redirectTo }: AuthNavbarProps) {
  const loginHref = withRedirect("/login", redirectTo);
  const registerHref = withRedirect("/register", redirectTo);
  const isRegister = mode === "register";
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const closeMenu = useCallback(() => setOpen(false), []);
  const toggleMenu = useCallback(() => setOpen((value) => !value), []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 px-4 py-4 sm:px-6 md:px-10 lg:px-12",
      )}
    >
      <div className="mx-auto flex w-full max-w-[88rem] items-center justify-between gap-6 rounded-2xl border border-white/80 bg-white/90 px-4 py-3 shadow-lg shadow-violet-500/10 sm:px-6 sm:py-3.5">
        <BrandLogo size="nav" />

        <nav
          className="hidden items-center gap-1 sm:gap-2 lg:flex"
          aria-label="Navegación de autenticación"
        >
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="rounded-xl px-4 py-2.5 text-base font-medium text-neutral-600 transition-colors hover:bg-violet-50 hover:text-violet-800"
            >
              {label}
            </Link>
          ))}
          {isRegister ? (
            <Link href={loginHref}>
              <Button variant="ghost" size="md" className="px-5 text-base">
                Iniciar sesión
              </Button>
            </Link>
          ) : (
            <Link href={registerHref}>
              <Button
                size="md"
                className="bg-gradient-to-r from-violet-600 to-indigo-600 px-6 text-base shadow-lg shadow-violet-500/25 hover:from-violet-700 hover:to-indigo-700"
              >
                Empezar
              </Button>
            </Link>
          )}
        </nav>

        <HamburgerButton
          open={open}
          controls="auth-mobile-nav"
          className="lg:hidden"
          onClick={toggleMenu}
        />
      </div>

      <MobileNavDrawer
        open={open}
        onClose={closeMenu}
        id="auth-mobile-nav"
        title="Menú"
        hiddenFrom="lg"
      >
        <nav className="flex flex-col gap-1.5" aria-label="Navegación móvil">
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="rounded-2xl px-4 py-3.5 text-base font-semibold text-neutral-800 transition-colors hover:bg-violet-50 hover:text-violet-800"
              onClick={closeMenu}
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="mt-6 border-t border-neutral-100 pt-6">
          {isRegister ? (
            <Link href={loginHref} onClick={closeMenu}>
              <Button variant="secondary" size="lg" className="w-full">
                Iniciar sesión
              </Button>
            </Link>
          ) : (
            <Link href={registerHref} onClick={closeMenu}>
              <Button
                size="lg"
                className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700"
              >
                Empezar
              </Button>
            </Link>
          )}
        </div>
      </MobileNavDrawer>
    </header>
  );
}