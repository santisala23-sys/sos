import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Film, Share2 } from "lucide-react";
import { argentinaToday } from "@/lib/cm/dates";
import { listShareItemsForMonth } from "@/lib/db/queries-seller-plan";
import { listSellerRequests } from "@/lib/db/queries-sellers";
import { dayLabel, monthName, shiftMonth } from "@/lib/sellers/dates";
import { getSeller } from "@/lib/sellers/session";

export const dynamic = "force-dynamic";

type Entry = { day: string; title: string; kind: "share" | "record"; done: boolean; href: string | null; verb: string };

export default async function SellerMonthPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const seller = await getSeller();
  if (!seller) redirect("/vendedor/sin-acceso");

  const today = argentinaToday();
  const { mes } = await searchParams;
  const month = mes && /^\d{4}-\d{2}$/.test(mes) ? mes : today.slice(0, 7);

  const [shares, requests] = await Promise.all([
    listShareItemsForMonth(seller.id, month),
    listSellerRequests(seller.id),
  ]);
  const entries: Entry[] = [
    ...shares.map((item): Entry => ({
      day: item.day,
      title: item.title,
      kind: "share",
      done: item.done,
      href: item.day <= today && !item.done ? `/vendedor/compartir/${item.id}` : null,
      verb: "Compartir",
    })),
    ...requests
      .filter((r) => r.request.suggested_date?.startsWith(month))
      .map((r): Entry => ({
        day: r.request.suggested_date!,
        title: r.request.title,
        kind: "record",
        done: !["todo", "redo"].includes(r.status),
        href: ["todo", "redo"].includes(r.status) ? `/vendedor/pedido/${r.id}` : null,
        verb: "Grabar",
      })),
  ].sort((a, b) => a.day.localeCompare(b.day));

  return (
    <div className="space-y-6">
      <Link href="/vendedor" className="inline-flex min-h-12 items-center gap-2 text-xl font-medium underline underline-offset-4">
        <ArrowLeft className="h-6 w-6" aria-hidden />
        Volver
      </Link>
      <h1 className="text-4xl font-medium leading-tight">{monthName(month)}</h1>

      {entries.length === 0 ? (
        <p className="rounded-[28px] bg-celeste p-6 text-2xl font-medium leading-snug">Todavía no hay tareas este mes.</p>
      ) : (
        <ul className="space-y-3">
          {entries.map((entry, i) => {
            const Icon = entry.done ? CheckCircle2 : entry.kind === "share" ? Share2 : Film;
            const body = (
              <>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white">
                  <Icon className="h-7 w-7" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-medium text-violeta">
                    {entry.verb} · {dayLabel(entry.day, today)}
                  </span>
                  <span className="block text-xl font-medium leading-tight">{entry.title}</span>
                </span>
                {entry.href && <ArrowRight className="h-6 w-6 shrink-0" aria-hidden />}
              </>
            );
            const style = `flex items-center gap-4 rounded-[24px] p-4 ${entry.done ? "bg-menta" : entry.href ? "bg-amarillo" : "bg-white"}`;
            return (
              <li key={`${entry.kind}-${i}`}>
                {entry.href ? <Link href={entry.href} className={style}>{body}</Link> : <div className={style}>{body}</div>}
              </li>
            );
          })}
        </ul>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Link href={`/vendedor/mes?mes=${shiftMonth(month, -1)}`} className="flex min-h-14 items-center justify-center rounded-full border-2 border-petroleo bg-white text-lg font-medium">
          Mes anterior
        </Link>
        <Link href={`/vendedor/mes?mes=${shiftMonth(month, 1)}`} className="flex min-h-14 items-center justify-center rounded-full border-2 border-petroleo bg-white text-lg font-medium">
          Mes que viene
        </Link>
      </div>
    </div>
  );
}
