import type {
  AlertType,
  MessageSender,
  HolderRelation,
  ProfileType,
  QrProfile,
  ScanLog,
  ScanMessage,
  ScanLogWithProfile,
  User,
} from "@/types/database";
import { getSql } from "@/lib/db/index";
import { ensureDeferredMigrations } from "@/lib/db/ensure-schema";
import { isUuid } from "@/lib/pet-medical";
import { generateSlug, isValidProfileSlug } from "@/lib/utils/slug";

type UserRow = User & {
  password_hash: string | null;
  google_id: string | null;
  avatar_url: string | null;
  deletion_requested_at?: string | null;
  deleted_at?: string | null;
  email_verified_at?: string | null;
};

export async function findUserByEmail(
  email: string,
): Promise<UserRow | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      id, email, password_hash, google_id, avatar_url, full_name, updated_at, created_at,
      deletion_requested_at, deleted_at, email_verified_at
    FROM users
    WHERE email = ${email.toLowerCase()}
    LIMIT 1
  `;
  return (rows[0] as UserRow | undefined) ?? null;
}

export type EmailVerificationRow = {
  email: string;
  full_name: string | null;
  email_verified_at: string | null;
  email_verification_code_hash: string | null;
  email_verification_expires_at: string | null;
  email_verification_sent_at: string | null;
  email_verification_attempts: number;
};

export async function getEmailVerification(
  userId: string,
): Promise<EmailVerificationRow | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      email,
      full_name,
      email_verified_at,
      email_verification_code_hash,
      email_verification_expires_at,
      email_verification_sent_at,
      email_verification_attempts
    FROM users
    WHERE id = ${userId}
    LIMIT 1
  `;
  return (rows[0] as EmailVerificationRow | undefined) ?? null;
}

export async function setEmailVerificationCode(
  userId: string,
  codeHash: string,
  expiresAt: Date,
): Promise<void> {
  const sql = getSql();
  await sql`
    UPDATE users
    SET
      email_verification_code_hash = ${codeHash},
      email_verification_expires_at = ${expiresAt.toISOString()},
      email_verification_sent_at = NOW(),
      email_verification_attempts = 0
    WHERE id = ${userId}
  `;
}

export async function incrementEmailVerificationAttempts(
  userId: string,
): Promise<void> {
  const sql = getSql();
  await sql`
    UPDATE users
    SET email_verification_attempts = email_verification_attempts + 1
    WHERE id = ${userId}
  `;
}

export async function markEmailVerified(userId: string): Promise<void> {
  const sql = getSql();
  await sql`
    UPDATE users
    SET
      email_verified_at = COALESCE(email_verified_at, NOW()),
      email_verification_code_hash = NULL,
      email_verification_expires_at = NULL,
      email_verification_attempts = 0
    WHERE id = ${userId}
  `;
}

export type PasswordResetRecord = {
  id: string;
  email: string;
  full_name: string | null;
  password_hash: string | null;
  google_id: string | null;
  deleted_at: string | null;
  deletion_requested_at: string | null;
  password_reset_token_hash: string | null;
  password_reset_expires_at: string | null;
  password_reset_sent_at: string | null;
};

export async function getPasswordResetRecordByEmail(
  email: string,
): Promise<PasswordResetRecord | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      id,
      email,
      full_name,
      password_hash,
      google_id,
      deleted_at,
      deletion_requested_at,
      password_reset_token_hash,
      password_reset_expires_at::text AS password_reset_expires_at,
      password_reset_sent_at::text AS password_reset_sent_at
    FROM users
    WHERE email = ${email.toLowerCase()}
    LIMIT 1
  `;
  return (rows[0] as PasswordResetRecord | undefined) ?? null;
}

export async function setPasswordResetToken(
  userId: string,
  tokenHash: string,
  expiresAt: Date,
): Promise<void> {
  await ensureDeferredMigrations();
  const sql = getSql();
  await sql`
    UPDATE users
    SET
      password_reset_token_hash = ${tokenHash},
      password_reset_expires_at = ${expiresAt.toISOString()},
      password_reset_sent_at = NOW()
    WHERE id = ${userId}
  `;
}

export async function findUserByPasswordResetTokenHash(
  tokenHash: string,
): Promise<PasswordResetRecord | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      id,
      email,
      full_name,
      password_hash,
      google_id,
      deleted_at,
      deletion_requested_at,
      password_reset_token_hash,
      password_reset_expires_at::text AS password_reset_expires_at,
      password_reset_sent_at::text AS password_reset_sent_at
    FROM users
    WHERE password_reset_token_hash = ${tokenHash}
    LIMIT 1
  `;
  return (rows[0] as PasswordResetRecord | undefined) ?? null;
}

export async function updateUserPassword(
  userId: string,
  passwordHash: string,
): Promise<void> {
  const sql = getSql();
  await sql`
    UPDATE users
    SET
      password_hash = ${passwordHash},
      session_version = session_version + 1,
      password_reset_token_hash = NULL,
      password_reset_expires_at = NULL,
      password_reset_sent_at = NULL,
      updated_at = NOW()
    WHERE id = ${userId}
  `;
}

export async function findUserByGoogleId(
  googleId: string,
): Promise<UserRow | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT id, email, password_hash, google_id, avatar_url, full_name, updated_at, created_at
    FROM users
    WHERE google_id = ${googleId}
    LIMIT 1
  `;
  return (rows[0] as UserRow | undefined) ?? null;
}

export async function createUser(
  email: string,
  passwordHash: string,
  fullName: string,
  legal?: {
    termsVersion: string;
    privacyVersion: string;
    eligibleVersion: string;
  },
): Promise<User> {
  const sql = getSql();
  const acceptedAt = legal ? new Date().toISOString() : null;
  const rows = await sql`
    INSERT INTO users (
      email,
      password_hash,
      full_name,
      accepted_terms_at,
      terms_version,
      privacy_policy_version,
      declared_eligible_at,
      declared_eligible_version
    )
    VALUES (
      ${email.toLowerCase()},
      ${passwordHash},
      ${fullName},
      ${acceptedAt},
      ${legal?.termsVersion ?? null},
      ${legal?.privacyVersion ?? null},
      ${acceptedAt},
      ${legal?.eligibleVersion ?? null}
    )
    RETURNING id, email, full_name, updated_at, created_at
  `;
  return rows[0] as User;
}

export async function recordTermsAcceptance(
  userId: string,
  termsVersion: string,
  privacyVersion: string,
): Promise<void> {
  const sql = getSql();
  await sql`
    UPDATE users
    SET
      accepted_terms_at = COALESCE(accepted_terms_at, NOW()),
      terms_version = ${termsVersion},
      privacy_policy_version = ${privacyVersion}
    WHERE id = ${userId}
  `;
}

export async function recordEligibleDeclaration(
  userId: string,
  eligibleVersion: string,
): Promise<void> {
  const sql = getSql();
  await sql`
    UPDATE users
    SET
      declared_eligible_at = COALESCE(declared_eligible_at, NOW()),
      declared_eligible_version = ${eligibleVersion}
    WHERE id = ${userId}
  `;
}

export async function findUserLegalStatus(userId: string) {
  const sql = getSql();
  const rows = await sql`
    SELECT
      accepted_terms_at,
      terms_version,
      privacy_policy_version,
      declared_eligible_at,
      declared_eligible_version
    FROM users
    WHERE id = ${userId}
    LIMIT 1
  `;
  return (
    (rows[0] as
      | {
          accepted_terms_at: string | null;
          terms_version: string | null;
          privacy_policy_version: string | null;
          declared_eligible_at: string | null;
          declared_eligible_version: string | null;
        }
      | undefined) ?? null
  );
}

export async function createGoogleUser(data: {
  email: string;
  googleId: string;
  fullName: string;
  avatarUrl?: string | null;
  legal?: {
    termsVersion: string;
    privacyVersion: string;
    eligibleVersion: string;
  };
}): Promise<User> {
  const sql = getSql();
  const acceptedAt = data.legal ? new Date().toISOString() : null;
  const rows = await sql`
    INSERT INTO users (
      email,
      google_id,
      full_name,
      avatar_url,
      email_verified_at,
      accepted_terms_at,
      terms_version,
      privacy_policy_version,
      declared_eligible_at,
      declared_eligible_version
    )
    VALUES (
      ${data.email.toLowerCase()},
      ${data.googleId},
      ${data.fullName},
      ${data.avatarUrl ?? null},
      NOW(),
      ${acceptedAt},
      ${data.legal?.termsVersion ?? null},
      ${data.legal?.privacyVersion ?? null},
      ${acceptedAt},
      ${data.legal?.eligibleVersion ?? null}
    )
    RETURNING id, email, full_name, updated_at, created_at
  `;
  return rows[0] as User;
}

export async function linkGoogleAccount(
  userId: string,
  data: {
    googleId: string;
    fullName?: string;
    avatarUrl?: string | null;
  },
): Promise<User> {
  const sql = getSql();
  const rows = await sql`
    UPDATE users
    SET
      google_id = ${data.googleId},
      full_name = COALESCE(NULLIF(${data.fullName ?? ""}, ""), full_name),
      avatar_url = COALESCE(${data.avatarUrl ?? null}, avatar_url)
    WHERE id = ${userId}
    RETURNING id, email, full_name, updated_at, created_at
  `;
  return rows[0] as User;
}

export async function findOrCreateGoogleUser(
  profile: {
    id: string;
    email: string;
    name: string;
    picture?: string;
  },
  legal?: {
    termsVersion: string;
    privacyVersion: string;
    eligibleVersion: string;
  },
): Promise<User> {
  const byGoogle = await findUserByGoogleId(profile.id);
  if (byGoogle) return byGoogle;

  const byEmail = await findUserByEmail(profile.email);
  if (byEmail) {
    return linkGoogleAccount(byEmail.id, {
      googleId: profile.id,
      fullName: profile.name,
      avatarUrl: profile.picture,
    });
  }

  return createGoogleUser({
    email: profile.email,
    googleId: profile.id,
    fullName: profile.name,
    avatarUrl: profile.picture,
    legal,
  });
}

export async function listQrProfilesByTutor(tutorId: string): Promise<QrProfile[]> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      id, tutor_id, slug, profile_type, beneficiary_name,
      emergency_contact_name, emergency_contact_phone,
      secondary_contact_name, secondary_contact_phone,
      instructions, medical_notes, allergies, blood_type, health_insurance,
      pet_breed, pet_birth_date::text AS pet_birth_date,
      clinical_pdf_filename, clinical_pdf_uploaded_at,
      saved_latitude, saved_longitude, saved_location_at,
      sensitive_data_consent_at, sensitive_data_consent_version,
      holder_relation, is_active, created_at,
      CASE WHEN avatar_data IS NOT NULL THEN encode(avatar_data, 'base64') ELSE NULL END AS avatar_b64,
      avatar_mime,
      profile_pro_active(id) AS pro_active, profile_pro_until(id) AS pro_until
    FROM qr_profiles
    WHERE tutor_id = ${tutorId}
    ORDER BY created_at DESC
  `;
  return rows as QrProfile[];
}

export async function findQrProfileBySlug(
  slug: string,
  activeOnly = true,
): Promise<QrProfile | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = activeOnly
    ? await sql`
        SELECT
          id, tutor_id, slug, profile_type, beneficiary_name,
          emergency_contact_name, emergency_contact_phone,
          secondary_contact_name, secondary_contact_phone,
          instructions, medical_notes, allergies, blood_type, health_insurance,
      pet_breed, pet_birth_date::text AS pet_birth_date,
          clinical_pdf_filename, clinical_pdf_uploaded_at,
          saved_latitude, saved_longitude, saved_location_at,
          is_active, created_at,
          CASE WHEN avatar_data IS NOT NULL THEN encode(avatar_data, 'base64') ELSE NULL END AS avatar_b64,
          avatar_mime
        FROM qr_profiles
        WHERE slug = ${slug} AND is_active = TRUE
          AND NOT EXISTS (
            SELECT 1 FROM users u
            WHERE u.id = qr_profiles.tutor_id
              AND (u.deletion_requested_at IS NOT NULL OR u.deleted_at IS NOT NULL)
          )
        LIMIT 1
      `
    : await sql`
        SELECT
          id, tutor_id, slug, profile_type, beneficiary_name,
          emergency_contact_name, emergency_contact_phone,
          secondary_contact_name, secondary_contact_phone,
          instructions, medical_notes, allergies, blood_type, health_insurance,
      pet_breed, pet_birth_date::text AS pet_birth_date,
          clinical_pdf_filename, clinical_pdf_uploaded_at,
          saved_latitude, saved_longitude, saved_location_at,
          is_active, created_at,
          CASE WHEN avatar_data IS NOT NULL THEN encode(avatar_data, 'base64') ELSE NULL END AS avatar_b64,
          avatar_mime
        FROM qr_profiles
        WHERE slug = ${slug}
        LIMIT 1
      `;
  return (rows[0] as QrProfile | undefined) ?? null;
}

export async function findQrProfileById(id: string): Promise<QrProfile | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      id, tutor_id, slug, profile_type, beneficiary_name,
      emergency_contact_name, emergency_contact_phone,
      secondary_contact_name, secondary_contact_phone,
      instructions, medical_notes, allergies, blood_type, health_insurance,
      pet_breed, pet_birth_date::text AS pet_birth_date,
      clinical_pdf_filename, clinical_pdf_uploaded_at,
      saved_latitude, saved_longitude, saved_location_at,
      sensitive_data_consent_at, sensitive_data_consent_version,
      holder_relation, veterinary_id, is_active, created_at,
      CASE WHEN avatar_data IS NOT NULL THEN encode(avatar_data, 'base64') ELSE NULL END AS avatar_b64,
      avatar_mime
    FROM qr_profiles
    WHERE id = ${id}
    LIMIT 1
  `;
  return (rows[0] as QrProfile | undefined) ?? null;
}

export async function findActiveQrProfileById(
  id: string,
): Promise<QrProfile | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      id, tutor_id, slug, profile_type, beneficiary_name,
      emergency_contact_name, emergency_contact_phone,
      secondary_contact_name, secondary_contact_phone,
      instructions, medical_notes, allergies, blood_type, health_insurance,
      pet_breed, pet_birth_date::text AS pet_birth_date,
      clinical_pdf_filename, clinical_pdf_uploaded_at,
      sensitive_data_consent_at, sensitive_data_consent_version,
      is_active, created_at
    FROM qr_profiles
    WHERE id = ${id} AND is_active = TRUE
    LIMIT 1
  `;
  return (rows[0] as QrProfile | undefined) ?? null;
}

/** Genera un slug opaco verificando unicidad en la base de datos. */
export async function generateUniqueProfileSlug(): Promise<string> {
  await ensureDeferredMigrations();
  const sql = getSql();
  for (let attempt = 0; attempt < 8; attempt++) {
    const slug = generateSlug();
    const rows = await sql`
      SELECT 1 AS found FROM qr_profiles WHERE slug = ${slug} LIMIT 1
    `;
    if (!rows[0]) return slug;
  }
  throw new Error("No se pudo generar un slug único para el perfil");
}

export async function createQrProfile(
  data: {
    tutor_id: string;
    slug: string;
    profile_type?: ProfileType;
    beneficiary_name: string;
    emergency_contact_name: string;
    emergency_contact_phone: string;
    secondary_contact_name?: string | null;
    secondary_contact_phone?: string | null;
    instructions: string;
    medical_notes?: string;
    allergies?: string;
    blood_type?: string | null;
    health_insurance?: string | null;
    is_active?: boolean;
    sensitive_data_consent_at?: string | null;
    sensitive_data_consent_version?: string | null;
    pet_breed?: string | null;
    pet_birth_date?: string | null;
    holder_relation?: HolderRelation | null;
    veterinary_id?: string | null;
  },
): Promise<QrProfile> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO qr_profiles (
      tutor_id, slug, profile_type, beneficiary_name, emergency_contact_name,
      emergency_contact_phone, secondary_contact_name, secondary_contact_phone,
      instructions, medical_notes, allergies, blood_type, health_insurance, is_active,
      sensitive_data_consent_at, sensitive_data_consent_version,
      pet_breed, pet_birth_date, holder_relation, veterinary_id
    )
    VALUES (
      ${data.tutor_id},
      ${data.slug},
      ${data.profile_type ?? "person"},
      ${data.beneficiary_name},
      ${data.emergency_contact_name},
      ${data.emergency_contact_phone},
      ${data.secondary_contact_name ?? null},
      ${data.secondary_contact_phone ?? null},
      ${data.instructions},
      ${data.medical_notes ?? ""},
      ${data.allergies ?? ""},
      ${data.blood_type ?? null},
      ${data.health_insurance ?? null},
      ${data.is_active ?? true},
      ${data.sensitive_data_consent_at ?? null},
      ${data.sensitive_data_consent_version ?? null},
      ${data.pet_breed ?? null},
      ${data.pet_birth_date ?? null}::date,
      ${data.holder_relation ?? null},
      ${data.veterinary_id ?? null}
    )
    RETURNING
      id, tutor_id, slug, profile_type, beneficiary_name,
      emergency_contact_name, emergency_contact_phone,
      secondary_contact_name, secondary_contact_phone,
      instructions, medical_notes, allergies, blood_type, health_insurance,
      pet_breed, pet_birth_date::text AS pet_birth_date,
      clinical_pdf_filename, clinical_pdf_uploaded_at,
      saved_latitude, saved_longitude, saved_location_at,
      sensitive_data_consent_at, sensitive_data_consent_version,
      holder_relation, veterinary_id, is_active, created_at
  `;
  return rows[0] as QrProfile;
}

const ALLOWED_AVATAR_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const MAX_AVATAR_BYTES = 1.5 * 1024 * 1024;

/**
 * Guarda la foto de perfil (avatar). Si `tutorId` se pasa, solo actualiza si el
 * perfil pertenece a ese tutor. Lanza si el formato o tamaño no son válidos.
 */
export async function setProfileAvatar(
  profileId: string,
  tutorId: string | null,
  base64Data: string,
  mime: string,
): Promise<void> {
  const cleanMime = mime.toLowerCase().split(";")[0]?.trim() ?? "";
  if (!ALLOWED_AVATAR_MIMES.has(cleanMime)) {
    throw new Error("Formato de imagen no permitido (JPEG, PNG o WebP)");
  }
  const clean = sanitizeBase64(base64Data);
  const bytes = Buffer.from(clean, "base64").byteLength;
  if (bytes <= 0) {
    throw new Error("La foto está vacía");
  }
  if (bytes > MAX_AVATAR_BYTES) {
    throw new Error("La foto supera el máximo de 1.5 MB");
  }

  const sql = getSql();
  if (tutorId) {
    await sql`
      UPDATE qr_profiles
      SET avatar_data = decode(${clean}, 'base64'), avatar_mime = ${cleanMime}
      WHERE id = ${profileId} AND tutor_id = ${tutorId}
    `;
  } else {
    await sql`
      UPDATE qr_profiles
      SET avatar_data = decode(${clean}, 'base64'), avatar_mime = ${cleanMime}
      WHERE id = ${profileId}
    `;
  }
}

export async function clearProfileAvatar(
  profileId: string,
  tutorId: string,
): Promise<void> {
  const sql = getSql();
  await sql`
    UPDATE qr_profiles
    SET avatar_data = NULL, avatar_mime = NULL
    WHERE id = ${profileId} AND tutor_id = ${tutorId}
  `;
}

export async function updateQrProfile(
  id: string,
  tutorId: string,
  data: Partial<
      Pick<
      QrProfile,
      | "beneficiary_name"
      | "profile_type"
      | "emergency_contact_name"
      | "emergency_contact_phone"
      | "secondary_contact_name"
      | "secondary_contact_phone"
      | "instructions"
      | "medical_notes"
      | "allergies"
      | "blood_type"
      | "health_insurance"
      | "pet_breed"
      | "pet_birth_date"
      | "veterinary_id"
      | "is_active"
      | "sensitive_data_consent_at"
      | "sensitive_data_consent_version"
    >
  >,
): Promise<QrProfile | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const existing = await findQrProfileById(id);
  if (!existing || existing.tutor_id !== tutorId) return null;

  const rows = await sql`
    UPDATE qr_profiles
    SET
      beneficiary_name = ${data.beneficiary_name ?? existing.beneficiary_name},
      profile_type = ${data.profile_type ?? existing.profile_type ?? "person"},
      emergency_contact_name = ${data.emergency_contact_name ?? existing.emergency_contact_name},
      emergency_contact_phone = ${data.emergency_contact_phone ?? existing.emergency_contact_phone},
      secondary_contact_name = ${data.secondary_contact_name !== undefined ? data.secondary_contact_name : existing.secondary_contact_name},
      secondary_contact_phone = ${data.secondary_contact_phone !== undefined ? data.secondary_contact_phone : existing.secondary_contact_phone},
      instructions = ${data.instructions ?? existing.instructions},
      medical_notes = ${data.medical_notes ?? existing.medical_notes ?? ""},
      allergies = ${data.allergies !== undefined ? data.allergies : existing.allergies ?? ""},
      blood_type = ${data.blood_type !== undefined ? data.blood_type : existing.blood_type ?? null},
      health_insurance = ${data.health_insurance !== undefined ? data.health_insurance : existing.health_insurance ?? null},
      pet_breed = ${data.pet_breed !== undefined ? data.pet_breed : existing.pet_breed ?? null},
      pet_birth_date = ${data.pet_birth_date !== undefined ? data.pet_birth_date : existing.pet_birth_date ?? null}::date,
      veterinary_id = ${data.veterinary_id !== undefined ? data.veterinary_id : existing.veterinary_id ?? null},
      is_active = ${data.is_active ?? existing.is_active},
      sensitive_data_consent_at = ${data.sensitive_data_consent_at !== undefined ? data.sensitive_data_consent_at : existing.sensitive_data_consent_at ?? null},
      sensitive_data_consent_version = ${data.sensitive_data_consent_version !== undefined ? data.sensitive_data_consent_version : existing.sensitive_data_consent_version ?? null}
    WHERE id = ${id} AND tutor_id = ${tutorId}
    RETURNING
      id, tutor_id, slug, profile_type, beneficiary_name,
      emergency_contact_name, emergency_contact_phone,
      secondary_contact_name, secondary_contact_phone,
      instructions, medical_notes, allergies, blood_type, health_insurance,
      pet_breed, pet_birth_date::text AS pet_birth_date,
      clinical_pdf_filename, clinical_pdf_uploaded_at,
      saved_latitude, saved_longitude, saved_location_at,
      sensitive_data_consent_at, sensitive_data_consent_version,
      veterinary_id, is_active, created_at
  `;
  return (rows[0] as QrProfile | undefined) ?? null;
}

export async function updateQrProfileById(
  id: string,
  data: Partial<
    Pick<
      QrProfile,
      | "beneficiary_name"
      | "profile_type"
      | "emergency_contact_name"
      | "emergency_contact_phone"
      | "secondary_contact_name"
      | "secondary_contact_phone"
      | "instructions"
      | "medical_notes"
      | "allergies"
      | "blood_type"
      | "health_insurance"
      | "pet_breed"
      | "pet_birth_date"
      | "veterinary_id"
      | "is_active"
      | "sensitive_data_consent_at"
      | "sensitive_data_consent_version"
    >
  >,
): Promise<QrProfile | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const existing = await findQrProfileById(id);
  if (!existing) return null;

  const rows = await sql`
    UPDATE qr_profiles
    SET
      beneficiary_name = ${data.beneficiary_name ?? existing.beneficiary_name},
      profile_type = ${data.profile_type ?? existing.profile_type ?? "person"},
      emergency_contact_name = ${data.emergency_contact_name ?? existing.emergency_contact_name},
      emergency_contact_phone = ${data.emergency_contact_phone ?? existing.emergency_contact_phone},
      secondary_contact_name = ${data.secondary_contact_name !== undefined ? data.secondary_contact_name : existing.secondary_contact_name},
      secondary_contact_phone = ${data.secondary_contact_phone !== undefined ? data.secondary_contact_phone : existing.secondary_contact_phone},
      instructions = ${data.instructions ?? existing.instructions},
      medical_notes = ${data.medical_notes ?? existing.medical_notes ?? ""},
      allergies = ${data.allergies !== undefined ? data.allergies : existing.allergies ?? ""},
      blood_type = ${data.blood_type !== undefined ? data.blood_type : existing.blood_type ?? null},
      health_insurance = ${data.health_insurance !== undefined ? data.health_insurance : existing.health_insurance ?? null},
      pet_breed = ${data.pet_breed !== undefined ? data.pet_breed : existing.pet_breed ?? null},
      pet_birth_date = ${data.pet_birth_date !== undefined ? data.pet_birth_date : existing.pet_birth_date ?? null}::date,
      veterinary_id = ${data.veterinary_id !== undefined ? data.veterinary_id : existing.veterinary_id ?? null},
      is_active = ${data.is_active ?? existing.is_active},
      sensitive_data_consent_at = ${data.sensitive_data_consent_at !== undefined ? data.sensitive_data_consent_at : existing.sensitive_data_consent_at ?? null},
      sensitive_data_consent_version = ${data.sensitive_data_consent_version !== undefined ? data.sensitive_data_consent_version : existing.sensitive_data_consent_version ?? null}
    WHERE id = ${id}
    RETURNING
      id, tutor_id, slug, profile_type, beneficiary_name,
      emergency_contact_name, emergency_contact_phone,
      secondary_contact_name, secondary_contact_phone,
      instructions, medical_notes, allergies, blood_type, health_insurance,
      pet_breed, pet_birth_date::text AS pet_birth_date,
      clinical_pdf_filename, clinical_pdf_uploaded_at,
      saved_latitude, saved_longitude, saved_location_at,
      sensitive_data_consent_at, sensitive_data_consent_version,
      veterinary_id, is_active, created_at
  `;
  return (rows[0] as QrProfile | undefined) ?? null;
}

export async function deleteQrProfile(
  id: string,
  tutorId: string,
): Promise<boolean> {
  const sql = getSql();
  const rows = await sql`
    DELETE FROM qr_profiles
    WHERE id = ${id} AND tutor_id = ${tutorId}
    RETURNING id
  `;
  return rows.length > 0;
}

/**
 * Guarda una ubicación de perfil objeto (historial + última posición). No crea alerta ni notifica.
 */
export async function saveObjectProfileLocation(
  slug: string,
  latitude: number,
  longitude: number,
): Promise<{ id: string; beneficiary_name: string; saved_location_at: string } | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    UPDATE qr_profiles
    SET
      saved_latitude = ${latitude},
      saved_longitude = ${longitude},
      saved_location_at = NOW()
    WHERE slug = ${slug}
      AND is_active = TRUE
      AND profile_type = 'object'
    RETURNING id, beneficiary_name, saved_location_at
  `;
  const row = rows[0] as
    | { id: string; beneficiary_name: string; saved_location_at: string }
    | undefined;
  if (!row) return null;

  try {
    await sql`
      INSERT INTO object_saved_locations (profile_id, latitude, longitude)
      VALUES (${row.id}, ${latitude}, ${longitude})
    `;
  } catch {
    /* Historial opcional si la migración 031 aún no corrió en prod */
  }

  return row;
}

export async function listObjectSavedLocations(
  profileId: string,
  limit = 30,
): Promise<
  Array<{
    id: string;
    latitude: number;
    longitude: number;
    created_at: string;
  }>
> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT id, latitude, longitude, created_at
    FROM object_saved_locations
    WHERE profile_id = ${profileId}
    ORDER BY created_at DESC
    LIMIT ${limit}
  `;
  return rows as Array<{
    id: string;
    latitude: number;
    longitude: number;
    created_at: string;
  }>;
}

/** Misma ventana que el cooldown de push por escaneo (`scanPush`). */
export const SCAN_SESSION_UPGRADE_MS = 5 * 60 * 1000;

export async function createScanLog(data: {
  profile_id: string;
  user_agent?: string | null;
  alert_type?: AlertType;
  latitude?: number | null;
  longitude?: number | null;
  location_is_approximate?: boolean;
}): Promise<Pick<ScanLog, "id" | "scanned_at">> {
  const sql = getSql();
  const rows = await sql`
    INSERT INTO scan_logs (
      profile_id, user_agent, alert_type, latitude, longitude, location_is_approximate
    )
    VALUES (
      ${data.profile_id},
      ${data.user_agent ?? null},
      ${data.alert_type ?? "scan"},
      ${data.latitude ?? null},
      ${data.longitude ?? null},
      ${data.location_is_approximate ?? false}
    )
    RETURNING id, scanned_at
  `;
  return (rows[0] as Pick<ScanLog, "id" | "scanned_at">);
}

/** Convierte un escaneo reciente en SOS (misma sesión / cadencia de 5 min). */
export async function upgradeScanLogToSos(params: {
  scanLogId: string;
  profileId: string;
  latitude?: number | null;
  longitude?: number | null;
  locationIsApproximate?: boolean;
}): Promise<Pick<ScanLog, "id" | "scanned_at" | "alert_type"> | null> {
  const sql = getSql();
  const rows = await sql`
    UPDATE scan_logs
    SET
      alert_type = 'sos',
      latitude = COALESCE(${params.latitude ?? null}, latitude),
      longitude = COALESCE(${params.longitude ?? null}, longitude),
      location_is_approximate = CASE
        WHEN ${params.latitude != null} AND ${params.longitude != null}
          THEN COALESCE(${params.locationIsApproximate ?? false}, FALSE)
        ELSE location_is_approximate
      END
    WHERE id = ${params.scanLogId}
      AND profile_id = ${params.profileId}
      AND alert_type = 'scan'
      AND scanned_at > NOW() - INTERVAL '5 minutes'
    RETURNING id, scanned_at, alert_type
  `;
  return (rows[0] as Pick<ScanLog, "id" | "scanned_at" | "alert_type">) ?? null;
}

export async function findRecentScanLogForSosUpgrade(
  profileId: string,
): Promise<Pick<ScanLog, "id" | "scanned_at" | "alert_type"> | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT id, scanned_at, alert_type
    FROM scan_logs
    WHERE profile_id = ${profileId}
      AND alert_type = 'scan'
      AND scanned_at > NOW() - INTERVAL '5 minutes'
    ORDER BY scanned_at DESC
    LIMIT 1
  `;
  return (rows[0] as Pick<ScanLog, "id" | "scanned_at" | "alert_type">) ?? null;
}

export async function listScanLogsByTutor(
  tutorId: string,
  limit = 50,
): Promise<ScanLogWithProfile[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      sl.*,
      qp.beneficiary_name,
      qp.slug
    FROM scan_logs sl
    JOIN qr_profiles qp ON qp.id = sl.profile_id
    WHERE qp.tutor_id = ${tutorId}
    ORDER BY sl.scanned_at DESC
    LIMIT ${limit}
  `;
  return rows as ScanLogWithProfile[];
}

export async function countUnreadScanLogs(tutorId: string): Promise<number> {
  const sql = getSql();
  const rows = await sql`
    SELECT COUNT(*)::int AS count
    FROM scan_logs sl
    JOIN qr_profiles qp ON qp.id = sl.profile_id
    WHERE qp.tutor_id = ${tutorId}
      AND sl.read_at IS NULL
  `;
  return (rows[0] as { count: number }).count;
}

export async function findScanLogForTutor(
  scanLogId: string,
  tutorId: string,
): Promise<ScanLogWithProfile | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT sl.*, qp.beneficiary_name, qp.slug
    FROM scan_logs sl
    JOIN qr_profiles qp ON qp.id = sl.profile_id
    WHERE sl.id = ${scanLogId} AND qp.tutor_id = ${tutorId}
    LIMIT 1
  `;
  return (rows[0] as ScanLogWithProfile | undefined) ?? null;
}

export async function markScanLogRead(
  scanLogId: string,
  tutorId: string,
): Promise<boolean> {
  const sql = getSql();
  const rows = await sql`
    UPDATE scan_logs sl
    SET read_at = NOW()
    FROM qr_profiles qp
    WHERE sl.id = ${scanLogId}
      AND sl.profile_id = qp.id
      AND qp.tutor_id = ${tutorId}
    RETURNING sl.id
  `;
  return rows.length > 0;
}

/** Devuelve `read_at` del scan log, o `undefined` si no existe. */
export async function getScanLogReadAt(
  scanLogId: string,
): Promise<string | null | undefined> {
  const sql = getSql();
  const rows = await sql`
    SELECT read_at
    FROM scan_logs
    WHERE id = ${scanLogId}
    LIMIT 1
  `;
  const row = rows[0] as { read_at: string | null } | undefined;
  return row?.read_at;
}

export async function findScanLogById(
  scanLogId: string,
): Promise<(ScanLog & { beneficiary_name: string }) | null> {
  if (!isUuid(scanLogId)) return null;
  const sql = getSql();
  const rows = await sql`
    SELECT sl.*, qp.beneficiary_name
    FROM scan_logs sl
    JOIN qr_profiles qp ON qp.id = sl.profile_id
    WHERE sl.id = ${scanLogId}
    LIMIT 1
  `;
  return (rows[0] as (ScanLog & { beneficiary_name: string }) | undefined) ?? null;
}

export async function addScannerNote(
  scanLogId: string,
  note: string,
): Promise<(ScanLog & { beneficiary_name: string; emergency_contact_name: string; emergency_contact_phone: string }) | null> {
  const sql = getSql();
  await sql`
    UPDATE scan_logs
    SET
      scanner_note = ${note.trim()},
      note_added_at = NOW(),
      read_at = NULL
    WHERE id = ${scanLogId}
  `;
  const rows = await sql`
    SELECT sl.*, qp.beneficiary_name, qp.emergency_contact_name, qp.emergency_contact_phone
    FROM scan_logs sl
    JOIN qr_profiles qp ON qp.id = sl.profile_id
    WHERE sl.id = ${scanLogId}
    LIMIT 1
  `;
  return (rows[0] as (ScanLog & { beneficiary_name: string; emergency_contact_name: string; emergency_contact_phone: string }) | undefined) ?? null;
}

/**
 * Guarda la precisión aparte y sin propagar errores: la ubicación y el SOS
 * no pueden fallar por este dato.
 */
export async function setScanLogAccuracy(
  scanLogId: string,
  accuracyM: number | null,
): Promise<void> {
  try {
    await ensureDeferredMigrations();
    const sql = getSql();
    await sql`
      UPDATE scan_logs SET location_accuracy_m = ${accuracyM} WHERE id = ${scanLogId}
    `;
  } catch (error) {
    console.error("[scan-logs] could not store accuracy", error);
  }
}

export async function updateScanLogLocation(
  scanLogId: string,
  latitude: number,
  longitude: number,
): Promise<{
  scanned_at: string;
  profile_id: string;
  beneficiary_name: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
} | null> {
  const sql = getSql();
  const rows = await sql`
    UPDATE scan_logs
    SET
      latitude = ${latitude},
      longitude = ${longitude},
      location_is_approximate = FALSE,
      read_at = NULL
    WHERE id = ${scanLogId}
    RETURNING id, scanned_at, profile_id
  `;
  const log = rows[0] as
    | { id: string; scanned_at: string; profile_id: string }
    | undefined;
  if (!log) return null;

  const profileRows = await sql`
    SELECT beneficiary_name, emergency_contact_name, emergency_contact_phone
    FROM qr_profiles
    WHERE id = ${log.profile_id}
    LIMIT 1
  `;
  const profile = profileRows[0] as
    | {
        beneficiary_name: string;
        emergency_contact_name: string;
        emergency_contact_phone: string;
      }
    | undefined;
  if (!profile) return null;

  return {
    scanned_at: log.scanned_at,
    profile_id: log.profile_id,
    ...profile,
  };
}

export async function savePushSubscription(
  userId: string,
  subscription: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
    userAgent?: string | null;
  },
): Promise<"ok" | "conflict"> {
  const sql = getSql();
  const existing = await sql`
    SELECT user_id FROM push_subscriptions WHERE endpoint = ${subscription.endpoint} LIMIT 1
  `;
  const row = existing[0] as { user_id: string } | undefined;
  if (row && row.user_id !== userId) {
    return "conflict";
  }

  await sql`
    INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth, user_agent, updated_at)
    VALUES (
      ${userId},
      ${subscription.endpoint},
      ${subscription.keys.p256dh},
      ${subscription.keys.auth},
      ${subscription.userAgent ?? null},
      NOW()
    )
    ON CONFLICT (endpoint) DO UPDATE
      SET p256dh = EXCLUDED.p256dh,
          auth = EXCLUDED.auth,
          user_agent = COALESCE(EXCLUDED.user_agent, push_subscriptions.user_agent),
          updated_at = NOW()
      WHERE push_subscriptions.user_id = ${userId}
  `;
  return "ok";
}

export async function deletePushSubscription(
  userId: string,
  endpoint: string,
): Promise<void> {
  const sql = getSql();
  await sql`
    DELETE FROM push_subscriptions
    WHERE user_id = ${userId} AND endpoint = ${endpoint}
  `;
}

export async function deletePushSubscriptionById(
  userId: string,
  subscriptionId: string,
): Promise<boolean> {
  const sql = getSql();
  const rows = await sql`
    DELETE FROM push_subscriptions
    WHERE user_id = ${userId} AND id = ${subscriptionId}
    RETURNING id
  `;
  return rows.length > 0;
}

export async function listPushSubscriptionDevices(userId: string) {
  const sql = getSql();
  const rows = await sql`
    SELECT id, endpoint, user_agent, created_at, updated_at
    FROM push_subscriptions
    WHERE user_id = ${userId}
    ORDER BY updated_at DESC
  `;
  return rows as {
    id: string;
    endpoint: string;
    user_agent: string | null;
    created_at: string;
    updated_at: string;
  }[];
}

export async function listPushSubscriptionsByUser(userId: string) {
  const sql = getSql();
  const rows = await sql`
    SELECT endpoint, p256dh, auth
    FROM push_subscriptions
    WHERE user_id = ${userId}
  `;
  return rows as { endpoint: string; p256dh: string; auth: string }[];
}

export async function listScanMessages(scanLogId: string): Promise<ScanMessage[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      id,
      scan_log_id,
      sender,
      body,
      created_at,
      media_type,
      media_mime,
      media_filename,
      CASE
        WHEN media_data IS NOT NULL THEN encode(media_data, 'base64')
        ELSE NULL
      END AS media_b64
    FROM scan_messages
    WHERE scan_log_id = ${scanLogId}
    ORDER BY created_at ASC
  `;
  return rows as ScanMessage[];
}

/** Autores de las respuestas de la familia. Nunca se le manda a quien escaneó. */
export async function listScanMessageAuthors(
  scanLogId: string,
): Promise<{ id: string; user_id: string; full_name: string | null }[]> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT sm.id, u.id AS user_id, u.full_name
    FROM scan_messages sm
    JOIN users u ON u.id = sm.sender_user_id
    WHERE sm.scan_log_id = ${scanLogId}
  `;
  return rows as { id: string; user_id: string; full_name: string | null }[];
}

export async function findScanLogBySlugAccess(
  scanLogId: string,
  slug: string,
): Promise<(ScanLog & { beneficiary_name: string; tutor_id: string }) | null> {
  if (!isUuid(scanLogId)) return null;
  const sql = getSql();
  const rows = await sql`
    SELECT sl.*, qp.beneficiary_name, qp.tutor_id
    FROM scan_logs sl
    JOIN qr_profiles qp ON qp.id = sl.profile_id
    WHERE sl.id = ${scanLogId} AND qp.slug = ${slug} AND qp.is_active = TRUE
    LIMIT 1
  `;
  return (rows[0] as (ScanLog & { beneficiary_name: string; tutor_id: string }) | undefined) ?? null;
}

const MAX_SCAN_MEDIA_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const ALLOWED_AUDIO_MIMES = new Set([
  "audio/webm",
  "audio/mp4",
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
  "audio/x-m4a",
  "audio/aac",
]);

export type ScanMessageMediaInput = {
  type: "image" | "audio";
  mime: string;
  filename: string;
  base64Data: string;
};

// Normaliza el base64 antes de pasarlo a Postgres decode(): quita el prefijo
// "data:<mime>;base64," (incluso con params tipo ;codecs=opus) y cualquier
// símbolo fuera del alfabeto base64 (espacios, saltos de línea, ":", etc.).
function sanitizeBase64(input: string): string {
  const commaIdx = input.indexOf(",");
  const withoutPrefix =
    input.startsWith("data:") && commaIdx >= 0
      ? input.slice(commaIdx + 1)
      : input;
  return withoutPrefix.replace(/[^A-Za-z0-9+/=]/g, "");
}

function assertValidScanMedia(media: ScanMessageMediaInput): void {
  const mime = media.mime.toLowerCase().split(";")[0]?.trim() ?? "";
  const allowed =
    media.type === "image" ? ALLOWED_IMAGE_MIMES : ALLOWED_AUDIO_MIMES;
  if (!allowed.has(mime)) {
    throw new Error(
      media.type === "image"
        ? "Formato de imagen no permitido (JPEG, PNG, WebP o GIF)"
        : "Formato de audio no permitido",
    );
  }
  const byteLength = Buffer.from(
    sanitizeBase64(media.base64Data),
    "base64",
  ).byteLength;
  if (byteLength <= 0) {
    throw new Error("Archivo vacío");
  }
  if (byteLength > MAX_SCAN_MEDIA_BYTES) {
    throw new Error("El archivo supera el máximo de 2 MB");
  }
}

export async function addScanMessage(
  scanLogId: string,
  sender: MessageSender,
  body: string,
  media?: ScanMessageMediaInput | null,
  senderUserId: string | null = null,
): Promise<ScanMessage | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const trimmed = body.trim();
  if (!trimmed && !media) {
    throw new Error("Mensaje o archivo requerido");
  }

  let mediaType: string | null = null;
  let mediaMime: string | null = null;
  let mediaFilename: string | null = null;
  let mediaB64: string | null = null;

  if (media) {
    assertValidScanMedia(media);
    mediaType = media.type;
    mediaMime = media.mime.toLowerCase().split(";")[0]?.trim() ?? media.mime;
    mediaFilename =
      media.filename.trim() ||
      `${media.type}.${media.type === "image" ? "jpg" : "webm"}`;
    mediaB64 = sanitizeBase64(media.base64Data);
  }

  const noteForLog =
    trimmed ||
    (mediaType === "image" ? "[Foto]" : mediaType === "audio" ? "[Audio]" : "");

  const rows = mediaB64
    ? await sql`
        INSERT INTO scan_messages (
          scan_log_id, sender_user_id, sender, body,
          media_type, media_mime, media_filename, media_data
        )
        VALUES (
          ${scanLogId},
          ${senderUserId},
          ${sender},
          ${trimmed},
          ${mediaType},
          ${mediaMime},
          ${mediaFilename},
          decode(${mediaB64}, 'base64')
        )
        RETURNING
          id, scan_log_id, sender, body, created_at,
          media_type, media_mime, media_filename,
          encode(media_data, 'base64') AS media_b64
      `
    : await sql`
        INSERT INTO scan_messages (scan_log_id, sender_user_id, sender, body)
        VALUES (${scanLogId}, ${senderUserId}, ${sender}, ${trimmed})
        RETURNING
          id, scan_log_id, sender, body, created_at,
          media_type, media_mime, media_filename,
          NULL::text AS media_b64
      `;

  const message = rows[0] as ScanMessage | undefined;
  if (!message) return null;

  if (sender === "public") {
    await sql`
      UPDATE scan_logs
      SET
        scanner_note = ${noteForLog},
        note_added_at = NOW(),
        read_at = NULL
      WHERE id = ${scanLogId}
    `;
  }

  return message;
}

export async function getScanLogContextForNotify(scanLogId: string) {
  const sql = getSql();
  const rows = await sql`
    SELECT
      sl.*,
      qp.beneficiary_name,
      qp.tutor_id,
      qp.emergency_contact_name,
      qp.emergency_contact_phone
    FROM scan_logs sl
    JOIN qr_profiles qp ON qp.id = sl.profile_id
    WHERE sl.id = ${scanLogId}
    LIMIT 1
  `;
  return (rows[0] as
    | (ScanLog & {
        beneficiary_name: string;
        tutor_id: string;
        emergency_contact_name: string;
        emergency_contact_phone: string;
      })
    | undefined) ?? null;
}

const MAX_CLINICAL_PDF_BYTES = 5 * 1024 * 1024;

export async function setClinicalPdf(
  profileId: string,
  tutorId: string,
  base64Data: string,
  filename: string,
): Promise<QrProfile | null> {
  const byteLength = Buffer.from(base64Data, "base64").byteLength;
  if (byteLength > MAX_CLINICAL_PDF_BYTES) {
    throw new Error("PDF demasiado grande (máx. 5 MB)");
  }

  const sql = getSql();
  const existing = await findQrProfileById(profileId);
  if (!existing || existing.tutor_id !== tutorId) return null;
  if (existing.profile_type !== "pet") {
    throw new Error("El PDF clínico solo está disponible para perfiles de mascota");
  }

  const rows = await sql`
    UPDATE qr_profiles
    SET
      clinical_pdf = decode(${base64Data}, 'base64'),
      clinical_pdf_filename = ${filename},
      clinical_pdf_uploaded_at = NOW()
    WHERE id = ${profileId} AND tutor_id = ${tutorId}
    RETURNING
      id, tutor_id, slug, profile_type, beneficiary_name,
      emergency_contact_name, emergency_contact_phone,
      secondary_contact_name, secondary_contact_phone,
      instructions, medical_notes, allergies, blood_type, health_insurance,
      pet_breed, pet_birth_date::text AS pet_birth_date,
      clinical_pdf_filename, clinical_pdf_uploaded_at,
      sensitive_data_consent_at, sensitive_data_consent_version,
      is_active, created_at
  `;
  return (rows[0] as QrProfile | undefined) ?? null;
}

export async function clearClinicalPdf(
  profileId: string,
  tutorId: string,
): Promise<QrProfile | null> {
  const sql = getSql();
  const existing = await findQrProfileById(profileId);
  if (!existing || existing.tutor_id !== tutorId) return null;

  const rows = await sql`
    UPDATE qr_profiles
    SET
      clinical_pdf = NULL,
      clinical_pdf_filename = NULL,
      clinical_pdf_uploaded_at = NULL
    WHERE id = ${profileId} AND tutor_id = ${tutorId}
    RETURNING
      id, tutor_id, slug, profile_type, beneficiary_name,
      emergency_contact_name, emergency_contact_phone,
      secondary_contact_name, secondary_contact_phone,
      instructions, medical_notes, allergies, blood_type, health_insurance,
      pet_breed, pet_birth_date::text AS pet_birth_date,
      clinical_pdf_filename, clinical_pdf_uploaded_at,
      sensitive_data_consent_at, sensitive_data_consent_version,
      is_active, created_at
  `;
  return (rows[0] as QrProfile | undefined) ?? null;
}

export async function getClinicalPdfBySlug(slug: string): Promise<{
  filename: string;
  data: Buffer;
} | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT clinical_pdf_filename, encode(clinical_pdf, 'base64') AS clinical_pdf_b64
    FROM qr_profiles
    WHERE slug = ${slug}
      AND is_active = TRUE
      AND profile_type = 'pet'
      AND clinical_pdf IS NOT NULL
    LIMIT 1
  `;
  const row = rows[0] as
    | { clinical_pdf_filename: string; clinical_pdf_b64: string }
    | undefined;
  if (!row?.clinical_pdf_filename || !row.clinical_pdf_b64) return null;
  return {
    filename: row.clinical_pdf_filename,
    data: Buffer.from(row.clinical_pdf_b64, "base64"),
  };
}

export async function getClinicalPdfForTutor(
  profileId: string,
  tutorId: string,
): Promise<{ filename: string; data: Buffer } | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT clinical_pdf_filename, encode(clinical_pdf, 'base64') AS clinical_pdf_b64
    FROM qr_profiles
    WHERE id = ${profileId} AND tutor_id = ${tutorId} AND clinical_pdf IS NOT NULL
    LIMIT 1
  `;
  const row = rows[0] as
    | { clinical_pdf_filename: string; clinical_pdf_b64: string }
    | undefined;
  if (!row?.clinical_pdf_filename || !row.clinical_pdf_b64) return null;
  return {
    filename: row.clinical_pdf_filename,
    data: Buffer.from(row.clinical_pdf_b64, "base64"),
  };
}

export async function saveScannerPushSubscription(
  scanLogId: string,
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
): Promise<void> {
  const sql = getSql();
  await sql`
    INSERT INTO scanner_push_subscriptions (scan_log_id, endpoint, p256dh, auth)
    VALUES (
      ${scanLogId},
      ${subscription.endpoint},
      ${subscription.keys.p256dh},
      ${subscription.keys.auth}
    )
    ON CONFLICT (endpoint) DO UPDATE
      SET scan_log_id = EXCLUDED.scan_log_id,
          p256dh = EXCLUDED.p256dh,
          auth = EXCLUDED.auth
  `;
}

export async function deleteScannerPushSubscription(
  scanLogId: string,
  endpoint: string,
): Promise<void> {
  const sql = getSql();
  await sql`
    DELETE FROM scanner_push_subscriptions
    WHERE scan_log_id = ${scanLogId} AND endpoint = ${endpoint}
  `;
}

export async function listScannerPushSubscriptions(scanLogId: string) {
  const sql = getSql();
  const rows = await sql`
    SELECT endpoint, p256dh, auth
    FROM scanner_push_subscriptions
    WHERE scan_log_id = ${scanLogId}
  `;
  return rows as { endpoint: string; p256dh: string; auth: string }[];
}

// ---------------------------------------------------------------------------
// Admin / observabilidad
// ---------------------------------------------------------------------------

export type AdminOverviewStats = {
  totalUsers: number;
  totalProfiles: number;
  activeProfiles: number;
  totalScans: number;
  scansToday: number;
  scansWeek: number;
  sosCount: number;
  unreadScans: number;
  apiRequests24h: number;
  apiErrors24h: number;
  securityEvents24h: number;
  pushSubscriptions: number;
};

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      (SELECT COUNT(*)::int FROM users) AS total_users,
      (SELECT COUNT(*)::int FROM qr_profiles) AS total_profiles,
      (SELECT COUNT(*)::int FROM qr_profiles WHERE is_active = TRUE) AS active_profiles,
      (SELECT COUNT(*)::int FROM scan_logs) AS total_scans,
      (SELECT COUNT(*)::int FROM scan_logs WHERE scanned_at >= NOW() - INTERVAL '24 hours') AS scans_today,
      (SELECT COUNT(*)::int FROM scan_logs WHERE scanned_at >= NOW() - INTERVAL '7 days') AS scans_week,
      (SELECT COUNT(*)::int FROM scan_logs WHERE alert_type = 'sos') AS sos_count,
      (SELECT COUNT(*)::int FROM scan_logs WHERE read_at IS NULL) AS unread_scans,
      (SELECT COUNT(*)::int FROM api_request_logs WHERE created_at >= NOW() - INTERVAL '24 hours') AS api_requests_24h,
      (SELECT COUNT(*)::int FROM api_request_logs WHERE created_at >= NOW() - INTERVAL '24 hours' AND status_code >= 400) AS api_errors_24h,
      (SELECT COUNT(*)::int FROM security_audit_logs WHERE created_at >= NOW() - INTERVAL '24 hours') AS security_events_24h,
      (SELECT COUNT(*)::int FROM push_subscriptions) AS push_subscriptions
  `;
  const r = rows[0] as Record<string, number>;
  return {
    totalUsers: r.total_users,
    totalProfiles: r.total_profiles,
    activeProfiles: r.active_profiles,
    totalScans: r.total_scans,
    scansToday: r.scans_today,
    scansWeek: r.scans_week,
    sosCount: r.sos_count,
    unreadScans: r.unread_scans,
    apiRequests24h: r.api_requests_24h,
    apiErrors24h: r.api_errors_24h,
    securityEvents24h: r.security_events_24h,
    pushSubscriptions: r.push_subscriptions,
  };
}

export type AdminTimeSeriesPoint = { bucket: string; count: number };

export async function getAdminScanTimeSeries(
  days = 14,
): Promise<AdminTimeSeriesPoint[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      to_char(date_trunc('day', scanned_at), 'YYYY-MM-DD') AS bucket,
      COUNT(*)::int AS count
    FROM scan_logs
    WHERE scanned_at >= NOW() - ${`${days} days`}::interval
    GROUP BY 1
    ORDER BY 1 ASC
  `;
  return rows as AdminTimeSeriesPoint[];
}

export async function getAdminApiTimeSeries(
  hours = 24,
): Promise<AdminTimeSeriesPoint[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      to_char(date_trunc('hour', created_at), 'HH24:00') AS bucket,
      COUNT(*)::int AS count
    FROM api_request_logs
    WHERE created_at >= NOW() - ${`${hours} hours`}::interval
    GROUP BY date_trunc('hour', created_at), 1
    ORDER BY date_trunc('hour', created_at) ASC
  `;
  return rows as AdminTimeSeriesPoint[];
}

export type AdminUserRow = User & {
  profile_count: number;
  scan_count: number;
  is_admin: boolean;
  plan_tier?: string;
  max_profiles?: number | null;
};

export async function listAdminUsers(limit = 100, offset = 0): Promise<AdminUserRow[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      u.id, u.email, u.full_name, u.is_admin, u.created_at, u.updated_at,
      COUNT(DISTINCT qp.id)::int AS profile_count,
      COUNT(DISTINCT sl.id)::int AS scan_count
    FROM users u
    LEFT JOIN qr_profiles qp ON qp.tutor_id = u.id
    LEFT JOIN scan_logs sl ON sl.profile_id = qp.id
    GROUP BY u.id
    ORDER BY u.created_at DESC
    LIMIT ${limit} OFFSET ${offset}
  `;
  return rows as AdminUserRow[];
}

export type AdminProfileRow = QrProfile & {
  pro_active?: boolean;
  pro_until?: string | null;
  tutor_email: string;
  tutor_name: string | null;
  scan_count: number;
  activation_code: string | null;
  activation_status: string | null;
  partner_name: string | null;
  /** Etiqueta de producto físico (lote), si aplica. */
  tag: string | null;
};

export type ListAdminProfilesFilters = {
  q?: string;
  isActive?: boolean | null;
  profileType?: string | null;
  source?: "all" | "product" | "digital";
};

export async function listAdminProfiles(
  limit = 100,
  offset = 0,
  filters: ListAdminProfilesFilters = {},
): Promise<AdminProfileRow[]> {
  const sql = getSql();
  const q = filters.q?.trim().toLowerCase() ?? "";
  const activeFilter =
    filters.isActive === true
      ? sql`AND qp.is_active = TRUE`
      : filters.isActive === false
        ? sql`AND qp.is_active = FALSE`
        : sql``;
  const typeFilter =
    filters.profileType && ["person", "pet", "object"].includes(filters.profileType)
      ? sql`AND qp.profile_type = ${filters.profileType}`
      : sql``;
  const sourceFilter =
    filters.source === "product"
      ? sql`AND qa.activation_code IS NOT NULL`
      : filters.source === "digital"
        ? sql`AND qa.activation_code IS NULL`
        : sql``;
  const searchFilter = q
    ? sql`AND (
        LOWER(qp.beneficiary_name) LIKE ${`%${q}%`}
        OR LOWER(qp.slug) LIKE ${`%${q}%`}
        OR LOWER(u.email) LIKE ${`%${q}%`}
        OR LOWER(COALESCE(u.full_name, '')) LIKE ${`%${q}%`}
        OR LOWER(COALESCE(qa.product_label, '')) LIKE ${`%${q}%`}
        OR LOWER(COALESCE(qa.partner_name, '')) LIKE ${`%${q}%`}
        OR LOWER(COALESCE(qa.activation_code, '')) LIKE ${`%${q}%`}
      )`
    : sql``;

  const rows = await sql`
    SELECT
      qp.id, qp.tutor_id, qp.slug, qp.profile_type, qp.beneficiary_name,
      qp.emergency_contact_name, qp.emergency_contact_phone,
      qp.secondary_contact_name, qp.secondary_contact_phone,
      qp.instructions, qp.medical_notes, qp.allergies, qp.blood_type,
      qp.clinical_pdf_filename, qp.clinical_pdf_uploaded_at,
      qp.is_active, qp.created_at,
      u.email AS tutor_email,
      u.full_name AS tutor_name,
      COUNT(sl.id)::int AS scan_count,
      qa.activation_code,
      qa.status AS activation_status,
      qa.partner_name,
      qa.product_label AS tag
    FROM qr_profiles qp
    JOIN users u ON u.id = qp.tutor_id
    LEFT JOIN scan_logs sl ON sl.profile_id = qp.id
    LEFT JOIN LATERAL (
      SELECT
        string_agg(x.activation_code, ', ' ORDER BY x.claimed_at) AS activation_code,
        (array_agg(x.status ORDER BY x.claimed_at DESC))[1] AS status,
        string_agg(DISTINCT b.partner_name, ', ') AS partner_name,
        string_agg(DISTINCT b.product_label, ' + ') AS product_label
      FROM qr_activations x
      LEFT JOIN qr_product_batches b ON b.id = x.batch_id
      WHERE x.profile_id = qp.id
    ) qa ON TRUE
    WHERE 1=1
    ${activeFilter}
    ${typeFilter}
    ${sourceFilter}
    ${searchFilter}
    GROUP BY
      qp.id, u.email, u.full_name,
      qa.activation_code, qa.status, qa.partner_name, qa.product_label
    ORDER BY qp.created_at DESC
    LIMIT ${limit} OFFSET ${offset}
  `;
  return rows as AdminProfileRow[];
}

export type AdminScanRow = ScanLogWithProfile & { tutor_email: string };

export async function listAdminScanLogs(
  limit = 100,
  offset = 0,
): Promise<AdminScanRow[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT sl.*, qp.beneficiary_name, qp.slug, u.email AS tutor_email
    FROM scan_logs sl
    JOIN qr_profiles qp ON qp.id = sl.profile_id
    JOIN users u ON u.id = qp.tutor_id
    ORDER BY sl.scanned_at DESC
    LIMIT ${limit} OFFSET ${offset}
  `;
  return rows as AdminScanRow[];
}

export type ApiRequestLogRow = {
  id: string;
  path: string;
  method: string;
  status_code: number;
  duration_ms: number;
  ip_hash: string | null;
  user_id: string | null;
  error_message: string | null;
  created_at: string;
};

export async function listApiRequestLogs(
  limit = 100,
  offset = 0,
  errorsOnly = false,
): Promise<ApiRequestLogRow[]> {
  const sql = getSql();
  const rows = errorsOnly
    ? await sql`
        SELECT * FROM api_request_logs
        WHERE status_code >= 400
        ORDER BY created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `
    : await sql`
        SELECT * FROM api_request_logs
        ORDER BY created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `;
  return rows as ApiRequestLogRow[];
}

export type SecurityAuditRow = {
  id: string;
  event_type: string;
  ip_hash: string | null;
  user_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
};

export async function listSecurityAuditLogs(
  limit = 100,
  offset = 0,
): Promise<SecurityAuditRow[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT id, event_type, ip_hash, user_id, details, created_at
    FROM security_audit_logs
    ORDER BY created_at DESC
    LIMIT ${limit} OFFSET ${offset}
  `;
  return rows as SecurityAuditRow[];
}

export type AdminTopEndpoint = { path: string; count: number; error_count: number };

export async function getAdminTopEndpoints(limit = 10): Promise<AdminTopEndpoint[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      path,
      COUNT(*)::int AS count,
      COUNT(*) FILTER (WHERE status_code >= 400)::int AS error_count
    FROM api_request_logs
    WHERE created_at >= NOW() - INTERVAL '24 hours'
    GROUP BY path
    ORDER BY count DESC
    LIMIT ${limit}
  `;
  return rows as AdminTopEndpoint[];
}

export type AdminStatusBreakdown = { status_code: number; count: number };

export async function getAdminStatusBreakdown(): Promise<AdminStatusBreakdown[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT status_code, COUNT(*)::int AS count
    FROM api_request_logs
    WHERE created_at >= NOW() - INTERVAL '24 hours'
    GROUP BY status_code
    ORDER BY status_code ASC
  `;
  return rows as AdminStatusBreakdown[];
}

export type UserAccountSummary = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  google_id: string | null;
  has_password: boolean;
  created_at: string;
  updated_at: string;
  email_verified_at: string | null;
  deletion_requested_at: string | null;
};

export async function findUserAccountById(
  userId: string,
): Promise<UserAccountSummary | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      id,
      email,
      full_name,
      avatar_url,
      google_id,
      (password_hash IS NOT NULL) AS has_password,
      created_at,
      updated_at,
      email_verified_at,
      deletion_requested_at
    FROM users
    WHERE id = ${userId}
    LIMIT 1
  `;
  return (rows[0] as UserAccountSummary | undefined) ?? null;
}

export async function findUserPlanById(
  userId: string,
): Promise<{ plan_tier: string; max_profiles: number | null } | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT plan_tier, max_profiles
    FROM users
    WHERE id = ${userId}
    LIMIT 1
  `;
  return (
    (rows[0] as { plan_tier: string; max_profiles: number | null } | undefined) ??
    null
  );
}

export async function countQrProfilesByTutor(userId: string): Promise<number> {
  const sql = getSql();
  const rows = await sql`
    SELECT COUNT(*)::int AS count FROM qr_profiles WHERE tutor_id = ${userId}
  `;
  return (rows[0] as { count: number }).count ?? 0;
}

export async function countActiveQrProfilesByTutor(userId: string): Promise<number> {
  const sql = getSql();
  const rows = await sql`
    SELECT COUNT(*)::int AS count
    FROM qr_profiles
    WHERE tutor_id = ${userId} AND is_active = TRUE
  `;
  return (rows[0] as { count: number }).count ?? 0;
}

export async function findAdminUserById(
  userId: string,
): Promise<(AdminUserRow & { google_id: string | null }) | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      u.id, u.email, u.full_name, u.is_admin, u.google_id, u.plan_tier, u.max_profiles,
      u.created_at, u.updated_at,
      COUNT(DISTINCT qp.id)::int AS profile_count,
      COUNT(DISTINCT sl.id)::int AS scan_count
    FROM users u
    LEFT JOIN qr_profiles qp ON qp.tutor_id = u.id
    LEFT JOIN scan_logs sl ON sl.profile_id = qp.id
    WHERE u.id = ${userId}
    GROUP BY u.id
    LIMIT 1
  `;
  return (rows[0] as (AdminUserRow & { google_id: string | null }) | undefined) ?? null;
}

export async function adminUpdateUser(
  userId: string,
  data: {
    full_name?: string;
    is_admin?: boolean;
    plan_tier?: string;
    max_profiles?: number | null;
  },
): Promise<User | null> {
  const sql = getSql();
  const existing = await findAdminUserById(userId);
  if (!existing) return null;

  const rows = await sql`
    UPDATE users
    SET
      full_name = ${data.full_name !== undefined ? data.full_name : existing.full_name},
      is_admin = ${data.is_admin !== undefined ? data.is_admin : existing.is_admin},
      plan_tier = ${data.plan_tier !== undefined ? data.plan_tier : existing.plan_tier ?? "free"},
      max_profiles = ${data.max_profiles !== undefined ? data.max_profiles : existing.max_profiles ?? null}
    WHERE id = ${userId}
    RETURNING id, email, full_name, is_admin, updated_at, created_at
  `;
  return (rows[0] as User | undefined) ?? null;
}

export async function listQrProfilesByTutorAdmin(
  tutorId: string,
): Promise<QrProfile[]> {
  return listQrProfilesByTutor(tutorId);
}

export async function findAdminProfileById(
  profileId: string,
): Promise<AdminProfileRow | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    SELECT
      qp.id, qp.tutor_id, qp.slug, qp.profile_type, qp.beneficiary_name,
      qp.emergency_contact_name, qp.emergency_contact_phone,
      qp.secondary_contact_name, qp.secondary_contact_phone,
      qp.instructions, qp.medical_notes, qp.allergies, qp.blood_type,
      qp.clinical_pdf_filename, qp.clinical_pdf_uploaded_at,
      qp.is_active, qp.created_at,
      profile_pro_active(qp.id) AS pro_active, profile_pro_until(qp.id) AS pro_until,
      u.email AS tutor_email,
      u.full_name AS tutor_name,
      COUNT(sl.id)::int AS scan_count,
      qa.activation_code,
      qa.status AS activation_status,
      qa.partner_name,
      qa.product_label AS tag
    FROM qr_profiles qp
    JOIN users u ON u.id = qp.tutor_id
    LEFT JOIN scan_logs sl ON sl.profile_id = qp.id
    LEFT JOIN LATERAL (
      SELECT
        string_agg(x.activation_code, ', ' ORDER BY x.claimed_at) AS activation_code,
        (array_agg(x.status ORDER BY x.claimed_at DESC))[1] AS status,
        string_agg(DISTINCT b.partner_name, ', ') AS partner_name,
        string_agg(DISTINCT b.product_label, ' + ') AS product_label
      FROM qr_activations x
      LEFT JOIN qr_product_batches b ON b.id = x.batch_id
      WHERE x.profile_id = qp.id
    ) qa ON TRUE
    WHERE qp.id = ${profileId}
    GROUP BY
      qp.id, u.email, u.full_name,
      qa.activation_code, qa.status, qa.partner_name, qa.product_label
    LIMIT 1
  `;
  return (rows[0] as AdminProfileRow | undefined) ?? null;
}

/** Suma un año de Pro desde hoy, o desde el vencimiento si todavía está vigente. */
export async function adminRenewProfilePro(profileId: string): Promise<string | null> {
  await ensureDeferredMigrations();
  const sql = getSql();
  const rows = await sql`
    UPDATE qr_profiles
    SET pro_extended_until =
      GREATEST(COALESCE(profile_pro_until(id), NOW()), NOW()) + INTERVAL '12 months'
    WHERE id = ${profileId}
    RETURNING pro_extended_until AS until
  `;
  return (rows[0] as { until: string } | undefined)?.until ?? null;
}

export async function adminUpdateQrProfile(
  profileId: string,
  data: Partial<
    Pick<
      QrProfile,
      | "beneficiary_name"
      | "profile_type"
      | "emergency_contact_name"
      | "emergency_contact_phone"
      | "secondary_contact_name"
      | "secondary_contact_phone"
      | "instructions"
      | "medical_notes"
      | "allergies"
      | "blood_type"
      | "is_active"
    >
  >,
): Promise<QrProfile | null> {
  const existing = await findQrProfileById(profileId);
  if (!existing) return null;
  return updateQrProfile(profileId, existing.tutor_id, data);
}

export async function adminDeleteQrProfile(profileId: string): Promise<boolean> {
  const sql = getSql();
  const rows = await sql`
    DELETE FROM qr_profiles WHERE id = ${profileId} RETURNING id
  `;
  return rows.length > 0;
}

export type AdminScanDetail = AdminScanRow & {
  profile_id: string;
  user_agent: string | null;
  scanner_note: string | null;
  messages: ScanMessage[];
  emergency_contact_name: string;
  emergency_contact_phone: string;
  tutor_id: string;
  push_subscription_count: number;
};

export async function findAdminScanLogById(
  scanLogId: string,
): Promise<AdminScanDetail | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      sl.*,
      qp.beneficiary_name,
      qp.slug,
      qp.tutor_id,
      qp.emergency_contact_name,
      qp.emergency_contact_phone,
      u.email AS tutor_email,
      (SELECT COUNT(*)::int FROM push_subscriptions ps WHERE ps.user_id = qp.tutor_id) AS push_subscription_count
    FROM scan_logs sl
    JOIN qr_profiles qp ON qp.id = sl.profile_id
    JOIN users u ON u.id = qp.tutor_id
    WHERE sl.id = ${scanLogId}
    LIMIT 1
  `;
  const row = rows[0] as
    | (AdminScanRow & {
        tutor_id: string;
        emergency_contact_name: string;
        emergency_contact_phone: string;
        push_subscription_count: number;
      })
    | undefined;
  if (!row) return null;

  const messages = await listScanMessages(scanLogId);
  return { ...row, messages };
}

export async function adminSetScanLogRead(
  scanLogId: string,
  read: boolean,
): Promise<boolean> {
  const sql = getSql();
  const rows = read
    ? await sql`
        UPDATE scan_logs SET read_at = NOW() WHERE id = ${scanLogId} RETURNING id
      `
    : await sql`
        UPDATE scan_logs SET read_at = NULL WHERE id = ${scanLogId} RETURNING id
      `;
  return rows.length > 0;
}

export async function countPushSubscriptionsForUser(
  userId: string,
): Promise<number> {
  const sql = getSql();
  const rows = await sql`
    SELECT COUNT(*)::int AS count FROM push_subscriptions WHERE user_id = ${userId}
  `;
  return (rows[0] as { count: number }).count;
}

