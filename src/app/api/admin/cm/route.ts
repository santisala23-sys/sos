import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { getCmOverview } from "@/lib/db/queries-cm";

export const GET = withApi({ requireAdmin: true, rateLimit: "admin" }, async () => {
  return NextResponse.json(await getCmOverview());
});
