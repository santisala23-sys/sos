/** Reglas del otro tutor compartidas entre el formulario y la API. */
import type { ProfileSharePermissionsInput } from "@/lib/profile-access";
import type { ProfileType } from "@/types/database";

export type TutorInviteInput = {
  name: string;
  phone: string | null;
  email: string | null;
};

/** Lo que ve el dueño después de crear o reenviar una invitación. */
export type TutorInviteDelivery = {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  inviteUrl: string;
  whatsappUrl: string | null;
  emailStatus: "sent" | "failed" | "not_requested";
};

export function tutorPermissions(profileType: ProfileType): ProfileSharePermissionsInput {
  return {
    can_receive_alerts: true,
    can_view_profile: true,
    can_edit_profile: false,
    can_view_health_book: profileType === "pet",
    can_save_location: false,
  };
}

export function isValidEmail(value: string): boolean {
  return value.length <= 200 && /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(value);
}

export function isValidPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15;
}

export function parseTutorInvite(
  raw: unknown,
): { value: TutorInviteInput | null; error: string | null } {
  if (raw === null || raw === undefined) return { value: null, error: null };
  const input = raw as { name?: unknown; phone?: unknown; email?: unknown };
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const name = text(input.name);
  const phone = text(input.phone);
  const email = text(input.email).toLowerCase();

  if (!name && !phone && !email) return { value: null, error: null };
  if (!name) return { value: null, error: "Escribí el nombre del otro tutor" };
  if (name.length > 80) return { value: null, error: "El nombre del otro tutor es muy largo" };
  if (!phone && !email) {
    return { value: null, error: "Sumá el WhatsApp o el mail del otro tutor para invitarlo" };
  }
  if (phone && !isValidPhone(phone)) {
    return { value: null, error: "Revisá el WhatsApp del otro tutor" };
  }
  if (email && !isValidEmail(email)) {
    return { value: null, error: "Revisá el mail del otro tutor" };
  }
  return { value: { name, phone: phone || null, email: email || null }, error: null };
}
