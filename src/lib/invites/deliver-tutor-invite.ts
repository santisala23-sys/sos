import { findUserAccountById } from "@/lib/db/queries";
import {
  countRecentInviteEmails,
  markInviteSent,
  type ProfileShareInvite,
} from "@/lib/db/queries-profile-share-invites";
import { sendEmail } from "@/lib/email/send-email";
import { tutorInviteEmail } from "@/lib/email/tutor-invite-email";
import type { TutorInviteDelivery } from "@/lib/invites/tutor-invite";
import { getAppUrl } from "@/lib/utils/app-url";
import { buildWhatsAppUrl } from "@/lib/utils/whatsapp";
import { buildTutorInviteWhatsAppMessage } from "@/lib/utils/whatsapp-share";

/** Tope diario de mails de invitación por cuenta, para que no se use como spam. */
export const MAX_INVITE_EMAILS_PER_DAY = 20;

async function ownerLabelFor(ownerUserId: string): Promise<string> {
  const owner = await findUserAccountById(ownerUserId);
  return owner?.full_name?.trim() || owner?.email?.split("@")[0] || "Alguien";
}

export async function describeTutorInvite(
  invite: ProfileShareInvite,
  profileName: string,
  emailStatus: TutorInviteDelivery["emailStatus"] = "not_requested",
): Promise<TutorInviteDelivery> {
  const inviteUrl = `${getAppUrl()}/compartir/${invite.token}`;
  const message = buildTutorInviteWhatsAppMessage({
    ownerLabel: await ownerLabelFor(invite.owner_user_id),
    inviteeName: invite.invitee_name,
    profileName,
    inviteUrl,
  });

  return {
    id: invite.id,
    name: invite.invitee_name,
    phone: invite.invitee_phone,
    email: invite.invitee_email,
    inviteUrl,
    whatsappUrl: invite.invitee_phone
      ? buildWhatsAppUrl(invite.invitee_phone, message)
      : null,
    emailStatus,
  };
}

/** Manda el mail (si hay dirección) y devuelve los links para compartir. */
export async function deliverTutorInvite(
  invite: ProfileShareInvite,
  profileName: string,
): Promise<TutorInviteDelivery> {
  if (!invite.invitee_email) return describeTutorInvite(invite, profileName);

  if ((await countRecentInviteEmails(invite.owner_user_id)) >= MAX_INVITE_EMAILS_PER_DAY) {
    return describeTutorInvite(invite, profileName, "failed");
  }

  const delivery = await describeTutorInvite(invite, profileName);
  const result = await sendEmail({
    to: invite.invitee_email,
    ...tutorInviteEmail({
      inviteeName: invite.invitee_name,
      ownerLabel: await ownerLabelFor(invite.owner_user_id),
      profileName,
      inviteUrl: delivery.inviteUrl,
      expiresAt: invite.invite_expires_at,
    }),
  });

  if (result.ok) await markInviteSent(invite.id);
  return { ...delivery, emailStatus: result.ok ? "sent" : "failed" };
}
