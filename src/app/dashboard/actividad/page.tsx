"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ScanLogWithProfile } from "@/types/database";
import { ScanLogsList } from "@/components/dashboard/ScanLogsList";

export default function ActividadPage() {
  const [logs, setLogs] = useState<ScanLogWithProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    const res = await fetch("/api/scan-logs");
    if (res.ok) {
      const data = await res.json();
      setLogs(data.logs ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadLogs();
    const interval = setInterval(loadLogs, 15000);
    return () => clearInterval(interval);
  }, [loadLogs]);

  return (
    <main className="mx-auto w-full max-w-xl space-y-4 px-4 py-5 text-petroleo">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1 py-1 text-sm font-semibold text-violeta lg:hidden"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden />
        Ir a panel
      </Link>

      <h1 className="font-titulo text-4xl font-bold">Actividad</h1>

      {loading ? (
        <div className="space-y-3">
          <div className="h-20 animate-pulse rounded-2xl bg-celeste/50" />
          <div className="h-20 animate-pulse rounded-2xl bg-celeste/50" />
        </div>
      ) : (
        <ScanLogsList logs={logs} onRefresh={loadLogs} />
      )}
    </main>
  );
}
