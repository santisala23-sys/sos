import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import {
  getNeonStats,
  NEON_FREE_LIMITS,
  NEON_STATS_CACHE_SECONDS,
} from "@/lib/admin/neon-stats";

export const GET = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request) => {
  const refresh = new URL(request.url).searchParams.get("refresh") === "true";
  try {
    const stats = await getNeonStats({ refresh });
    return NextResponse.json({
      ...stats,
      limits: NEON_FREE_LIMITS,
      cacheSeconds: NEON_STATS_CACHE_SECONDS,
    });
  } catch (error) {
    console.error("[admin/neon-stats]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudieron leer las métricas" },
      { status: 502 },
    );
  }
});
