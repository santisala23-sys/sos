import { notFound, redirect } from "next/navigation";
import { listSellerRequests } from "@/lib/db/queries-sellers";
import { getSeller } from "@/lib/sellers/session";
import { RequestFlow } from "@/components/vendedor/RequestFlow";

export const dynamic = "force-dynamic";

export default async function SellerRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const seller = await getSeller();
  if (!seller) redirect("/vendedor/sin-acceso");

  const { id } = await params;
  const [request] = await listSellerRequests(seller.id, id);
  if (!request) notFound();

  return <RequestFlow request={request} />;
}
