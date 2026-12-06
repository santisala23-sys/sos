import Link from "next/link";
import { CalendarDays, CheckCircle2, Share2 } from "lucide-react";
import type { ShareItem } from "@/lib/db/queries-seller-plan";
import { dayLabel } from "@/lib/sellers/dates";

const BIG_BUTTON =
  "flex min-h-16 w-full items-center justify-center gap-3 rounded-full border-2 border-violeta bg-violeta px-6 text-xl font-medium text-crema";

/** Una placa para compartir: hoy tiene botón; otro día solo avisa cuándo toca. */
export function ShareCard({ item, today }: { item: ShareItem; today: string }) {
  const due = item.day <= today;
  return (
    <article className="space-y-4 rounded-[28px] bg-white p-5">
      <div className="flex items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amarillo text-petroleo">
          {item.done ? <CheckCircle2 className="h-8 w-8" aria-hidden /> : due ? <Share2 className="h-8 w-8" aria-hidden /> : <CalendarDays className="h-8 w-8" aria-hidden />}
        </span>
        <div className="min-w-0">
          <p className="text-lg font-medium text-violeta">{dayLabel(item.day, today)}</p>
          <h3 className="text-2xl font-medium leading-tight">{item.title}</h3>
        </div>
      </div>
      {item.done ? (
        <p className="flex items-center gap-3 rounded-2xl bg-menta p-4 text-xl font-medium">
          <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden />
          Ya lo compartiste. ¡Gracias!
        </p>
      ) : due ? (
        <Link href={`/vendedor/compartir/${item.id}`} className={BIG_BUTTON}>
          Compartir
        </Link>
      ) : (
        <p className="rounded-2xl bg-celeste p-4 text-xl font-medium">Todavía no es el día.</p>
      )}
    </article>
  );
}
