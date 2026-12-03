import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { countSupportTickets, listSupportTickets } from "@/lib/db/queries-support";
import { isTicketStatus } from "@/lib/support/tickets";

export const GET = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request) => {
  const status = new URL(request.url).searchParams.get("status");
  const [tickets, counts] = await Promise.all([
    listSupportTickets(isTicketStatus(status) ? status : null),
    countSupportTickets(),
  ]);
  return NextResponse.json({ tickets, counts });
});
