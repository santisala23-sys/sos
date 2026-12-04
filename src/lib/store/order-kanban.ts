import type { StoreOrderStatus } from "@/lib/store/product-types";

export const KANBAN_COLUMNS: { id: string; label: string; statuses: StoreOrderStatus[] }[] = [
  { id: "cotizar", label: "A cotizar", statuses: ["quoting", "pending"] },
  { id: "pago", label: "Esperando pago", statuses: ["awaiting_payment"] },
  { id: "despachar", label: "Para despachar", statuses: ["paid", "preparing"] },
  { id: "cerrados", label: "Enviados y cerrados", statuses: ["shipped", "delivered", "cancelled", "contacted", "confirmed"] },
];

const COLUMN_DEFAULT_STATUS: Record<string, StoreOrderStatus> = {
  cotizar: "quoting",
  pago: "awaiting_payment",
  despachar: "paid",
  cerrados: "shipped",
};

export function kanbanColumnForStatus(status: StoreOrderStatus): string {
  return KANBAN_COLUMNS.find((col) => col.statuses.includes(status))?.id ?? "cerrados";
}

export function defaultStatusForKanbanColumn(columnId: string): StoreOrderStatus {
  return COLUMN_DEFAULT_STATUS[columnId] ?? "quoting";
}

export function orderFitsKanbanColumn(status: StoreOrderStatus, columnId: string): boolean {
  const col = KANBAN_COLUMNS.find((c) => c.id === columnId);
  return col?.statuses.includes(status) ?? false;
}