const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

function parts(day: string) {
  const date = new Date(`${day}T12:00:00Z`);
  return { weekday: WEEKDAYS[date.getUTCDay()]!, number: date.getUTCDate(), month: MONTHS[date.getUTCMonth()]! };
}

export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** «Hoy», «Mañana» o «martes 8»: como lo diría una persona. */
export function dayLabel(day: string, today: string): string {
  if (day === today) return "Hoy";
  if (day === addDays(today, 1)) return "Mañana";
  if (day === addDays(today, -1)) return "Ayer";
  const { weekday, number } = parts(day);
  return `${weekday[0]!.toUpperCase()}${weekday.slice(1)} ${number}`;
}

export function monthName(month: string): string {
  const { month: name } = parts(`${month}-01`);
  return `${name[0]!.toUpperCase()}${name.slice(1)} ${month.slice(0, 4)}`;
}

export function shiftMonth(month: string, delta: number): string {
  const date = new Date(`${month}-01T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date.toISOString().slice(0, 7);
}

/** «20/12» para los vencimientos. */
export function shortDate(day: string): string {
  const [, month, number] = day.split("-");
  return `${Number(number)}/${Number(month)}`;
}
