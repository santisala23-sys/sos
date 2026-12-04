/** Filtro por fecha de CM. Las fechas de las piezas son "AAAA-MM-DD HH:MM" en hora de Argentina. */
export type CmPeriod =
  | { kind: "proximas" | "hoy" | "semana" | "todas" }
  | { kind: "mes"; month: string }
  | { kind: "rango"; from: string; to: string };

export function argentinaToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(now);
}

function addDays(day: string, days: number): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function weekStart(day: string): string {
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}

export function isInPeriod(fecha: string, period: CmPeriod, today: string): boolean {
  const day = fecha.slice(0, 10);
  switch (period.kind) {
    case "todas":
      return true;
    case "proximas":
      // Sin fecha cuenta como pendiente de programar.
      return !day || day >= today;
    case "hoy":
      return day === today;
    case "semana":
      return day >= weekStart(today) && day <= addDays(weekStart(today), 6);
    case "mes":
      return day.startsWith(period.month);
    case "rango":
      return Boolean(day) && (!period.from || day >= period.from) && (!period.to || day <= period.to);
  }
}
