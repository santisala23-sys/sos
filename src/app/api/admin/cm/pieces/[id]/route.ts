import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { CmError, addWebChange, retryInstagram } from "@/lib/db/queries-cm";
import { parseWebChange } from "@/lib/cm/validate";

type RouteContext = { params: Promise<{ id: string }> };

export const PATCH = withApi({ requireAdmin: true, rateLimit: "admin" }, async (request, context) => {
  const { id } = await (context.params as RouteContext["params"]);
  const body = await request.json().catch(() => null);
  if (body && typeof body === "object" && (body as { action?: unknown }).action === "reintentar") {
    try {
      return NextResponse.json({ piece: await retryInstagram(id) });
    } catch (error) {
      if (error instanceof CmError) return NextResponse.json({ error: error.message }, { status: error.status });
      throw error;
    }
  }
  const change = parseWebChange(body);
  if (!change.ok) return NextResponse.json({ error: change.error }, { status: 400 });

  try {
    return NextResponse.json({ piece: await addWebChange(id, change.data) });
  } catch (error) {
    if (error instanceof CmError) return NextResponse.json({ error: error.message }, { status: error.status });
    throw error;
  }
});
