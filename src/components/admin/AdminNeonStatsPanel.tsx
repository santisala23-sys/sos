"use client";

import { useCallback, useEffect, useState } from "react";
import { Cpu, Database, HardDrive, Network, RefreshCw } from "lucide-react";
import { AdminLoading, AdminSectionCard } from "@/components/admin/AdminUiParts";
import { adminUi } from "@/components/admin/adminUi";
import { formatDateTime } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

type NeonStatsResponse = {
  usage: {
    computeCuHrs: number;
    storageMb: number | null;
    transferMb: number | null;
    periodStart: string | null;
    periodEnd: string | null;
  } | null;
  usageError: string | null;
  tables: { name: string; totalMb: number; dataMb: number; indexMb: number }[];
  tablesError: string | null;
  fetchedAt: string;
  limits: { storageMb: number; computeCuHrs: number; transferMb: number };
  cacheSeconds: number;
};

const WARN_RATIO = 0.8;
const DAY_MS = 24 * 60 * 60 * 1000;

function formatMb(mb: number): string {
  return mb >= 100 ? `${mb.toFixed(0)} MB` : `${mb.toFixed(2)} MB`;
}

function computeProjection(cuHrs: number, periodStart: string | null, periodEnd: string | null) {
  const now = new Date();
  const start = periodStart
    ? new Date(periodStart)
    : new Date(now.getFullYear(), now.getMonth(), 1);
  const end = periodEnd
    ? new Date(periodEnd)
    : new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const elapsedDays = Math.max((now.getTime() - start.getTime()) / DAY_MS, 1 / 24);
  const totalDays = Math.max((end.getTime() - start.getTime()) / DAY_MS, 1);
  const dailyAvg = cuHrs / elapsedDays;
  return { dailyAvg, projected: dailyAvg * totalDays };
}

function UsageBar({
  icon,
  label,
  used,
  limit,
  unit,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  used: number | null;
  limit: number;
  unit: string;
  hint?: React.ReactNode;
}) {
  const ratio = used == null ? 0 : used / limit;
  const warn = ratio >= WARN_RATIO;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-medium text-petroleo">
          {icon}
          {label}
        </p>
        <p className={cn("text-sm tabular-nums", warn ? "font-semibold text-red-700" : "text-neutral-600")}>
          {used == null ? "Sin dato" : `${used.toFixed(2)} / ${limit} ${unit}`}
          {used != null && ` · ${Math.round(ratio * 100)}%`}
        </p>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-neutral-100">
        <div
          className={cn("h-full rounded-full transition-all", warn ? "bg-red-500" : "bg-violeta")}
          style={{ width: `${Math.min(ratio, 1) * 100}%` }}
        />
      </div>
      {warn && (
        <p className="text-xs font-medium text-red-700">
          Superaste el 80% del límite del plan gratuito.
        </p>
      )}
      {hint}
    </div>
  );
}

export function AdminNeonStatsPanel() {
  const [stats, setStats] = useState<NeonStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (refresh: boolean) => {
    try {
      const res = await fetch(`/api/admin/neon-stats${refresh ? "?refresh=true" : ""}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudieron cargar las métricas");
      setStats(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cargar");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const first = window.setTimeout(() => void load(false), 0);
    return () => window.clearTimeout(first);
  }, [load]);

  if (loading) return <AdminLoading label="Cargando métricas de Neon..." />;

  const usage = stats?.usage ?? null;
  const limits = stats?.limits;
  const projection = usage
    ? computeProjection(usage.computeCuHrs, usage.periodStart, usage.periodEnd)
    : null;
  const projectionWarn =
    projection && limits ? projection.projected >= limits.computeCuHrs * WARN_RATIO : false;

  return (
    <div className="space-y-6">
      <div className={adminUi.toolbar}>
        <p className="text-sm text-neutral-600">
          {stats
            ? `Última actualización: ${formatDateTime(stats.fetchedAt)} · se guarda ${Math.round(stats.cacheSeconds / 60)} min en caché`
            : "Sin datos todavía"}
        </p>
        <button
          type="button"
          className={adminUi.refreshBtn}
          disabled={refreshing}
          onClick={() => {
            setRefreshing(true);
            void load(true);
          }}
        >
          <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} aria-hidden />
          {refreshing ? "Actualizando..." : "Actualizar ahora"}
        </button>
      </div>

      {error && <p className={adminUi.alertError}>{error}</p>}

      {stats && limits && (
        <div className="grid gap-6 xl:grid-cols-2">
          <AdminSectionCard
            title="Consumo del plan gratuito"
            subtitle={
              usage?.periodStart
                ? `Ciclo desde ${formatDateTime(usage.periodStart)}`
                : "Ciclo de facturación actual"
            }
            icon={<Database className="h-5 w-5" />}
          >
            {stats.usageError ? (
              <p className={adminUi.alertWarning}>{stats.usageError}</p>
            ) : (
              <div className="space-y-6">
                <UsageBar
                  icon={<HardDrive className="h-4 w-4 text-violeta" aria-hidden />}
                  label="Almacenamiento"
                  used={usage?.storageMb ?? null}
                  limit={limits.storageMb}
                  unit="MB"
                />
                <UsageBar
                  icon={<Cpu className="h-4 w-4 text-violeta" aria-hidden />}
                  label="Cómputo"
                  used={usage?.computeCuHrs ?? null}
                  limit={limits.computeCuHrs}
                  unit="CU-hrs"
                  hint={
                    projection && (
                      <p className={cn("text-xs", projectionWarn ? "font-medium text-red-700" : "text-neutral-500")}>
                        Promedio {projection.dailyAvg.toFixed(2)} CU-hrs por día · proyección a fin
                        de ciclo: {projection.projected.toFixed(1)} CU-hrs
                      </p>
                    )
                  }
                />
                <UsageBar
                  icon={<Network className="h-4 w-4 text-violeta" aria-hidden />}
                  label="Transferencia de red"
                  used={usage?.transferMb ?? null}
                  limit={limits.transferMb}
                  unit="MB"
                />
              </div>
            )}
          </AdminSectionCard>

          <AdminSectionCard
            title="Tablas más pesadas"
            subtitle="Top 5 por tamaño total (datos + índices)"
            icon={<HardDrive className="h-5 w-5" />}
          >
            {stats.tablesError ? (
              <p className={adminUi.alertWarning}>{stats.tablesError}</p>
            ) : (
              <div className={adminUi.tableWrap}>
                <table className="w-full text-left">
                  <thead className={adminUi.tableHead}>
                    <tr>
                      <th className="px-4 py-3">Tabla</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3 text-right">Datos</th>
                      <th className="px-4 py-3 text-right">Índices</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-petroleo/5">
                    {stats.tables.map((table) => (
                      <tr key={table.name} className={adminUi.tableRow}>
                        <td className={cn(adminUi.tableCell, "font-mono text-xs")}>{table.name}</td>
                        <td className={cn(adminUi.tableCell, "text-right tabular-nums font-medium")}>
                          {formatMb(table.totalMb)}
                        </td>
                        <td className={cn(adminUi.tableCell, "text-right tabular-nums")}>
                          {formatMb(table.dataMb)}
                        </td>
                        <td className={cn(adminUi.tableCell, "text-right tabular-nums")}>
                          {formatMb(table.indexMb)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </AdminSectionCard>
        </div>
      )}
    </div>
  );
}
