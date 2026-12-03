import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { countOrdersToAttend, listStoreOrders, listWithdrawals } from "@/lib/db/queries-orders";

export const GET = withApi(
  { requireAdmin: true, rateLimit: "admin" },
  async (request) => {
    const { searchParams } = new URL(request.url);
    if (searchParams.get("count") === "1") {
      return NextResponse.json({ attention: await countOrdersToAttend() });
    }
    const limit = Math.min(Math.max(Number(searchParams.get("limit")) || 100, 1), 500);
    const [orders, withdrawals] = await Promise.all([listStoreOrders(limit), listWithdrawals()]);
    return NextResponse.json({ orders, withdrawals });
  },
);
