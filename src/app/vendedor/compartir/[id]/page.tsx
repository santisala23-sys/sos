import { notFound, redirect } from "next/navigation";
import { argentinaToday } from "@/lib/cm/dates";
import { findShareItem } from "@/lib/db/queries-seller-plan";
import { fillCoupon } from "@/lib/sellers/plan";
import { getSeller } from "@/lib/sellers/session";
import { ShareScreen } from "@/components/vendedor/ShareScreen";

export const dynamic = "force-dynamic";

export default async function SellerSharePage({ params }: { params: Promise<{ id: string }> }) {
  const seller = await getSeller();
  if (!seller) redirect("/vendedor/sin-acceso");

  const { id } = await params;
  const item = await findShareItem(seller.id, id);
  if (!item || item.day > argentinaToday()) notFound();

  return (
    <ShareScreen
      id={item.id}
      title={item.title}
      caption={fillCoupon(item.caption, seller.coupon_code)}
      media={item.media}
      done={item.done}
    />
  );
}
