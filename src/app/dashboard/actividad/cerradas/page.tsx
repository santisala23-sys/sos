"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ScanLogWithProfile } from "@/types/database";
import { ScanLogsList } from "@/components/dashboard/ScanLogsList";

export default function ClosedActividadPage() {
  const [logs, setLogs] = useState<ScanLogWithProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/scan-logs");
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs ?? []);
      }
      setLoading(false);
    }
    void load();
  }, []);

  return (
    <main className="mx-auto w-full max-w-xl space-y-4 px-4 py-5 text-petroleo">
      <Link
        href="/dashboard/actividad"
        className="inline-flex items-center gap-1 py-1 text-sm font-semibold text-violeta"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden />
        Volver a actividad
      </Link>

      <h1 className="font-titulo text-4xl font-bold">Anteriores</h1>

      {loading ? (
        <div className="h-20 animate-pulse rounded-2xl bg-celeste/50" />
      ) : (
        <ScanLogsList logs={logs} variant="closed" />
      )}
    </main>
  );
}
