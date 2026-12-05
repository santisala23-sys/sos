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

/**
 * Invita a un contacto a ser tutor al terminar la activación. Solo el contacto 2
 * completa el hueco del perfil público al aceptar. Reintentar no duplica la invitación.
 */
export async function inviteTutor(
  profile: QrProfile,
  ownerUserId: string,
  tutor: TutorInviteInput,
  { isSecondaryContact }: { isSecondaryContact: boolean },
): Promise<TutorInviteDelivery> {
  const pending = await listPendingInvitesForOwner(ownerUserId, profile.id);
  const existing = pending.find(
    (invite) =>
      invite.is_secondary_contact === isSecondaryContact && isProfileShareInviteActive(invite),
  );
  if (existing) return describeTutorInvite(existing, profile.beneficiary_name);

  const invite = await createProfileShareInvite({
    profileId: profile.id,
    ownerUserId,
    permissions: tutorPermissions(profile.profile_type),
    shareExpiresAt: null,
    invitee: { ...tutor, isSecondaryContact },
  });
  if (!invite) throw new Error("No se pudo crear la invitación");
  return deliverTutorInvite(invite, profile.beneficiary_name);
}
