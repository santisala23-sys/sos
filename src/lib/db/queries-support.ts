import { getSql } from "@/lib/db/index";
import { ensureDeferredMigrations } from "@/lib/db/ensure-schema";
import type { TicketCategory, TicketStatus } from "@/lib/support/tickets";

export type SupportTicketRow = {
  id: string;
  ticket_number: number;
  user_id: string;
  email: string;
  full_name: string | null;
  category: TicketCategory;
  message: string;
  contact_phone: string | null;
  page_path: string | null;
  status: TicketStatus;
  admin_note: string;
  created_at: string;
  updated_at: string;
};

export type TicketCounts = Record<TicketStatus, number>;

export async function createSupportTicket(input: {
  userId: string;
  category: TicketCategory;
  message: string;
  contactPhone: string | null;
  pagePath: string | null;
}): Promise<{ id: string; ticket_number: number }> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO support_tickets (user_id, category, message, contact_phone, page_path)
    VALUES (${input.userId}, ${input.category}, ${input.message}, ${input.contactPhone}, ${input.pagePath})
    RETURNING id, ticket_number
  `;
  return rows[0] as { id: string; ticket_number: number };
}

export async function listSupportTickets(
  status: TicketStatus | null,
  limit = 300,
): Promise<SupportTicketRow[]> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT t.*, u.email, u.full_name
    FROM support_tickets t
    JOIN users u ON u.id = t.user_id
    WHERE ${status}::text IS NULL OR t.status = ${status}
    ORDER BY t.created_at DESC
    LIMIT ${limit}
  `;
  return rows as SupportTicketRow[];
}

export async function countSupportTickets(): Promise<TicketCounts> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = (await sql`
    SELECT status, COUNT(*)::int AS total FROM support_tickets GROUP BY status
  `) as { status: TicketStatus; total: number }[];
  const counts: TicketCounts = { nuevo: 0, en_curso: 0, resuelto: 0 };
  for (const row of rows) counts[row.status] = Number(row.total);
  return counts;
}

export async function updateSupportTicket(
  id: string,
  patch: { status?: TicketStatus; adminNote?: string },
): Promise<boolean> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    UPDATE support_tickets
    SET status = COALESCE(${patch.status ?? null}, status),
        admin_note = COALESCE(${patch.adminNote ?? null}, admin_note),
        updated_at = NOW()
    WHERE id = ${id}
    RETURNING id
  `;
  return rows.length > 0;
}

export async function deleteSupportTicketsByUser(userId: string): Promise<void> {
  await ensureDeferredMigrations();
  const sql = getSql();
  await sql`DELETE FROM support_tickets WHERE user_id = ${userId}`;
}

export async function listSupportTicketsByUser(userId: string) {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT ticket_number, category, message, contact_phone, status, created_at
    FROM support_tickets
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
  `;
  return rows as Record<string, unknown>[];
}
