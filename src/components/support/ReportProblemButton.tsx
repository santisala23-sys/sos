"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, LifeBuoy, X } from "lucide-react";
import { botonPrimario } from "@/components/landing/ui";
import {
  TICKET_CATEGORIES,
  TICKET_MESSAGE_MAX,
  TICKET_MESSAGE_MIN,
  type TicketCategory,
} from "@/lib/support/tickets";
import { cn } from "@/lib/utils/cn";

const campo =
  "mt-1.5 w-full rounded-2xl border border-petroleo/20 bg-white px-4 py-3 text-base text-petroleo placeholder:text-petroleo/45 focus:border-violeta focus:outline-none focus:ring-2 focus:ring-violeta/25";

const ABRIR_REPORTE = "sosme:reportar";

/** Enlace dentro de una pantalla que abre el mismo formulario que el botón flotante. */
export function ReportProblemTrigger({
  children,
  className,
  category,
}: {
  children: React.ReactNode;
  className?: string;
  category?: TicketCategory;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      className={className}
      onClick={() => window.dispatchEvent(new CustomEvent(ABRIR_REPORTE, { detail: category }))}
    >
      {children}
    </button>
  );
}

/** Botón flotante de la app para reportar un problema; el reporte llega al panel de administración. */
export function ReportProblemButton() {
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [category, setCategory] = useState<TicketCategory>("qr");
  const [message, setMessage] = useState("");
  const [phone, setPhone] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentNumber, setSentNumber] = useState<number | null>(null);

  useEffect(() => {
    function openFromLink(event: Event) {
      const requested = (event as CustomEvent<TicketCategory | undefined>).detail;
      if (requested) setCategory(requested);
      setError(null);
      setSentNumber(null);
      dialog.current?.showModal();
    }
    window.addEventListener(ABRIR_REPORTE, openFromLink);
    return () => window.removeEventListener(ABRIR_REPORTE, openFromLink);
  }, []);

  // En la libreta y en la actividad tapa botones en el celular.
  if (
    pathname.endsWith("/libreta") ||
    pathname.startsWith("/dashboard/actividad") ||
    pathname.startsWith("/dashboard/logs")
  ) {
    return null;
  }

  function open() {
    setError(null);
    setSentNumber(null);
    dialog.current?.showModal();
  }

  function close() {
    dialog.current?.close();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (message.trim().length < TICKET_MESSAGE_MIN) {
      setError("Contanos un poco más para poder ayudarte.");
      return;
    }
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, message, phone, page: pathname }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "No pudimos enviar el reporte. Probá de nuevo.");
        return;
      }
      setSentNumber(data.number);
      setMessage("");
    } catch {
      setError("No hay conexión. Revisá internet y probá de nuevo.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="boton-reporte sobre-barra fixed bottom-5 right-5 z-50 inline-flex h-14 min-w-14 items-center justify-center gap-2 rounded-full bg-violeta font-texto font-medium text-crema shadow-2xl shadow-petroleo/25 transition-transform hover:scale-[1.03] active:scale-[0.98] sm:px-5"
        aria-label="Reportar un problema"
        aria-haspopup="dialog"
      >
        <LifeBuoy className="h-6 w-6" aria-hidden />
        <span className="hidden sm:inline">Reportar un problema</span>
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="reporte-titulo"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-[28px] bg-crema p-0 font-texto text-petroleo shadow-2xl backdrop:bg-petroleo/60 sm:m-auto sm:max-w-md sm:rounded-[28px]"
      >
        <div className="px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <h2 id="reporte-titulo" className="text-2xl font-medium leading-tight">
              {sentNumber ? "¡Recibimos tu reporte!" : "Reportar un problema"}
            </h2>
            <button
              type="button"
              onClick={close}
              className="-mr-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-celeste"
              aria-label="Cerrar"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>

          {sentNumber ? (
            <div role="status">
              <div className="mt-4 flex gap-3 rounded-2xl bg-menta p-4">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0" aria-hidden />
                <p className="font-light leading-normal">
                  Es el reporte <strong className="font-medium">#{sentNumber}</strong>. Lo vamos a solucionar pronto:
                  te vamos a contactar a la brevedad para contarte cómo sigue.
                </p>
              </div>
              <button type="button" onClick={close} className={cn(botonPrimario, "mt-5 w-full")}>
                Listo
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <p className="mt-2 font-light leading-normal">
                Contanos qué pasó con la plataforma y te vamos a contactar a la brevedad.
              </p>

              <fieldset className="mt-4">
                <legend className="text-sm font-medium">¿Sobre qué es?</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TICKET_CATEGORIES.map((c) => (
                    <label
                      key={c.id}
                      className={cn(
                        "cursor-pointer rounded-full border px-3.5 py-2 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-violeta",
                        category === c.id ? "border-petroleo bg-petroleo text-crema" : "border-petroleo/25",
                      )}
                    >
                      <input
                        type="radio"
                        name="reporte-categoria"
                        value={c.id}
                        checked={category === c.id}
                        onChange={() => setCategory(c.id)}
                        className="sr-only"
                      />
                      {c.label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="mt-4 block text-sm font-medium">
                ¿Qué pasó?
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={4}
                  maxLength={TICKET_MESSAGE_MAX}
                  required
                  placeholder="Ej: escaneo el QR y no me llega la alerta."
                  className={campo}
                />
              </label>

              <label className="mt-3 block text-sm font-medium">
                Teléfono o WhatsApp <span className="font-light">(opcional)</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={40}
                  autoComplete="tel"
                  className={campo}
                />
              </label>

              {error && (
                <p role="alert" className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">
                  {error}
                </p>
              )}

              <button type="submit" disabled={sending} className={cn(botonPrimario, "mt-5 w-full disabled:opacity-60")}>
                {sending ? "Enviando…" : "Enviar reporte"}
              </button>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
