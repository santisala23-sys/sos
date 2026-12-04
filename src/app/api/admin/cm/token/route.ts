import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { createSyncToken, revokeSyncToken } from "@/lib/db/queries-cm";

export const POST = withApi({ requireAdmin: true, rateLimit: "admin" }, async () => {
  return NextResponse.json({ token: await createSyncToken() }, { status: 201 });
});

export const DELETE = withApi({ requireAdmin: true, rateLimit: "admin" }, async () => {
  await revokeSyncToken();
  return NextResponse.json({ ok: true });
});
