import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { assertCronSecret } from "@/lib/cron/auth";
import { runCmPublisher } from "@/lib/cm/publisher";

export const maxDuration = 60;

/** Publica en Instagram lo aprobado cuya fecha ya llegó (lo llama un cron cada 5 minutos). */
export const POST = withApi({ rateLimit: "admin", skipLogging: true }, async (request) => {
  if (!assertCronSecret(request)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  return NextResponse.json(await runCmPublisher());
});

export const GET = POST;
