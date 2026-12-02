import {
  createProfileShareInvite,
  isProfileShareInviteActive,
  listPendingInvitesForOwner,
} from "@/lib/db/queries-profile-share-invites";
import {
  deliverTutorInvite,
  describeTutorInvite,
} from "@/lib/invites/deliver-tutor-invite";
import {
  tutorPermissions,
  type TutorInviteDelivery,
  type TutorInviteInput,
} from "@/lib/invites/tutor-invite";
import type { QrProfile } from "@/types/database";

/** Invita al contacto 2 al terminar la activación. Reintentar no duplica la invitación. */
export async function inviteSecondaryTutor(
  profile: QrProfile,
  ownerUserId: string,
  tutor: TutorInviteInput,
): Promise<TutorInviteDelivery> {
  const pending = await listPendingInvitesForOwner(ownerUserId, profile.id);
  const existing = pending.find(
    (invite) => invite.is_secondary_contact && isProfileShareInviteActive(invite),
  );
  if (existing) return describeTutorInvite(existing, profile.beneficiary_name);

  const invite = await createProfileShareInvite({
    profileId: profile.id,
    ownerUserId,
    permissions: tutorPermissions(profile.profile_type),
    shareExpiresAt: null,
    invitee: { ...tutor, isSecondaryContact: true },
  });
  if (!invite) throw new Error("No se pudo crear la invitación");
  return deliverTutorInvite(invite, profile.beneficiary_name);
}
