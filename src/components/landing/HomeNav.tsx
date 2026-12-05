"use client";

import Link from "next/link";
import { UserRound } from "lucide-react";
import { useCallback, useState } from "react";
import { clash } from "@/components/landing/fonts";
import { SosmeLogo } from "@/components/landing/SosmeLogo";
import { botonContorno, botonPrimario, wrap } from "@/components/landing/ui";
import { HamburgerButton } from "@/components/shared/HamburgerButton";
import { MobileNavDrawer } from "@/components/shared/MobileNavDrawer";
import { cn } from "@/lib/utils/cn";

const LINKS = [
  { href: "#como-funciona", label: "Cómo funciona" },
  { href: "#catalogo", label: "Tienda" },
  { href: "#preguntas", label: "Preguntas" },
] as const;

const LINKS_MOVIL = [
  LINKS[0],
  { href: "#casos", label: "Personas y mascotas" },
  { href: "#libreta-sanitaria", label: "Libreta sanitaria" },
  LINKS[1],
  LINKS[2],
] as const;

const compacto = "!px-5 !py-3 !text-[15px]";

type HomeNavProps = {
  /** "/" fuera de la home, para que las anclas vuelvan a sus secciones. */
  base?: string;
  /** Destino de "Comprar"; las páginas sin tienda mandan a la de la home. */
  comprarHref?: string;
  /** Conserva a dónde volver después de iniciar sesión. */
  loginHref?: string;
  /** Con sesión iniciada "Mi panel" va directo al dashboard y no se ofrece activar. */
  sesion?: boolean;
};

export function HomeNav({ base = "", comprarHref = "#catalogo", loginHref = "/login", sesion = false }: HomeNavProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const panelHref = sesion ? "/dashboard" : loginHref;

  return (
    <header className={cn(clash.variable, "sticky top-0 z-40 border-b border-petroleo/10 bg-crema/95 font-texto text-petroleo backdrop-blur")}>
      <div className={cn(wrap, "flex h-16 items-center justify-between gap-4 lg:h-[76px]")}>
        <Link href="/" className="flex shrink-0 text-violeta">
          <SosmeLogo className="h-9 w-auto lg:h-10" />
        </Link>

        <nav className="hidden gap-8 text-base lg:flex" aria-label="Principal">
          {LINKS.map((link) => (
            <a key={link.href} href={base + link.href} className="whitespace-nowrap opacity-85 hover:opacity-100">
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href={panelHref}
            className="hidden items-center gap-1.5 whitespace-nowrap px-2 text-[15px] font-medium opacity-85 hover:opacity-100 md:inline-flex"
          >
            <UserRound className="h-[18px] w-[18px]" aria-hidden />
            Mi panel
          </Link>
          {!sesion && (
            <span className="hidden lg:block">
              <Link href="/activar" className={cn(botonContorno, compacto)}>
                Activar QR
              </Link>
            </span>
          )}
          <a href={comprarHref} className={cn(botonPrimario, compacto)}>
            Comprar
          </a>
          <HamburgerButton
            open={open}
            controls="mobile-nav"
            className="lg:hidden"
            onClick={() => setOpen((value) => !value)}
          />
        </div>
      </div>

      <MobileNavDrawer open={open} onClose={close} id="mobile-nav" hiddenFrom="lg">
        <nav className="flex flex-col text-petroleo" aria-label="Navegación móvil">
          {LINKS_MOVIL.map((link) => (
            <a key={link.href} href={base + link.href} onClick={close} className="border-b border-petroleo/10 px-2 py-4 text-lg font-medium">
              {link.label}
            </a>
          ))}
        </nav>
        <div className="mt-6 flex flex-col gap-3">
          <Link href={panelHref} onClick={close} className={cn(botonPrimario, "gap-2")}>
            <UserRound className="h-5 w-5" aria-hidden />
            Mi panel
          </Link>
          {!sesion && (
            <Link href="/activar" onClick={close} className={cn(botonContorno, "text-petroleo")}>
              Activar mi QR
            </Link>
          )}
        </div>
      </MobileNavDrawer>
    </header>
  );
}
