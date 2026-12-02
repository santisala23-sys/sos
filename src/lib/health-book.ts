/** Fechas y estados del calendario de la libreta. Todo en "YYYY-MM-DD" local. */
import type { PetPreventiveItem, PreventiveKind } from "@/types/database";
import { formatVisitDate } from "@/lib/pet-medical";

/** Con cuántos días de anticipación algo pasa a "para hacer pronto". */
export const SOON_DAYS = 30;

export type DueStatus = "overdue" | "soon" | "later" | "none";

function toIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayIso(): string {
  return toIso(new Date());
}

export function daysFromToday(iso: string): number {
  const ms = Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${todayIso()}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export function addToIso(iso: string, { days = 0, months = 0 }): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return "";
  // Sumar meses sin que 31 de enero + 1 mes termine en marzo.
  const lastDay = new Date(y, m - 1 + months + 1, 0).getDate();
  return toIso(new Date(y, m - 1 + months, Math.min(d, lastDay) + days));
}

export function dueStatus(item: Pick<PetPreventiveItem, "next_due_at">): DueStatus {
  if (!item.next_due_at) return "none";
  const days = daysFromToday(item.next_due_at);
  if (days < 0) return "overdue";
  return days <= SOON_DAYS ? "soon" : "later";
}

export function describeDue(item: Pick<PetPreventiveItem, "next_due_at" | "kind">): string {
  if (!item.next_due_at) return "Sin próxima fecha";
  const days = daysFromToday(item.next_due_at);
  const verb = item.kind === "checkup" ? "Era" : "Venció";
  if (days === -1) return `${verb} ayer`;
  if (days < 0) {
    return days >= -60 ? `${verb} hace ${-days} días` : `${verb} el ${formatVisitDate(item.next_due_at)}`;
  }
  if (days === 0) return "Toca hoy";
  if (days === 1) return "Toca mañana";
  if (days <= SOON_DAYS) return `Toca en ${days} días`;
  return `Próxima: ${formatVisitDate(item.next_due_at)}`;
}

export function applyActionLabel(kind: PreventiveKind): string {
  return kind === "checkup" ? "Marcar como hecho" : "Marcar como aplicada";
}

/** Lo vencido y lo más cercano primero; lo que no tiene fecha, al final. */
export function sortByDue(items: PetPreventiveItem[]): PetPreventiveItem[] {
  return [...items].sort(
    (a, b) =>
      (a.next_due_at ?? "9999").localeCompare(b.next_due_at ?? "9999") ||
      a.name.localeCompare(b.name),
  );
}

export function formatKg(kg: number): string {
  return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(kg);
}
