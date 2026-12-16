"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Check, Navigation } from "lucide-react";
import type { ScanLogWithProfile } from "@/types/database";
import { ScanLocationMap } from "@/components/dashboard/ScanLocationMap";
import { ActivityPhoto, hasSharedLocation, timeAgo } from "@/components/dashboard/activity";
import { ScanMessageThread } from "@/components/shared/ScanMessageThread";
import { describeAccuracy, POOR_ACCURACY_M } from "@/lib/utils/geolocation";
import { formatDateTime } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

type LogDetailViewProps = {
  log: ScanLogWithProfile;
};

const ASK_LOCATION =
  "Hola, soy de la familia. ¿Nos compartís la ubicación? Tocá «Enviar mi ubicación» en esta página.";

const BIG_BUTTON =
  "flex w-full items-center justify-center gap-2 rounded-full px-5 py-3.5 text-lg font-bold transition disabled:opacity-60";

export function LogDetailView({ log }: LogDetailViewProps) {
  const router = useRouter();
  const [closing, setClosing] = useState(false);
  const [asked, setAsked] = useState<"no" | "sending" | "sent" | "error">("no");
  const shared = hasSharedLocation(log);
  const accuracy = log.location_accuracy_m ?? null;
  const isPoor = shared && accuracy != null && accuracy > POOR_ACCURACY_M;
  const lat = Number(log.latitude);
  const lng = Number(log.longitude);
  const isSos = log.alert_type === "sos";
  const name = log.beneficiary_name;

  const title = isSos
    ? `${name} pide ayuda (SOS)`
    : shared
      ? "Compartieron dónde está"
      : `Escanearon el QR de ${name}`;
  const detail = !shared
    ? "todavía no compartieron la ubicación"
    : isPoor
      ? `ubicación poco precisa (${describeAccuracy(accuracy!)})`
      : accuracy != null
        ? `precisión ${describeAccuracy(accuracy)}`
        : "ubicación exacta";

  async function closeAndReturn() {
    setClosing(true);
    try {
      await fetch(`/api/scan-logs/${log.id}`, { method: "PATCH" });
      router.push("/dashboard/actividad");
    } finally {
      setClosing(false);
    }
  }

  async function askLocation() {
    setAsked("sending");
    try {
      const res = await fetch(`/api/scan-logs/${log.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: ASK_LOCATION }),
      });
      setAsked(res.ok ? "sent" : "error");
    } catch {
      setAsked("error");
    }
  }

  return (
    <main className="mx-auto w-full max-w-xl space-y-3 px-4 py-4 text-petroleo">
      <header className="flex items-center gap-3">
        <Link
          href="/dashboard/actividad"
          aria-label="Volver a actividad"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-celeste bg-white"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Link>
        <ActivityPhoto logId={log.id} name={name} className="h-11 w-11" />
        <h1 className="min-w-0 truncate font-titulo text-3xl font-bold">{name}</h1>
      </header>

      <section
        className={cn(
          "rounded-2xl px-4 py-3",
          isSos ? "bg-red-700 text-white" : shared ? "bg-menta" : "bg-amarillo",
        )}
      >
        <h2 className="font-titulo text-2xl font-bold leading-tight">{title}</h2>
        <p className="text-sm" title={formatDateTime(log.scanned_at)}>
          {timeAgo(log.scanned_at)} · {detail}
        </p>
      </section>

      {shared ? (
        <>
          <div className="overflow-hidden rounded-2xl border border-celeste">
            <ScanLocationMap latitude={lat} longitude={lng} className="h-64 w-full sm:h-80" />
          </div>
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(BIG_BUTTON, "bg-violeta text-white")}
          >
            <Navigation className="h-5 w-5" aria-hidden />
            Cómo llegar
          </a>
        </>
      ) : (
        !log.read_at && (
          <>
            <button
              type="button"
              disabled={asked === "sending" || asked === "sent"}
              onClick={() => void askLocation()}
              className={cn(BIG_BUTTON, "bg-violeta text-white")}
            >
              {asked === "sent" ? "Pedido enviado por chat" : "Pedirles la ubicación por chat"}
            </button>
            {asked === "error" && (
              <p className="text-center text-sm text-red-700" role="alert">
                No se pudo enviar. Probá de nuevo.
              </p>
            )}
          </>
        )
      )}

      <section className="space-y-2 rounded-2xl bg-celeste p-3">
        <h2 className="font-titulo text-xl font-bold">Chat con quien escaneó</h2>
        <ScanMessageThread scanLogId={log.id} mode="tutor" compact />
      </section>

      <div className="space-y-1.5 pt-6 text-center">
        {log.read_at ? (
          <p className="text-sm text-petroleo/70">Resuelto el {formatDateTime(log.read_at)}.</p>
        ) : (
          <>
            <button
              type="button"
              disabled={closing}
              onClick={() => void closeAndReturn()}
              className={cn(BIG_BUTTON, "border border-petroleo bg-white")}
            >
              <Check className="h-5 w-5" aria-hidden />
              {closing ? "Guardando..." : "Ya está resuelto"}
            </button>
            <p className="text-xs text-petroleo/70">No se borra: queda en el historial.</p>
          </>
        )}
      </div>
    </main>
  );
}
