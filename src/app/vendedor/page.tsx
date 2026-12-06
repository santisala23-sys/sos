import { redirect } from "next/navigation";
import { listSellerRequests } from "@/lib/db/queries-sellers";
import { getSeller } from "@/lib/sellers/session";
import { CouponCard } from "@/components/vendedor/CouponCard";
import { RequestCard } from "@/components/vendedor/RequestCard";

export const dynamic = "force-dynamic";

export default async function SellerHomePage() {
  const seller = await getSeller();
  if (!seller) redirect("/vendedor/sin-acceso");

  const requests = await listSellerRequests(seller.id);
  const toDo = requests.filter((r) => r.status === "todo" || r.status === "redo");
  const rest = requests.filter((r) => r.status !== "todo" && r.status !== "redo");

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-medium leading-tight">Hola, {seller.name}</h1>

      {toDo.length > 0 ? (
        <section className="space-y-4" aria-label="Para hacer">
          <h2 className="text-2xl font-medium">Para hacer</h2>
          {toDo.map((request) => (
            <RequestCard key={request.id} request={request} />
          ))}
        </section>
      ) : (
        <p className="rounded-[28px] bg-menta p-6 text-2xl font-medium leading-snug">
          No tenés nada para hacer ahora. ¡Gracias!
        </p>
      )}

      {rest.length > 0 && (
        <section className="space-y-4" aria-label="Lo que ya hiciste">
          <h2 className="text-2xl font-medium">Lo que ya hiciste</h2>
          {rest.map((request) => (
            <RequestCard key={request.id} request={request} />
          ))}
        </section>
      )}

      <CouponCard code={seller.coupon_code} />
    </div>
  );
}
