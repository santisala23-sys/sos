"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ScanLogWithProfile } from "@/types/database";
import {
  ActivityPhoto,
  activityTitle,
  hasSharedLocation,
  timeAgo,
} from "@/components/dashboard/activity";
import { cn } from "@/lib/utils/cn";

type ScanLogsListProps = {
  logs: ScanLogWithProfile[];
  onRefresh?: () => void;
  variant?: "open" | "closed";
};

const RECENT_CLOSED = 3;

export function ScanLogsList({ logs, onRefresh, variant = "open" }: ScanLogsListProps) {
  const [closingAll, setClosingAll] = useState(false);

  const closed = logs.filter((log) => Boolean(log.read_at));
  // Los SOS primero; el resto queda del más nuevo al más viejo.
  const open = logs
    .filter((log) => !log.read_at)
    .sort((a, b) => Number(b.alert_type === "sos") - Number(a.alert_type === "sos"));

  async function closeAllLogs() {
    setClosingAll(true);
    try {
      const res = await fetch("/api/scan-logs/mark-all-read", { method: "POST" });
      if (res.ok) onRefresh?.();
    } finally {
      setClosingAll(false);
    }
  }

  if (variant === "closed") {
    return closed.length === 0 ? (
      <Empty>Todavía no hay nada resuelto.</Empty>
    ) : (
      <Rows logs={closed} old />
    );
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <SectionTitle>Ahora</SectionTitle>
        {open.length === 0 ? (
          <Empty>No hay nada pendiente. Si escanean un QR, aparece acá.</Empty>
        ) : (
          <Rows logs={open} />
        )}
      </section>

      {closed.length > 0 && (
        <section className="space-y-3">
          <SectionTitle>Anteriores</SectionTitle>
          <Rows logs={closed.slice(0, RECENT_CLOSED)} old />
        </section>
      )}

      <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-semibold text-violeta">
        {closed.length > RECENT_CLOSED && (
          <Link href="/dashboard/actividad/cerradas" className="py-2 underline underline-offset-2">
            Ver todas las anteriores
          </Link>
        )}
        {open.length > 1 && (
          <button
            type="button"
            disabled={closingAll}
            onClick={() => void closeAllLogs()}
            className="py-2 underline underline-offset-2 disabled:opacity-50"
          >
            {closingAll ? "Guardando..." : "Marcar todo como resuelto"}
          </button>
        )}
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-bold uppercase tracking-widest text-petroleo/70">{children}</h2>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-petroleo/20 bg-white px-5 py-8 text-center text-petroleo/75">
      {children}
    </p>
  );
}

function Rows({ logs, old = false }: { logs: ScanLogWithProfile[]; old?: boolean }) {
  return (
    <ul className="space-y-3">
      {logs.map((log) => {
        const isSos = log.alert_type === "sos";
        const messages = log.public_messages ?? 0;
        return (
          <li key={log.id}>
            <Link
              href={`/dashboard/logs/${log.id}`}
              className={cn(
                "flex items-center gap-3 rounded-2xl border bg-white text-petroleo transition hover:bg-crema",
                old ? "border-celeste p-2.5" : "border-2 p-3",
                !old && (isSos ? "border-red-700 bg-red-50 hover:bg-red-50" : "border-violeta"),
              )}
            >
              <ActivityPhoto
                logId={log.id}
                name={log.beneficiary_name}
                className={old ? "h-10 w-10" : "h-14 w-14"}
              />
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "block truncate font-titulo font-bold leading-tight",
                    old ? "text-lg" : "text-2xl",
                  )}
                >
                  {log.beneficiary_name}
                </span>
                <span className={cn("block text-sm", !old && isSos && "font-bold text-red-700")}>
                  {activityTitle(log)}
                </span>
                <span className="block text-xs text-petroleo/70">
                  {timeAgo(log.scanned_at)}
                  {!old && messages > 0 && ` · ${messages} ${messages === 1 ? "mensaje" : "mensajes"}`}
                  {!old && isSos && hasSharedLocation(log) && " · ver dónde está"}
                </span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
