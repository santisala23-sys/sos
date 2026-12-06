import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { argentinaToday } from "@/lib/cm/dates";
import { listShareItemsForSeller } from "@/lib/db/queries-seller-plan";
import { listSellerRequests } from "@/lib/db/queries-sellers";
import { addDays } from "@/lib/sellers/dates";
import { getSeller } from "@/lib/sellers/session";
import { CouponCard } from "@/components/vendedor/CouponCard";
import { RequestCard } from "@/components/vendedor/RequestCard";
import { ShareCard } from "@/components/vendedor/ShareCard";

export const dynamic = "force-dynamic";

export default async function SellerHomePage() {
  const seller = await getSeller();
  if (!seller) redirect("/vendedor/sin-acceso");

  const today = argentinaToday();
  const [requests, shares] = await Promise.all([
    listSellerRequests(seller.id),
    listShareItemsForSeller(seller.id, today),
  ]);
  const toShare = shares.filter((item) => item.day <= today && !item.done);
  const sharedDone = shares.filter((item) => item.day <= today && item.done);
  const soon = shares.filter((item) => item.day > today && item.day <= addDays(today, 7));
  const toDo = requests.filter((r) => r.status === "todo" || r.status === "redo");
  const rest = requests.filter((r) => r.status !== "todo" && r.status !== "redo");
  const empty = toShare.length === 0 && toDo.length === 0;

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-medium leading-tight">Hola, {seller.name}</h1>

      {toShare.length > 0 && (
        <section className="space-y-4" aria-label="Para compartir">
          <h2 className="text-2xl font-medium">Para compartir</h2>
          {toShare.map((item) => (
            <ShareCard key={item.id} item={item} today={today} />
          ))}
        </section>
      )}

      {toDo.length > 0 && (
        <section className="space-y-4" aria-label="Para grabar">
          <h2 className="text-2xl font-medium">Para grabar</h2>
          {toDo.map((request) => (
            <RequestCard key={request.id} request={request} />
          ))}
        </section>
      )}

      {empty && (
        <p className="rounded-[28px] bg-menta p-6 text-2xl font-medium leading-snug">
          No tenés nada para hacer hoy. ¡Gracias!
        </p>
      )}

      {soon.length > 0 && (
        <section className="space-y-4" aria-label="Lo que viene">
          <h2 className="text-2xl font-medium">Lo que viene</h2>
          {soon.map((item) => (
            <ShareCard key={item.id} item={item} today={today} />
          ))}
        </section>
      )}

      <Link
        href="/vendedor/mes"
        className="flex min-h-16 w-full items-center justify-center gap-3 rounded-full border-2 border-petroleo bg-white px-6 text-xl font-medium text-petroleo"
      >
        <CalendarDays className="h-7 w-7" aria-hidden />
        Ver mi mes
      </Link>

      {(rest.length > 0 || sharedDone.length > 0) && (
        <section className="space-y-4" aria-label="Lo que ya hiciste">
          <h2 className="text-2xl font-medium">Lo que ya hiciste</h2>
          {sharedDone.map((item) => (
            <ShareCard key={item.id} item={item} today={today} />
          ))}
          {rest.map((request) => (
            <RequestCard key={request.id} request={request} />
          ))}
        </section>
      )}

      <CouponCard code={seller.coupon_code} />
    </div>
  );
}
