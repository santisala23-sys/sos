"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  Activity,
  BarChart3,
  Clock,
  Database,
  FileText,
  LayoutTemplate,
  LifeBuoy,
  Megaphone,
  Receipt,
  Package,
  QrCode,
  Server,
  ShieldAlert,
  ShoppingBag,
  ShoppingCart,
  Stethoscope,
  Store,
  TrendingDown,
  Users,
  Wallet,
} from "lucide-react";
import { SosmeLogo } from "@/components/landing/SosmeLogo";
import { HamburgerButton } from "@/components/shared/HamburgerButton";
import { cn } from "@/lib/utils/cn";

export type AdminTab =
  | "overview"
  | "orders"
  | "payments"
  | "tickets"
  | "sales"
  | "expenses"
  | "veterinaries"
  | "cm"
  | "sellers"
  | "users"
  | "profiles"
  | "store"
  | "templates"
  | "batches"
  | "activity"
  | "api"
  | "database"
  | "security"
  | "legal"
  | "maintenance";

const NAV_GROUPS: {
  label: string;
  items: { id: AdminTab; label: string; icon: ReactNode }[];
}[] = [
  {
    label: "General",
    items: [
      { id: "overview", label: "Overview", icon: <BarChart3 className="h-4 w-4" /> },
      { id: "users", label: "Usuarios", icon: <Users className="h-4 w-4" /> },
      { id: "profiles", label: "QRs activos", icon: <QrCode className="h-4 w-4" /> },
      { id: "veterinaries", label: "Veterinarias", icon: <Stethoscope className="h-4 w-4" /> },
      { id: "activity", label: "Escaneos", icon: <Activity className="h-4 w-4" /> },
    ],
  },
  {
    label: "Negocio",
    items: [
      { id: "orders", label: "Pedidos", icon: <ShoppingCart className="h-4 w-4" /> },
      { id: "payments", label: "Cobros", icon: <Wallet className="h-4 w-4" /> },
      { id: "tickets", label: "Tickets", icon: <LifeBuoy className="h-4 w-4" /> },
      { id: "sales", label: "Ventas", icon: <Receipt className="h-4 w-4" /> },
      { id: "expenses", label: "Gastos", icon: <TrendingDown className="h-4 w-4" /> },
    ],
  },
  {
    label: "Contenido",
    items: [
      { id: "cm", label: "CM", icon: <Megaphone className="h-4 w-4" /> },
      { id: "sellers", label: "Vendedores", icon: <Store className="h-4 w-4" /> },
    ],
  },
  {
    label: "Catálogo",
    items: [
      { id: "store", label: "Tienda", icon: <ShoppingBag className="h-4 w-4" /> },
      { id: "templates", label: "Plantillas", icon: <LayoutTemplate className="h-4 w-4" /> },
      { id: "batches", label: "Lotes QR", icon: <Package className="h-4 w-4" /> },
    ],
  },
  {
    label: "Sistema",
    items: [
      { id: "api", label: "API & Errores", icon: <Server className="h-4 w-4" /> },
      { id: "database", label: "Base de datos", icon: <Database className="h-4 w-4" /> },
      { id: "security", label: "Seguridad", icon: <ShieldAlert className="h-4 w-4" /> },
      { id: "legal", label: "Legal", icon: <FileText className="h-4 w-4" /> },
      { id: "maintenance", label: "Mantenimiento", icon: <Clock className="h-4 w-4" /> },
    ],
  },
];

export const ADMIN_TABS = NAV_GROUPS.flatMap((group) => group.items);

type AdminSidebarProps = {
  tab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  newTickets: number;
  ordersToAttend: number;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
};

function SidebarNav({
  tab,
  onTabChange,
  newTickets,
  ordersToAttend,
  onNavigate,
}: {
  tab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  newTickets: number;
  ordersToAttend: number;
  onNavigate?: () => void;
}) {
  return (
    <nav className="space-y-6 px-3 py-4" aria-label="Administración">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <p className="mb-2 px-3 text-[10px] font-medium uppercase tracking-[0.2em] text-menta/80">
            {group.label}
          </p>
          <div className="space-y-1">
            {group.items.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onTabChange(item.id);
                    onNavigate?.();
                  }}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-full px-2 py-1.5 text-left text-[15px] transition-colors",
                    active
                      ? "bg-amarillo font-medium text-petroleo"
                      : "text-crema/90 hover:bg-white/10 hover:text-crema",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                      active ? "bg-petroleo text-amarillo" : "bg-white/10 text-menta",
                    )}
                  >
                    {item.icon}
                  </span>
                  {item.label}
                  {(item.id === "tickets" ? newTickets : item.id === "orders" ? ordersToAttend : 0) > 0 && (
                    <span
                      className="ml-auto mr-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-[11px] font-medium text-white"
                      aria-label={item.id === "tickets" ? `${newTickets} tickets nuevos` : `${ordersToAttend} pedidos para atender`}
                    >
                      {item.id === "tickets" ? newTickets : ordersToAttend}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function SidebarPanel({ children }: { children: ReactNode }) {
  return (
    <aside id="admin-sidebar" className="flex h-full w-[17.5rem] flex-col bg-petroleo text-crema">
      <div className="border-b border-white/10 px-5 py-5">
        <Link href="/" className="inline-block text-crema" aria-label="Ir al inicio">
          <SosmeLogo className="h-10 w-auto" />
        </Link>
        <p className="mt-3 block w-fit rounded-full bg-menta px-3 py-1 text-[10px] font-medium uppercase tracking-[0.18em] text-petroleo">
          Panel Administración
        </p>
      </div>
      <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
    </aside>
  );
}

export function AdminSidebar({
  tab,
  onTabChange,
  newTickets,
  ordersToAttend,
  mobileOpen,
  onMobileOpenChange,
}: AdminSidebarProps) {
  return (
    <>
      <button
        type="button"
        aria-hidden={!mobileOpen}
        tabIndex={mobileOpen ? 0 : -1}
        className={cn(
          "fixed inset-0 z-40 bg-petroleo/60 transition-opacity duration-150 lg:hidden",
          mobileOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={() => onMobileOpenChange(false)}
      />

      <div
        className={cn(
          "fixed left-0 top-0 z-50 h-[100dvh] transition-transform duration-150 ease-out will-change-transform lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          !mobileOpen && "pointer-events-none lg:pointer-events-auto",
        )}
      >
        <SidebarPanel>
          <SidebarNav
            tab={tab}
            onTabChange={onTabChange}
            newTickets={newTickets}
            ordersToAttend={ordersToAttend}
            onNavigate={() => onMobileOpenChange(false)}
          />
        </SidebarPanel>
      </div>

      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-petroleo/10 bg-crema/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-3">
          <HamburgerButton
            open={mobileOpen}
            controls="admin-sidebar"
            onClick={() => onMobileOpenChange(!mobileOpen)}
          />
          <span className="text-base font-medium text-petroleo">
            {ADMIN_TABS.find((item) => item.id === tab)?.label ?? "Admin"}
          </span>
        </div>
      </div>
    </>
  );
}
