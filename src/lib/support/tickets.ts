export const TICKET_CATEGORIES = [
  { id: "qr", label: "Mi QR o producto" },
  { id: "alertas", label: "Alertas y ubicación" },
  { id: "cuenta", label: "Mi cuenta" },
  { id: "compra", label: "Compra o envío" },
  { id: "otro", label: "Otra cosa" },
] as const;

export const TICKET_STATUSES = [
  { id: "nuevo", label: "Nuevo" },
  { id: "en_curso", label: "En curso" },
  { id: "resuelto", label: "Resuelto" },
] as const;

export type TicketCategory = (typeof TICKET_CATEGORIES)[number]["id"];
export type TicketStatus = (typeof TICKET_STATUSES)[number]["id"];

export const TICKET_MESSAGE_MIN = 10;
export const TICKET_MESSAGE_MAX = 2000;

export function isTicketCategory(value: unknown): value is TicketCategory {
  return TICKET_CATEGORIES.some((c) => c.id === value);
}

export function isTicketStatus(value: unknown): value is TicketStatus {
  return TICKET_STATUSES.some((s) => s.id === value);
}

export function ticketCategoryLabel(id: string): string {
  return TICKET_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}
