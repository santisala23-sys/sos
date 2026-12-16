export type AlertType = "scan" | "sos";

export type ProfileType = "person" | "pet" | "object";

export type HolderRelation = "self" | "other";

export interface User {
  id: string;
  email: string;
  full_name: string | null;
  is_admin?: boolean;
  updated_at: string;
  created_at: string;
}

/** Perfil público sin IDs internos, teléfonos ni ubicación guardada del dueño */
export interface PublicEmergencyProfile {
  slug: string;
  profile_type: ProfileType;
  beneficiary_name: string;
  emergency_contact_name: string;
  secondary_contact_name: string | null;
  instructions: string;
  medical_notes: string | null;
  allergies: string | null;
  blood_type: string | null;
  /** Obra social / prepaga y N° de socio (solo perfiles persona). */
  health_insurance: string | null;
  /** Mascota: raza y fecha de nacimiento (edad calculada al escanear). */
  pet_breed?: string | null;
  pet_birth_date?: string | null;
  is_active: boolean;
  created_at: string;
  avatar_b64?: string | null;
  avatar_mime?: string | null;
}

/** @deprecated Usar PublicEmergencyProfile para vistas públicas. */
export type PublicQrProfile = Omit<
  QrProfile,
  | "id"
  | "tutor_id"
  | "saved_latitude"
  | "saved_longitude"
  | "saved_location_at"
  | "pet_breed"
  | "pet_birth_date"
  | "holder_relation"
>;

export interface QrProfile {
  /** Falso cuando venció el Plan Pro del perfil. */
  pro_active?: boolean;
  pro_until?: string | null;
  id: string;
  tutor_id: string;
  slug: string;
  profile_type: ProfileType;
  beneficiary_name: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  secondary_contact_name: string | null;
  secondary_contact_phone: string | null;
  instructions: string;
  medical_notes: string | null;
  allergies: string | null;
  blood_type: string | null;
  /** Obra social / prepaga y N° de socio (solo perfiles persona). */
  health_insurance: string | null;
  clinical_pdf_filename: string | null;
  clinical_pdf_uploaded_at: string | null;
  /** Última ubicación guardada (perfiles objeto: auto, valija, etc.). */
  saved_latitude?: number | null;
  saved_longitude?: number | null;
  saved_location_at?: string | null;
  /** Solo personas: si el perfil es del dueño de la cuenta o de otra persona. */
  holder_relation?: HolderRelation | null;
  /** Ficha clínica opcional (solo mascotas). */
  pet_breed?: string | null;
  pet_birth_date?: string | null;
  /** Mascotas: veterinaria habitual cargada en activación. */
  veterinary_id?: string | null;
  sensitive_data_consent_at?: string | null;
  sensitive_data_consent_version?: string | null;
  is_active: boolean;
  created_at: string;
  /** Foto de perfil (avatar) en base64, presente solo en queries que la incluyen. */
  avatar_b64?: string | null;
  avatar_mime?: string | null;
}

export type ProfileSharePermissions = {
  can_receive_alerts: boolean;
  can_view_profile: boolean;
  can_edit_profile: boolean;
  can_view_health_book: boolean;
  can_save_location: boolean;
};

export interface ProfileShare extends ProfileSharePermissions {
  id: string;
  profile_id: string;
  owner_user_id: string;
  shared_with_user_id: string;
  /** Nombre que el dueño asigna al co-tutor (apodo, relación, etc.). */
  display_name?: string | null;
  expires_at: string | null;
  revoked_at: string | null;
  created_at: string;
  updated_at: string;
}

export type ProfileShareWithUser = ProfileShare & {
  /** En pausa porque venció el Pro y no entra entre los dos primeros. */
  paused?: boolean;
  shared_with_email: string;
  /** Nombre de la cuenta SOSme del co-tutor. */
  shared_with_name: string | null;
};

/** Invitación pendiente resumida para la tarjeta del perfil. */
export type ProfilePendingInviteSummary = {
  id: string;
  invitee_name: string | null;
  invitee_email: string | null;
  invitee_phone: string | null;
  invite_expires_at: string;
  expired: boolean;
};

export type SharedProfileEntry = QrProfile & {
  share: ProfileShare;
  owner_email: string;
  owner_name: string | null;
};

export interface ObjectSavedLocation {
  id: string;
  profile_id: string;
  latitude: number;
  longitude: number;
  created_at: string;
}

export interface ScanLog {
  id: string;
  profile_id: string;
  scanned_at: string;
  latitude: number | null;
  longitude: number | null;
  location_is_approximate?: boolean;
  location_accuracy_m?: number | null;
  user_agent: string | null;
  alert_type: AlertType;
  scanner_note: string | null;
  read_at: string | null;
  note_added_at: string | null;
}

export type ScanLogWithProfile = ScanLog & {
  beneficiary_name: string;
  slug: string;
  /** Solo en la lista de actividad. */
  public_messages?: number;
};

export type QrProfileInsert = Pick<
  QrProfile,
  | "beneficiary_name"
  | "emergency_contact_name"
  | "emergency_contact_phone"
    | "instructions"
    | "medical_notes"
    | "allergies"
    | "blood_type"
    | "slug"
    | "profile_type"
    | "tutor_id"
>;

export type QrProfileUpdate = Partial<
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
>;

export type MessageSender = "public" | "tutor";
export type ScanMessageMediaType = "image" | "audio";

export interface ScanMessage {
  id: string;
  scan_log_id: string;
  sender: MessageSender;
  body: string;
  created_at: string;
  /** Solo en la vista de la familia: «Vos» o el nombre del co-tutor. */
  author_name?: string;
  media_type?: ScanMessageMediaType | null;
  media_mime?: string | null;
  media_filename?: string | null;
  /** Present when listing messages that include media (base64). */
  media_b64?: string | null;
}

export interface PushSubscriptionRow {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  created_at: string;
}

export type VisitTag = "vaccine" | "deworming" | "treatment" | "checkup";

export type PreventiveKind = "vaccine" | "deworming" | "checkup";

export interface PetPreventiveDose {
  id: string;
  applied_at: string;
  source: "tutor" | "vet";
}

export interface PetPreventiveItem {
  id: string;
  pet_id: string;
  kind: PreventiveKind;
  name: string;
  last_applied_at: string | null;
  next_due_at: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
  /** Historial de aplicaciones, de la más nueva a la más vieja. */
  doses?: PetPreventiveDose[];
}

export interface PetVisitAttachmentMeta {
  id: string;
  filename: string;
  mime: string;
}

/** Visita clínica de mascota (historial + indicaciones opcionales). */
export interface PetVetVisit {
  id: string;
  pet_id: string;
  visit_date: string;
  summary: string;
  indications: string;
  tags: VisitTag[];
  verified_by_vet: boolean;
  vet_name: string | null;
  vet_license: string | null;
  created_at: string;
  attachments?: PetVisitAttachmentMeta[];
}

export type PetWeightSource = "tutor" | "vet";

export interface PetWeightEntry {
  id: string;
  pet_id: string;
  weight_kg: number;
  recorded_at: string;
  source: PetWeightSource;
  visit_id: string | null;
  notes: string;
  vet_name: string | null;
}

export interface VetAccessToken {
  id: string;
  pet_id: string;
  token: string;
  expires_at: string;
  created_at: string;
}
