import type { ScanLogWithProfile } from "@/types/database";
import { cn } from "@/lib/utils/cn";

export function hasSharedLocation(log: ScanLogWithProfile): boolean {
  return log.latitude != null && log.longitude != null && !log.location_is_approximate;
}

export function activityTitle(log: ScanLogWithProfile): string {
  if (log.alert_type === "sos") return "Pide ayuda (SOS)";
  return hasSharedLocation(log) ? "Compartieron dónde está" : "Escanearon el QR";
}

const TIME_ZONE = "America/Argentina/Buenos_Aires";

/** "hace 3 min", "hace 2 h", "ayer, 18:40" o "12 dic, 11:05". */
export function timeAgo(iso: string): string {
  const date = new Date(iso);
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "recién";
  if (minutes < 60) return `hace ${minutes} min`;
  if (minutes < 60 * 12) return `hace ${Math.floor(minutes / 60)} h`;

  const day = (d: Date) => d.toLocaleDateString("es-AR", { timeZone: TIME_ZONE });
  const time = date.toLocaleTimeString("es-AR", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  if (day(date) === day(new Date())) return `hoy, ${time}`;
  if (day(date) === day(new Date(Date.now() - 86400000))) return `ayer, ${time}`;
  const short = date.toLocaleDateString("es-AR", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
  });
  return `${short}, ${time}`;
}

/** Foto del perfil; si no tiene, queda la inicial de fondo. */
export function ActivityPhoto({
  logId,
  name,
  className,
}: {
  logId: string;
  name: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-celeste font-titulo text-xl font-bold text-petroleo",
        className,
      )}
      aria-hidden
    >
      {name.slice(0, 1).toUpperCase()}
      <span
        className="absolute inset-0 bg-cover bg-[position:50%_25%]"
        style={{ backgroundImage: `url(/api/scan-logs/${logId}/avatar)` }}
      />
    </span>
  );
}
