import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession, isSessionVerified } from "@/lib/auth/session";
import { listInvitesWaitingForUser } from "@/lib/db/queries-profile-share-invites";
import {
  parseRememberedInvites,
  REMEMBERED_INVITES_COOKIE,
} from "@/lib/invites/remembered-invites";

export const dynamic = "force-dynamic";

/** Invitaciones que la cuenta actual todavía puede aceptar. */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  // Sin email confirmado no se puede dar por propia una invitación por mail.
  if (!isSessionVerified(session)) {
    return NextResponse.json({ invites: [] });
  }

  const cookieStore = await cookies();
  const invites = await listInvitesWaitingForUser({
    userId: session.userId,
    email: session.email.toLowerCase(),
    tokens: parseRememberedInvites(cookieStore.get(REMEMBERED_INVITES_COOKIE)?.value),
  });

  return NextResponse.json({ invites });
}
