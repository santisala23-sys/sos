import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import {
  countUsedProfileShareSlots,
  createProfileShareInvite,
  isProfileShareInviteActive,
  listPendingInvitesForOwner,
  removeInvitedSecondaryContact,
  revokePendingInvite,
} from "@/lib/db/queries-profile-share-invites";
import { deliverTutorInvite } from "@/lib/invites/deliver-tutor-invite";
import { maxProfileShares } from "@/lib/profile-access";
import { isProfileProActive } from "@/lib/db/queries-profile-shares";
import { isUuid } from "@/lib/utils/uuid";

type RouteContext = { params: Promise<{ id: string; inviteId: string }> };

const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_SENDS = 10;

async function loadContext({ params }: RouteContext) {
  const session = await getSession();
  if (!session) {
    return { error: NextResponse.json({ error: "No autorizado" }, { status: 401 }) };
  }
  const { id, inviteId } = await params;
  const notFound = NextResponse.json({ error: "Invitación no encontrada" }, { status: 404 });
  if (!isUuid(id) || !isUuid(inviteId)) return { error: notFound };

  const pending = await listPendingInvitesForOwner(session.userId, id);
  const invite = pending.find((item) => item.id === inviteId);
  if (!invite) return { error: notFound };
  return { invite, profileId: id, userId: session.userId };
}

/** Reenviar: genera un link nuevo y anula el anterior. */
export async function POST(_request: Request, context: RouteContext) {
  const loaded = await loadContext(context);
  if (loaded.error) return loaded.error;
  const { invite, profileId, userId } = loaded;

  if (invite.invitee_email) {
    const lastSent = invite.last_sent_at ? new Date(invite.last_sent_at).getTime() : 0;
    if (Date.now() - lastSent < RESEND_COOLDOWN_MS) {
      return NextResponse.json(
        { error: "Acabamos de mandar el mail. Esperá un minuto para reenviarlo." },
        { status: 429 },
      );
    }
    if (invite.send_count >= MAX_SENDS) {
      return NextResponse.json(
        { error: "Ya reenviaste esta invitación demasiadas veces. Cancelala y creá una nueva." },
        { status: 429 },
      );
    }
  }

  // Una invitación vencida ya no ocupa lugar: hay que volver a tener cupo.
  const maxShares = maxProfileShares({ pro_active: await isProfileProActive(profileId) });
  if (
    !isProfileShareInviteActive(invite) &&
    (await countUsedProfileShareSlots(profileId)) >= maxShares
  ) {
    return NextResponse.json(
      { error: `Podés compartir este perfil con hasta ${maxShares} cuentas` },
      { status: 400 },
    );
  }

  const revoked = await revokePendingInvite({
    inviteId: invite.id,
    profileId,
    ownerUserId: userId,
  });
  if (!revoked) {
    return NextResponse.json({ error: "Invitación no encontrada" }, { status: 404 });
  }

  const next = await createProfileShareInvite({
    profileId,
    ownerUserId: userId,
    permissions: {
      can_receive_alerts: revoked.can_receive_alerts,
      can_view_profile: revoked.can_view_profile,
      can_edit_profile: revoked.can_edit_profile,
      can_view_health_book: revoked.can_view_health_book,
      can_save_location: revoked.can_save_location,
    },
    shareExpiresAt: revoked.share_expires_at,
    invitee: {
      name: revoked.invitee_name,
      email: revoked.invitee_email,
      phone: revoked.invitee_phone,
      isSecondaryContact: revoked.is_secondary_contact,
    },
    sendCount: revoked.send_count,
  });
  if (!next) {
    return NextResponse.json({ error: "No se pudo reenviar" }, { status: 500 });
  }

  return NextResponse.json({ invite: await deliverTutorInvite(next, invite.profile_name) });
}

/** Cancelar. Con ?removeContact=1 también saca el contacto del perfil público. */
export async function DELETE(request: Request, context: RouteContext) {
  const loaded = await loadContext(context);
  if (loaded.error) return loaded.error;
  const { invite, profileId, userId } = loaded;

  const revoked = await revokePendingInvite({
    inviteId: invite.id,
    profileId,
    ownerUserId: userId,
  });
  if (!revoked) {
    return NextResponse.json({ error: "Invitación no encontrada" }, { status: 404 });
  }

  if (new URL(request.url).searchParams.get("removeContact") === "1") {
    await removeInvitedSecondaryContact(revoked);
  }

  return NextResponse.json({ ok: true });
}
