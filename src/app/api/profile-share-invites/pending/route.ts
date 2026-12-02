import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import {
  isProfileShareInviteActive,
  listPendingInvitesForOwner,
} from "@/lib/db/queries-profile-share-invites";
import { describeTutorInvite } from "@/lib/invites/deliver-tutor-invite";
import { isUuid } from "@/lib/utils/uuid";

/** Invitaciones pendientes de los perfiles propios (opcionalmente de uno solo). */
export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const profileId = new URL(request.url).searchParams.get("profileId");
  if (profileId && !isUuid(profileId)) {
    return NextResponse.json({ error: "Perfil inválido" }, { status: 400 });
  }

  const pending = await listPendingInvitesForOwner(session.userId, profileId);
  const invites = await Promise.all(
    pending.map(async (invite) => {
      const delivery = await describeTutorInvite(invite, invite.profile_name);
      return {
        ...delivery,
        profileId: invite.profile_id,
        profileName: invite.profile_name,
        isSecondaryContact: invite.is_secondary_contact,
        expiresAt: invite.invite_expires_at,
        expired: !isProfileShareInviteActive(invite),
      };
    }),
  );

  return NextResponse.json({ invites });
}
