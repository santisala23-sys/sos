import type { ProfileShare, ProfileType } from "@/types/database";
import { getSql } from "@/lib/db/index";
import { ensureDeferredMigrations } from "@/lib/db/ensure-schema";
import type { ProfileSharePermissionsInput } from "@/lib/profile-access";
import {
  maxProfileShares,
  PROFILE_SHARE_INVITE_TTL_MS,
} from "@/lib/profile-access";
import { generateOpaqueSlug } from "@/lib/utils/slug";
import {
  countActiveProfileShares,
  isProfileProActive,
  listProfileSharesForOwner,
  upsertProfileShare,
} from "@/lib/db/queries-profile-shares";

export type ProfileShareInvite = ProfileSharePermissionsInput & {
  id: string;
  profile_id: string;
  owner_user_id: string;
  token: string;
  share_expires_at: string | null;
  invite_expires_at: string;
  redeemed_by_user_id: string | null;
  redeemed_at: string | null;
  revoked_at: string | null;
  created_at: string;
  /** Datos del invitado cuando es el contacto 2 del perfil. */
  invitee_name: string | null;
  invitee_email: string | null;
  invitee_phone: string | null;
  is_secondary_contact: boolean;
  last_sent_at: string | null;
  send_count: number;
};

const INVITE_COLUMNS = `
  i.id, i.profile_id, i.owner_user_id, i.token,
  i.can_receive_alerts, i.can_view_profile, i.can_edit_profile,
  i.can_view_health_book, i.can_save_location,
  i.share_expires_at, i.invite_expires_at,
  i.redeemed_by_user_id, i.redeemed_at, i.revoked_at, i.created_at,
  i.invitee_name, i.invitee_email, i.invitee_phone,
  i.is_secondary_contact, i.last_sent_at, i.send_count
`;

export type InviteeInput = {
  name: string | null;
  email: string | null;
  phone: string | null;
  isSecondaryContact: boolean;
};

export type PendingProfileShareInvite = ProfileShareInvite & {
  profile_name: string;
  profile_type: ProfileType;
};

export type ProfileShareInvitePreview = {
  invite: ProfileShareInvite;
  profile_name: string;
  profile_type: ProfileType;
  owner_name: string | null;
  owner_email: string;
};

function mapInvite(row: Record<string, unknown>): ProfileShareInvite {
  return row as unknown as ProfileShareInvite;
}

export async function countPendingProfileShareInvites(profileId: string): Promise<number> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT COUNT(*)::int AS count
    FROM profile_share_invites
    WHERE profile_id = ${profileId}
      AND revoked_at IS NULL
      AND redeemed_at IS NULL
      AND invite_expires_at > NOW()
  `;
  return (rows[0] as { count: number }).count;
}

export async function countUsedProfileShareSlots(profileId: string): Promise<number> {
  const [shares, invites] = await Promise.all([
    countActiveProfileShares(profileId),
    countPendingProfileShareInvites(profileId),
  ]);
  return shares + invites;
}

export async function createProfileShareInvite(params: {
  profileId: string;
  ownerUserId: string;
  permissions: ProfileSharePermissionsInput;
  shareExpiresAt: string | null;
  invitee?: InviteeInput;
  /** Envíos acumulados de invitaciones anteriores (reenvíos). */
  sendCount?: number;
}): Promise<ProfileShareInvite | null> {
  await ensureDeferredMigrations();
  const sql = getSql();

  const profileRows = await sql`
    SELECT id FROM qr_profiles
    WHERE id = ${params.profileId} AND tutor_id = ${params.ownerUserId}
    LIMIT 1
  `;
  if (!profileRows[0]) return null;

  const token = generateOpaqueSlug(32);
  const inviteExpiresAt = new Date(Date.now() + PROFILE_SHARE_INVITE_TTL_MS).toISOString();

  const rows = await sql`
    INSERT INTO profile_share_invites AS i (
      profile_id,
      owner_user_id,
      token,
      can_receive_alerts,
      can_view_profile,
      can_edit_profile,
      can_view_health_book,
      can_save_location,
      share_expires_at,
      invite_expires_at,
      invitee_name,
      invitee_email,
      invitee_phone,
      is_secondary_contact,
      send_count
    ) VALUES (
      ${params.profileId},
      ${params.ownerUserId},
      ${token},
      ${params.permissions.can_receive_alerts},
      ${params.permissions.can_view_profile},
      ${params.permissions.can_edit_profile},
      ${params.permissions.can_view_health_book},
      ${params.permissions.can_save_location},
      ${params.shareExpiresAt},
      ${inviteExpiresAt},
      ${params.invitee?.name ?? null},
      ${params.invitee?.email ?? null},
      ${params.invitee?.phone ?? null},
      ${params.invitee?.isSecondaryContact ?? false},
      ${params.sendCount ?? 0}
    )
    RETURNING ${sql.unsafe(INVITE_COLUMNS)}
  `;

  return mapInvite(rows[0] as Record<string, unknown>);
}

export async function findProfileShareInviteByToken(
  token: string,
): Promise<ProfileShareInvitePreview | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      ${sql.unsafe(INVITE_COLUMNS)},
      qp.beneficiary_name AS profile_name,
      qp.profile_type,
      owner.email AS owner_email,
      owner.full_name AS owner_name
    FROM profile_share_invites i
    JOIN qr_profiles qp ON qp.id = i.profile_id
    JOIN users owner ON owner.id = i.owner_user_id
    WHERE i.token = ${token}
    LIMIT 1
  `;

  const row = rows[0] as Record<string, unknown> | undefined;
  if (!row) return null;

  const invite = mapInvite(row);
  return {
    invite,
    profile_name: row.profile_name as string,
    profile_type: row.profile_type as ProfileType,
    owner_email: row.owner_email as string,
    owner_name: (row.owner_name as string | null) ?? null,
  };
}

export type WaitingInvite = {
  token: string;
  profileName: string;
  ownerName: string;
};

/**
 * Invitaciones vigentes dirigidas al email de la cuenta o cuyo link ya se abrió
 * en el navegador, para perfiles donde todavía no es tutora.
 */
export async function listInvitesWaitingForUser(params: {
  userId: string;
  email: string;
  tokens: string[];
}): Promise<WaitingInvite[]> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT DISTINCT ON (i.profile_id)
      i.token, i.created_at,
      qp.beneficiary_name AS profile_name,
      owner.full_name AS owner_name,
      owner.email AS owner_email
    FROM profile_share_invites i
    JOIN qr_profiles qp ON qp.id = i.profile_id
    JOIN users owner ON owner.id = i.owner_user_id
    WHERE i.redeemed_at IS NULL
      AND i.revoked_at IS NULL
      AND i.invite_expires_at > NOW()
      AND i.owner_user_id <> ${params.userId}
      AND (LOWER(i.invitee_email) = ${params.email} OR i.token = ANY(${params.tokens}))
      AND NOT EXISTS (
        SELECT 1 FROM profile_shares ps
        WHERE ps.profile_id = i.profile_id
          AND ps.shared_with_user_id = ${params.userId}
          AND ps.revoked_at IS NULL
          AND (ps.expires_at IS NULL OR ps.expires_at > NOW())
      )
    ORDER BY i.profile_id, i.created_at DESC
  `;

  return rows.map((row) => ({
    token: row.token as string,
    profileName: row.profile_name as string,
    ownerName:
      (row.owner_name as string | null)?.trim() ||
      (row.owner_email as string).split("@")[0],
  }));
}

export function isProfileShareInviteActive(
  invite: Pick<
    ProfileShareInvite,
    "revoked_at" | "redeemed_at" | "invite_expires_at"
  >,
): boolean {
  if (invite.revoked_at || invite.redeemed_at) return false;
  return new Date(invite.invite_expires_at).getTime() > Date.now();
}

export async function redeemProfileShareInvite(params: {
  token: string;
  userId: string;
  /** Teléfono que deja el invitado cuando el dueño solo cargó su mail. */
  phone?: string | null;
}): Promise<
  | { ok: true; share: ProfileShare; alreadyAccepted?: boolean }
  | { ok: false; error: string; status: number }
> {
  const preview = await findProfileShareInviteByToken(params.token);
  if (!preview) {
    return { ok: false, error: "Invitación no encontrada", status: 404 };
  }

  const { invite } = preview;

  if (invite.owner_user_id === params.userId) {
    return {
      ok: false,
      error: "No podés aceptar una invitación de tu propio perfil",
      status: 400,
    };
  }

  if (invite.redeemed_at) {
    if (invite.redeemed_by_user_id === params.userId) {
      return { ok: true, share: {} as ProfileShare, alreadyAccepted: true };
    }
    return { ok: false, error: "Esta invitación ya fue usada", status: 410 };
  }

  if (invite.revoked_at) {
    return { ok: false, error: "Esta invitación fue cancelada", status: 410 };
  }

  if (!isProfileShareInviteActive(invite)) {
    return { ok: false, error: "Esta invitación venció", status: 410 };
  }

  const current = await listProfileSharesForOwner(invite.profile_id, invite.owner_user_id);
  if (
    current.length >=
      maxProfileShares({ pro_active: await isProfileProActive(invite.profile_id) }) &&
    !current.some((share) => share.shared_with_user_id === params.userId)
  ) {
    return {
      ok: false,
      error: "Este perfil ya llegó al máximo de tutores",
      status: 409,
    };
  }

  // Primero se reserva el link: así dos cuentas no pueden usarlo a la vez.
  const sql = getSql();
  const claimed = await sql`
    UPDATE profile_share_invites
    SET redeemed_by_user_id = ${params.userId}, redeemed_at = NOW()
    WHERE id = ${invite.id}
      AND redeemed_at IS NULL
      AND revoked_at IS NULL
      AND invite_expires_at > NOW()
    RETURNING id
  `;
  if (!claimed[0]) {
    return { ok: false, error: "Esta invitación ya fue usada", status: 410 };
  }

  let share: ProfileShare | null = null;
  try {
    share = await upsertProfileShare({
      profileId: invite.profile_id,
      ownerUserId: invite.owner_user_id,
      sharedWithUserId: params.userId,
      permissions: {
        can_receive_alerts: invite.can_receive_alerts,
        can_view_profile: invite.can_view_profile,
        can_edit_profile: invite.can_edit_profile,
        can_view_health_book: invite.can_view_health_book,
        can_save_location: invite.can_save_location,
      },
      expiresAt: invite.share_expires_at,
      displayName: invite.invitee_name,
    });
  } finally {
    if (!share) {
      await sql`
        UPDATE profile_share_invites
        SET redeemed_by_user_id = NULL, redeemed_at = NULL
        WHERE id = ${invite.id}
      `;
    }
  }

  if (!share) {
    return { ok: false, error: "No se pudo completar la invitación", status: 500 };
  }

  if (invite.is_secondary_contact && invite.invitee_name && params.phone) {
    // Solo completa un hueco: no pisa un contacto 2 que el dueño haya cargado después.
    await sql`
      UPDATE qr_profiles
      SET secondary_contact_name = ${invite.invitee_name},
          secondary_contact_phone = ${params.phone}
      WHERE id = ${invite.profile_id}
        AND COALESCE(btrim(secondary_contact_phone), '') = ''
        AND COALESCE(btrim(secondary_contact_name), '') IN ('', ${invite.invitee_name})
    `;
  }

  return { ok: true, share };
}

/** Invitaciones sin aceptar ni cancelar (incluye las vencidas en los últimos 30 días). */
export async function listPendingInvitesForOwner(
  ownerUserId: string,
  profileId?: string | null,
): Promise<PendingProfileShareInvite[]> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      ${sql.unsafe(INVITE_COLUMNS)},
      qp.beneficiary_name AS profile_name,
      qp.profile_type
    FROM profile_share_invites i
    JOIN qr_profiles qp ON qp.id = i.profile_id
    WHERE qp.tutor_id = ${ownerUserId}
      AND (${profileId ?? null}::uuid IS NULL OR i.profile_id = ${profileId ?? null}::uuid)
      AND i.revoked_at IS NULL
      AND i.redeemed_at IS NULL
      AND i.invite_expires_at > NOW() - INTERVAL '30 days'
    ORDER BY i.created_at DESC
  `;
  return rows as unknown as PendingProfileShareInvite[];
}

export async function updatePendingProfileShareInvite(params: {
  inviteId: string;
  profileId: string;
  ownerUserId: string;
  permissions: ProfileSharePermissionsInput;
  shareExpiresAt: string | null;
  inviteeName: string | null;
}): Promise<ProfileShareInvite | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const inviteeName = params.inviteeName?.trim() || null;
  const rows = await sql`
    UPDATE profile_share_invites i
    SET
      can_receive_alerts = ${params.permissions.can_receive_alerts},
      can_view_profile = ${params.permissions.can_view_profile},
      can_edit_profile = ${params.permissions.can_edit_profile},
      can_view_health_book = ${params.permissions.can_view_health_book},
      can_save_location = ${params.permissions.can_save_location},
      share_expires_at = ${params.shareExpiresAt},
      invitee_name = ${inviteeName}
    FROM qr_profiles qp
    WHERE i.id = ${params.inviteId}
      AND i.profile_id = ${params.profileId}
      AND qp.id = i.profile_id
      AND qp.tutor_id = ${params.ownerUserId}
      AND i.revoked_at IS NULL
      AND i.redeemed_at IS NULL
    RETURNING ${sql.unsafe(INVITE_COLUMNS)}
  `;
  const row = rows[0] as Record<string, unknown> | undefined;
  return row ? mapInvite(row) : null;
}

/** Cancela una invitación pendiente del dueño y la devuelve. */
export async function revokePendingInvite(params: {
  inviteId: string;
  profileId: string;
  ownerUserId: string;
}): Promise<ProfileShareInvite | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    UPDATE profile_share_invites i
    SET revoked_at = NOW()
    FROM qr_profiles qp
    WHERE i.id = ${params.inviteId}
      AND i.profile_id = ${params.profileId}
      AND qp.id = i.profile_id
      AND qp.tutor_id = ${params.ownerUserId}
      AND i.revoked_at IS NULL
      AND i.redeemed_at IS NULL
    RETURNING ${sql.unsafe(INVITE_COLUMNS)}
  `;
  return rows[0] ? mapInvite(rows[0] as Record<string, unknown>) : null;
}

/** Quita del perfil público el contacto 2 que se cargó junto con la invitación. */
export async function removeInvitedSecondaryContact(
  invite: ProfileShareInvite,
): Promise<void> {
  if (!invite.is_secondary_contact || !invite.invitee_phone) return;
  const sql = getSql();
  await sql`
    UPDATE qr_profiles
    SET secondary_contact_name = NULL, secondary_contact_phone = NULL
    WHERE id = ${invite.profile_id}
      AND secondary_contact_phone = ${invite.invitee_phone}
  `;
}

export async function markInviteSent(inviteId: string): Promise<void> {
  const sql = getSql();
  await sql`
    UPDATE profile_share_invites
    SET last_sent_at = NOW(), send_count = send_count + 1
    WHERE id = ${inviteId}
  `;
}

/** Mails de invitación enviados por un dueño en las últimas 24 horas. */
export async function countRecentInviteEmails(ownerUserId: string): Promise<number> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT COUNT(*)::int AS count
    FROM profile_share_invites
    WHERE owner_user_id = ${ownerUserId}
      AND invitee_email IS NOT NULL
      AND last_sent_at > NOW() - INTERVAL '24 hours'
  `;
  return (rows[0] as { count: number }).count;
}
