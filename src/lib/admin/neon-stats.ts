import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import { getSql } from "@/lib/db/index";

const NEON_API_BASE = "https://console.neon.tech/api/v2";
const CACHE_SECONDS = 15 * 60;
const CACHE_TAG = "admin-neon-stats";
const BYTES_PER_MB = 1024 * 1024;

/** Límites de referencia del Free Plan de Neon. */
export const NEON_FREE_LIMITS = {
  storageMb: 512,
  computeCuHrs: 190,
  transferMb: 5120,
} as const;

export type NeonUsage = {
  computeCuHrs: number;
  storageMb: number | null;
  transferMb: number | null;
  periodStart: string | null;
  periodEnd: string | null;
};

export type NeonTableSize = {
  name: string;
  totalMb: number;
  dataMb: number;
  indexMb: number;
};

export type NeonStats = {
  usage: NeonUsage | null;
  usageError: string | null;
  tables: NeonTableSize[];
  tablesError: string | null;
  fetchedAt: string;
};

type NeonProjectResponse = {
  project?: {
    compute_time_seconds?: number;
    synthetic_storage_size?: number;
    data_transfer_bytes?: number;
    consumption_period_start?: string;
    consumption_period_end?: string;
  };
};

function toMb(bytes: number | undefined | null): number | null {
  return typeof bytes === "number" ? bytes / BYTES_PER_MB : null;
}

async function fetchNeonUsage(): Promise<NeonUsage> {
  const apiKey = process.env.NEON_API_KEY;
  const projectId = process.env.NEON_PROJECT_ID;
  if (!apiKey || !projectId) {
    throw new Error("Faltan NEON_API_KEY o NEON_PROJECT_ID en las variables de entorno");
  }

  const res = await fetch(`${NEON_API_BASE}/projects/${encodeURIComponent(projectId)}`, {
    headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`La API de Neon respondió ${res.status}`);
  }

  const { project } = (await res.json()) as NeonProjectResponse;
  if (!project) throw new Error("La API de Neon no devolvió el proyecto");

  return {
    computeCuHrs: (project.compute_time_seconds ?? 0) / 3600,
    storageMb: toMb(project.synthetic_storage_size),
    transferMb: toMb(project.data_transfer_bytes),
    periodStart: project.consumption_period_start ?? null,
    periodEnd: project.consumption_period_end ?? null,
  };
}

async function fetchTopTables(): Promise<NeonTableSize[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT
      relname AS name,
      pg_total_relation_size(relid)::float8 AS total_bytes,
      pg_relation_size(relid)::float8 AS data_bytes,
      pg_indexes_size(relid)::float8 AS index_bytes
    FROM pg_statio_user_tables
    ORDER BY pg_total_relation_size(relid) DESC
    LIMIT 5
  `) as { name: string; total_bytes: number; data_bytes: number; index_bytes: number }[];

  return rows.map((row) => ({
    name: row.name,
    totalMb: row.total_bytes / BYTES_PER_MB,
    dataMb: row.data_bytes / BYTES_PER_MB,
    indexMb: row.index_bytes / BYTES_PER_MB,
  }));
}

function errorMessage(reason: unknown): string {
  return reason instanceof Error ? reason.message : "Error desconocido";
}

async function collectNeonStats(): Promise<NeonStats> {
  const [usage, tables] = await Promise.allSettled([fetchNeonUsage(), fetchTopTables()]);
  if (usage.status === "rejected" && tables.status === "rejected") {
    // Sin datos no se cachea: el próximo pedido reintenta.
    throw new Error(`${errorMessage(usage.reason)} · ${errorMessage(tables.reason)}`);
  }

  return {
    usage: usage.status === "fulfilled" ? usage.value : null,
    usageError: usage.status === "rejected" ? errorMessage(usage.reason) : null,
    tables: tables.status === "fulfilled" ? tables.value : [],
    tablesError: tables.status === "rejected" ? errorMessage(tables.reason) : null,
    fetchedAt: new Date().toISOString(),
  };
}

// El Data Cache se comparte entre instancias: abrir el panel no despierta la base.
const getCachedNeonStats = unstable_cache(collectNeonStats, [CACHE_TAG], {
  revalidate: CACHE_SECONDS,
  tags: [CACHE_TAG],
});

export async function getNeonStats({ refresh = false } = {}): Promise<NeonStats> {
  if (refresh) revalidateTag(CACHE_TAG, { expire: 0 });
  return getCachedNeonStats();
}

export const NEON_STATS_CACHE_SECONDS = CACHE_SECONDS;
