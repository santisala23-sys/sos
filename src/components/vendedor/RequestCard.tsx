import Link from "next/link";
import { Camera, CheckCircle2, Clock, Film, RotateCcw, Sparkles } from "lucide-react";
import type { SellerRequest } from "@/lib/db/queries-sellers";
import { shortDate } from "@/lib/sellers/dates";

const BIG_BUTTON =
  "flex min-h-16 w-full items-center justify-center gap-3 rounded-full border-2 border-violeta bg-violeta px-6 text-xl font-medium text-crema";

/** Una tarjeta por pedido: dice en una frase qué pasa y deja un solo botón grande. */
export function RequestCard({ request }: { request: SellerRequest }) {
  const { status, note } = request;
  const Icon = request.request.kind === "video" ? Film : Camera;
  const href = `/vendedor/pedido/${request.id}`;
  const count = request.request.steps.length;

  return (
    <article className="space-y-4 rounded-[28px] bg-white p-5">
      <div className="flex items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-celeste text-petroleo">
          <Icon className="h-8 w-8" aria-hidden />
        </span>
        <div className="min-w-0">
          <h3 className="text-2xl font-medium leading-tight">{request.request.title}</h3>
          <p className="mt-1 text-lg font-light">
            {count === 1 ? "1 corte" : `${count} cortes cortitos`}
          </p>
          {request.request.suggested_date && (status === "todo" || status === "redo") && (
            <p className="mt-1 text-lg font-medium text-violeta">
              Entregalo antes del {shortDate(request.request.suggested_date)}
            </p>
          )}
        </div>
      </div>

      {status === "todo" && (
        <Link href={href} className={BIG_BUTTON}>
          Empezar
        </Link>
      )}

      {status === "redo" && (
        <>
          <p className="flex items-start gap-3 rounded-2xl bg-amarillo p-4 text-xl font-medium leading-snug">
            <RotateCcw className="mt-0.5 h-6 w-6 shrink-0" aria-hidden />
            <span>
              Hay que repetirlo.
              {note && <span className="mt-1 block font-light">{note}</span>}
            </span>
          </p>
          <Link href={href} className={BIG_BUTTON}>
            Repetir
          </Link>
        </>
      )}

      {(status === "uploaded" || status === "editing" || status === "review") && (
        <p className="flex items-center gap-3 rounded-2xl bg-celeste p-4 text-xl font-medium leading-snug">
          <Clock className="h-6 w-6 shrink-0" aria-hidden />
          Ya lo mandaste. SOSme lo está mirando.
        </p>
      )}

      {status === "ready" && (
        <>
          <p className="flex items-center gap-3 rounded-2xl bg-menta p-4 text-xl font-medium leading-snug">
            <Sparkles className="h-6 w-6 shrink-0" aria-hidden />
            ¡Está lista!
          </p>
          <Link href={href} className={BIG_BUTTON}>
            Ver
          </Link>
        </>
      )}

      {status === "published" && (
        <p className="flex items-center gap-3 rounded-2xl bg-menta p-4 text-xl font-medium">
          <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden />
          Publicada. ¡Gracias!
        </p>
      )}
    </article>
  );
}
