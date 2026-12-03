import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { createSupportTicket } from "@/lib/db/queries-support";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  TICKET_MESSAGE_MAX,
  TICKET_MESSAGE_MIN,
  isTicketCategory,
} from "@/lib/support/tickets";

export const POST = withApi({ rateLimit: "api" }, async (request, _context, meta) => {
  if (!meta.userId) {
    return NextResponse.json({ error: "Iniciá sesión para reportar un problema" }, { status: 401 });
  }

  let body: { category?: unknown; message?: unknown; phone?: unknown; page?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (message.length < TICKET_MESSAGE_MIN || message.length > TICKET_MESSAGE_MAX) {
    return NextResponse.json(
      { error: `Contanos qué pasó (entre ${TICKET_MESSAGE_MIN} y ${TICKET_MESSAGE_MAX} caracteres)` },
      { status: 400 },
    );
  }

  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  if (phone.length > 40) {
    return NextResponse.json({ error: "El teléfono es demasiado largo" }, { status: 400 });
  }

  // Por cuenta y no por IP: solo se descuenta cuando el reporte es válido.
  const limit = await checkRateLimit(`tickets:${meta.userId}`, "tickets");
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Ya recibimos varios reportes tuyos. Probá de nuevo en un rato." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  const ticket = await createSupportTicket({
    userId: meta.userId,
    category: isTicketCategory(body.category) ? body.category : "otro",
    message,
    contactPhone: phone || null,
    pagePath: typeof body.page === "string" ? body.page.slice(0, 200) : null,
  });

  return NextResponse.json({ number: ticket.ticket_number }, { status: 201 });
});
