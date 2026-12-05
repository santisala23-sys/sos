import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { listQrProfilesByTutor } from "@/lib/db/queries";
import {
  isProfileShareInviteActive,
  listPendingInvitesForOwner,
} from "@/lib/db/queries-profile-share-invites";
import { listAllProfileSharesForOwnerUser } from "@/lib/db/queries-profile-shares";
import type { ProfilePendingInviteSummary, ProfileShareWithUser } from "@/types/database";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const [profiles, allShares, pendingInvites] = await Promise.all([
    listQrProfilesByTutor(session.userId),
    listAllProfileSharesForOwnerUser(session.userId),
    listPendingInvitesForOwner(session.userId),
  ]);

  const sharesByProfile = allShares.reduce<Record<string, ProfileShareWithUser[]>>(
    (acc, share) => {
      const list = acc[share.profile_id] ?? [];
      list.push(share);
      acc[share.profile_id] = list;
      return acc;
    },
    {},
  );

  const pendingByProfile = pendingInvites.reduce<
    Record<string, ProfilePendingInviteSummary[]>
  >((acc, invite) => {
    const list = acc[invite.profile_id] ?? [];
    list.push({
      id: invite.id,
      invitee_name: invite.invitee_name,
      invitee_email: invite.invitee_email,
      invitee_phone: invite.invitee_phone,
      invite_expires_at: invite.invite_expires_at,
      expired: !isProfileShareInviteActive(invite),
    });
    acc[invite.profile_id] = list;
    return acc;
  }, {});

  return NextResponse.json({
    profiles: profiles.map((profile) => ({
      ...profile,
      shares: sharesByProfile[profile.id] ?? [],
      pendingInvites: pendingByProfile[profile.id] ?? [],
    })),
  });
}

export async function POST() {
  return NextResponse.json(
    {
      error:
        "Para agregar un perfil tenés que activar un producto SOSme escaneando su QR.",
      code: "ACTIVATION_REQUIRED",
    },
    { status: 403 },
  );
}
