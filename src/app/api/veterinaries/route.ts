import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { listActiveVeterinaries } from "@/lib/db/queries-veterinaries";

/** Lista pública de veterinarias activas (activación de QR mascota). */
export const GET = withApi({ rateLimit: "api" }, async () => {
  const veterinaries = await listActiveVeterinaries();
  return NextResponse.json({ veterinaries });
});