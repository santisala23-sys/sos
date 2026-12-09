import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { isValidSyncToken } from "@/lib/db/queries-cm";
import { listContentRequestsForAdmin } from "@/lib/db/queries-sellers";

/** La Mac pide las tomas que ya se aprobaron para editar. Usa la misma clave que la sincronización de CM. */
export const GET = withApi({ rateLimit: "admin", rateLimitSuffix: "cm-vendedores" }, async (request) => {
  if (!(await isValidSyncToken(request.headers.get("authorization")))) {
    return NextResponse.json({ error: "Clave de sincronización inválida" }, { status: 401 });
  }
  const pedidos = (await listContentRequestsForAdmin()).flatMap((content) =>
    content.assignments
      .filter((item) => item.status === "editing")
      .map((item) => ({
        id: item.id,
        vendedor: item.seller_name,
        titulo: content.title,
        tomas: content.steps.map((step) => {
          const upload = item.uploads.find((u) => u.step_id === step.id);
          return { corte: step.position, texto: step.title, archivo: upload?.drive_file_id ?? null, mime: upload?.mime ?? null };
        }),
      })),
  );
  return NextResponse.json({ pedidos });
});
