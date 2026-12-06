import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { parseDriveId } from "@/lib/google/drive";
import { setSellerRequestStatus, type SellerRequestStatus } from "@/lib/db/queries-sellers";

const ALLOWED: SellerRequestStatus[] = ["redo", "ready", "editing", "review", "uploaded"];

/** SOSme revisa lo subido: aprobar («lista»), pedir repetir con una nota, o mover de estado. */
export const PATCH = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request, context) => {
  const { id } = (await context.params) ?? {};
  const body = (await request.json().catch(() => null)) as {
    status?: unknown;
    note?: unknown;
    finalLink?: unknown;
    caption?: unknown;
  } | null;
  const status = ALLOWED.find((value) => value === body?.status);
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 500) : "";
  if (!status) return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
  if (status === "redo" && !note) {
    return NextResponse.json({ error: "Contale qué tiene que repetir, con palabras simples" }, { status: 400 });
  }

  const finalDriveId = typeof body?.finalLink === "string" ? parseDriveId(body.finalLink) : null;
  if (status === "ready" && !finalDriveId) {
    return NextResponse.json({ error: "Pegá el link de Drive de la pieza ya lista" }, { status: 400 });
  }
  const caption = typeof body?.caption === "string" ? body.caption.trim().slice(0, 2000) : "";

  const done = await setSellerRequestStatus({
    id: id ?? "",
    status,
    note: status === "redo" ? note : status === "ready" ? "" : undefined,
    finalDriveId: status === "ready" ? finalDriveId! : undefined,
    finalCaption: status === "ready" ? caption : undefined,
    onlyFrom: ["todo", "uploaded", "editing", "review", "ready", "redo"],
  });
  if (!done) return NextResponse.json({ error: "No encontramos el pedido" }, { status: 404 });
  return NextResponse.json({ ok: true });
});
