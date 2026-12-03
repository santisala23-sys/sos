import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { updateSupportTicket } from "@/lib/db/queries-support";
import { isTicketStatus } from "@/lib/support/tickets";
import { isUuid } from "@/lib/utils/uuid";

export const PATCH = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request, context) => {
  const id = (await context.params)?.id;
  if (!id || !isUuid(id)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  let body: { status?: unknown; admin_note?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  if (body.status !== undefined && !isTicketStatus(body.status)) {
    return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
  }
  if (body.admin_note !== undefined && (typeof body.admin_note !== "string" || body.admin_note.length > 2000)) {
    return NextResponse.json({ error: "Nota inválida" }, { status: 400 });
  }

  const ok = await updateSupportTicket(id, {
    status: isTicketStatus(body.status) ? body.status : undefined,
    adminNote: typeof body.admin_note === "string" ? body.admin_note.trim() : undefined,
  });
  if (!ok) {
    return NextResponse.json({ error: "Ticket no encontrado" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
});
