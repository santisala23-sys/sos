"use client";

import { Bell } from "lucide-react";

type AlertBannerProps = {
  unreadCount: number;
};

export function AlertBanner({ unreadCount }: AlertBannerProps) {
  if (unreadCount === 0) return null;

  return (
    <div
      role="status"
      className="flex items-center gap-4 overflow-hidden rounded-2xl border-2 border-red-300/80 bg-gradient-to-r from-red-50 via-rose-50 to-red-50 p-5 shadow-lg shadow-red-500/15"
    >
      <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white shadow-lg shadow-red-500/40">
        <Bell className="h-5 w-5" aria-hidden />
        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[10px] font-black text-red-600 shadow">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-lg font-bold text-red-950">
          {unreadCount === 1
            ? "Tenés 1 alerta nueva"
            : `Tenés ${unreadCount} alertas nuevas`}
        </p>
        <p className="mt-0.5 text-sm text-red-800/90">
          Revisá las alertas debajo en la lista de actividades.
        </p>
      </div>
    </div>
  );
}