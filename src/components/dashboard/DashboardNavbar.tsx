"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ClipboardList,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Package,
  PawPrint,
  QrCode,
  UserCircle2,
} from "lucide-react";
import type { QrProfile } from "@/types/database";
import { clash } from "@/components/landing/fonts";
import { SosmeLogo } from "@/components/landing/SosmeLogo";
import { botonContorno, botonPrimario, wrap } from "@/components/landing/ui";
import { HamburgerButton } from "@/components/shared/HamburgerButton";
import { MobileNavDrawer } from "@/components/shared/MobileNavDrawer";
import { cn } from "@/lib/utils/cn";

const NAV_LINKS = [
  { href: "/dashboard", label: "Panel", icon: LayoutDashboard, id: "panel" },
  {
    href: "/dashboard/actividad",
    label: "Actividad",
    icon: Activity,
    id: "actividad",
  },
  {
    href: "/dashboard/perfil",
    label: "Perfil",
    icon: UserCircle2,
    id: "perfil",
  },
] as const;

type ProfileLimitStatus = {
  maxProfiles: number;
  currentCount: number;
  activeCount?: number;
};

type TutorAccount = {
  fullName: string | null;
  email: string;
  avatarUrl: string | null;
};

function tutorInitials(account: TutorAccount | null): string {
  if (!account) return "?";
  const name = account.fullName?.trim();
  if (name) {
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] ?? "")
      .join("")
      .toUpperCase();
  }
  return account.email[0]?.toUpperCase() ?? "?";
}

function TutorAvatar({
  account,
  size = "md",
  className,
}: {
  account: TutorAccount | null;
  size?: "sm" | "md";
  className?: string;
}) {
  const dimension = size === "sm" ? "h-9 w-9" : "h-10 w-10";
  const textSize = size === "sm" ? "text-xs" : "text-sm";

  if (account?.avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={account.avatarUrl}
        alt=""
        className={cn(
          dimension,
          "shrink-0 rounded-full object-cover ring-2 ring-celeste",
          className,
        )}
      />
    );
  }

  return (
    <span
      className={cn(
        dimension,
        "flex shrink-0 items-center justify-center rounded-full bg-celeste font-medium text-petroleo",
        textSize,
        className,
      )}
      aria-hidden
    >
      {tutorInitials(account)}
    </span>
  );
}

function NavSectionLabel({ children }: { children: string }) {
  return (
    <p className="mb-1.5 mt-5 px-2 text-[13px] font-medium uppercase tracking-[0.14em] text-violeta first:mt-0">
      {children}
    </p>
  );
}

const compacto = "!px-5 !py-3 !text-[15px]";

function drawerLinkClass(active: boolean) {
  return cn(
    "flex items-center gap-3 border-b border-petroleo/10 px-2 py-4 text-lg font-medium",
    active ? "text-violeta" : "text-petroleo",
  );
}

function drawerSubLinkClass(active: boolean) {
  return cn(
    "inline-flex items-center gap-2.5 rounded-full px-3 py-2.5 text-[15px] font-medium",
    active ? "bg-violeta text-crema" : "text-petroleo hover:bg-white/70",
  );
}

export function DashboardNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [profileLimit, setProfileLimit] = useState<ProfileLimitStatus | null>(null);
  const [tutorAccount, setTutorAccount] = useState<TutorAccount | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [profiles, setProfiles] = useState<QrProfile[]>([]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const closeMenu = useCallback(() => setOpen(false), []);
  const toggleMenu = useCallback(() => setOpen((value) => !value), []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.plan) setProfileLimit(d.plan);
        if (d?.user) {
          setTutorAccount({
            fullName: d.user.fullName ?? null,
            email: d.user.email,
            avatarUrl: d.user.avatarUrl ?? null,
          });
        }
      })
      .catch(() => {
        setProfileLimit(null);
        setTutorAccount(null);
      });
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadProfiles() {
      try {
        const res = await fetch("/api/qr-profiles");
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!cancelled) setProfiles(data.profiles ?? []);
      } catch {
        /* ignore */
      }
    }

    loadProfiles();
    const interval = setInterval(loadProfiles, 30000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [pathname, open]);

  useEffect(() => {
    let cancelled = false;

    async function loadUnread() {
      try {
        const res = await fetch("/api/scan-logs");
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!cancelled) setUnreadCount(data.unreadCount ?? 0);
      } catch {
        /* ignore */
      }
    }

    loadUnread();
    const interval = setInterval(loadUnread, 15000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [pathname]);

  const isLogDetail = pathname.startsWith("/dashboard/logs/");
  const isActividad =
    pathname === "/dashboard/actividad" || isLogDetail;
  const isPerfil = pathname === "/dashboard/perfil";
  const isAyuda =
    pathname === "/dashboard/ayuda" || pathname === "/ayuda";

  const petProfiles = profiles.filter((p) => p.profile_type === "pet");
  const personProfiles = profiles.filter((p) => p.profile_type === "person");
  const objectProfiles = profiles.filter((p) => p.profile_type === "object");

  function isActive(id: (typeof NAV_LINKS)[number]["id"]) {
    if (id === "actividad") return isActividad;
    if (id === "perfil") return isPerfil;
    return pathname === "/dashboard" && !isActividad && !isPerfil && !isAyuda;
  }

  function isProfilePath(id: string, suffix = "") {
    return pathname === `/dashboard/perfiles/${id}${suffix}`;
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  function renderNavLabel(id: string, label: string) {
    const showBadge = id === "actividad" && unreadCount > 0;
    return (
      <span className="inline-flex items-center gap-2">
        {label}
        {showBadge && (
          <span
            className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-semibold text-white"
            aria-label={`${unreadCount} alertas sin leer`}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </span>
    );
  }

  const qrCount = profileLimit
    ? `${profileLimit.activeCount ?? profileLimit.currentCount}/${profileLimit.maxProfiles} QR activos`
    : null;
  const desktopLinks = [
    ...NAV_LINKS.map(({ href, label, id }) => ({ href, label, id: id as string, active: isActive(id) })),
    { href: "/dashboard/ayuda", label: "Ayuda", id: "ayuda", active: isAyuda },
  ];

  return (
    <header
      className={cn(
        clash.variable,
        "sticky top-0 z-40 border-b border-petroleo/10 bg-crema/95 font-texto text-petroleo backdrop-blur",
      )}
    >
      <div className={cn(wrap, "flex h-16 items-center justify-between gap-4 lg:h-[76px]")}>
        <Link href="/" className="flex shrink-0 text-violeta">
          <SosmeLogo className="h-9 w-auto lg:h-10" />
        </Link>

        <nav className="hidden gap-7 text-base lg:flex" aria-label="Navegación del panel">
          {desktopLinks.map(({ href, label, id, active }) => (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn("whitespace-nowrap py-1", active ? "subrayado-marca font-medium" : "opacity-85 hover:opacity-100")}
            >
              {renderNavLabel(id, label)}
            </Link>
          ))}
        </nav>

        <div className="flex min-w-0 items-center gap-2.5">
          <Link href="/dashboard/perfil" className="hidden min-w-0 items-center gap-2.5 lg:flex">
            <TutorAvatar account={tutorAccount} size="sm" />
            <span className="hidden min-w-0 max-w-[11rem] leading-tight xl:block">
              <span className="block truncate text-[15px] font-medium">
                {tutorAccount?.fullName?.trim() || tutorAccount?.email || "Panel del tutor"}
              </span>
              {qrCount && <span className="block text-xs opacity-70">{qrCount}</span>}
            </span>
          </Link>
          <span className="hidden lg:block">
            <button type="button" onClick={handleLogout} className={cn(botonContorno, compacto)}>
              <LogOut className="h-4 w-4" aria-hidden />
              Salir
            </button>
          </span>
          <span className="lg:hidden">
            <Link href="/dashboard/actividad" className={cn(botonPrimario, compacto)}>
              {renderNavLabel("actividad", "Actividad")}
            </Link>
          </span>
          <HamburgerButton
            open={open}
            controls="dashboard-mobile-nav"
            className="lg:hidden"
            onClick={toggleMenu}
          />
        </div>
      </div>

      <MobileNavDrawer
        open={open}
        onClose={closeMenu}
        id="dashboard-mobile-nav"
        title="Panel"
        hiddenFrom="lg"
      >
        <Link
          href="/dashboard/perfil"
          className="mb-3 flex items-center gap-3 rounded-[22px] bg-celeste/60 px-4 py-3 text-petroleo"
          onClick={closeMenu}
        >
          <TutorAvatar account={tutorAccount} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-medium">
              {tutorAccount?.fullName?.trim() || "Panel del tutor"}
            </p>
            {profileLimit && (
              <p className="text-xs opacity-75">
                {(profileLimit.activeCount ?? profileLimit.currentCount)}/
                {profileLimit.maxProfiles} QR activos
              </p>
            )}
          </div>
        </Link>

        <nav className="flex flex-col" aria-label="Navegación móvil del panel">
          {NAV_LINKS.filter((l) => l.id !== "perfil").map(
            ({ href, label, icon: Icon, id }) => {
              const active = isActive(id);
              return (
                <Link
                  key={href}
                  href={href}
                  className={drawerLinkClass(active)}
                  onClick={closeMenu}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden />
                  {renderNavLabel(id, label)}
                </Link>
              );
            },
          )}

          {petProfiles.length > 0 && (
            <div className="mt-2">
              <NavSectionLabel>Mascotas</NavSectionLabel>
              <div className="space-y-3">
                {petProfiles.map((pet) => {
                  const editHref = `/dashboard/perfiles/${pet.id}/editar?from=${encodeURIComponent("/dashboard#mascotas")}`;
                  const libretaHref = `/dashboard/perfiles/${pet.id}/libreta`;
                  const editActive =
                    pathname.startsWith(`/dashboard/perfiles/${pet.id}/editar`);
                  const libretaActive = isProfilePath(pet.id, "/libreta");

                  return (
                    <div
                      key={pet.id}
                      className="rounded-[22px] bg-menta/50 p-2.5"
                    >
                      <div className="mb-1.5 flex items-center gap-2 px-1.5">
                        <PawPrint
                          className="h-4 w-4 shrink-0 text-petroleo"
                          aria-hidden
                        />
                        <p className="truncate text-[15px] font-medium text-petroleo">
                          {pet.beneficiary_name}
                        </p>
                        <span className="shrink-0 rounded-full bg-menta px-2 py-0.5 text-[11px] font-medium text-petroleo">
                          Mascota
                        </span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <Link
                          href={editHref}
                          className={drawerSubLinkClass(editActive)}
                          onClick={closeMenu}
                        >
                          <QrCode className="h-4 w-4 shrink-0" aria-hidden />
                          Perfil QR
                        </Link>
                        <Link
                          href={libretaHref}
                          className={drawerSubLinkClass(libretaActive)}
                          onClick={closeMenu}
                        >
                          <ClipboardList
                            className="h-4 w-4 shrink-0"
                            aria-hidden
                          />
                          Libreta sanitaria
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {personProfiles.length > 0 && (
            <div className="mt-2">
              <NavSectionLabel>Personas</NavSectionLabel>
              <div className="flex flex-col">
                {personProfiles.map((person) => {
                  const href = `/dashboard/perfiles/${person.id}`;
                  const active =
                    isProfilePath(person.id) ||
                    pathname.startsWith(`/dashboard/perfiles/${person.id}/`);
                  return (
                    <Link
                      key={person.id}
                      href={href}
                      className={drawerLinkClass(active)}
                      onClick={closeMenu}
                    >
                      <UserCircle2 className="h-5 w-5 shrink-0" aria-hidden />
                      <span className="truncate">{person.beneficiary_name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {objectProfiles.length > 0 && (
            <div className="mt-2">
              <NavSectionLabel>Objetos</NavSectionLabel>
              <div className="flex flex-col">
                {objectProfiles.map((object) => {
                  const href = `/dashboard/perfiles/${object.id}`;
                  const active =
                    isProfilePath(object.id) ||
                    pathname.startsWith(`/dashboard/perfiles/${object.id}/`);
                  return (
                    <Link
                      key={object.id}
                      href={href}
                      className={drawerLinkClass(active)}
                      onClick={closeMenu}
                    >
                      <Package className="h-5 w-5 shrink-0" aria-hidden />
                      <span className="truncate">{object.beneficiary_name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-2">
            <NavSectionLabel>Más</NavSectionLabel>
            <div className="flex flex-col">
              <Link
                href="/dashboard/ayuda"
                className={drawerLinkClass(isAyuda)}
                onClick={closeMenu}
              >
                <HelpCircle className="h-5 w-5 shrink-0" aria-hidden />
                Ayuda
              </Link>
              <Link
                href="/dashboard/perfil"
                className={drawerLinkClass(isPerfil)}
                onClick={closeMenu}
              >
                <UserCircle2 className="h-5 w-5 shrink-0" aria-hidden />
                Perfil
              </Link>
            </div>
          </div>
        </nav>

        <div className="mt-6 flex flex-col">
          <button
            type="button"
            className={cn(botonContorno, "text-petroleo")}
            onClick={() => {
              closeMenu();
              void handleLogout();
            }}
          >
            <LogOut className="h-4 w-4" aria-hidden />
            Salir
          </button>
        </div>
      </MobileNavDrawer>
    </header>
  );
}
