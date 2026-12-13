import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { withApi } from "@/lib/api/with-api";
import {
  ActivationError,
  activationErrorStatus,
  findActivationByCode,
  linkActivationToExistingProfile,
  toActivationPublicView,
} from "@/lib/db/queries-activation";
import { normalizeBloodType } from "@/lib/blood-types";
import {
  parsePetBirthDate,
  parsePetBreed,
} from "@/lib/pet-weight-validate";
import {
  sensitiveConsentFields,
  validateSensitiveDataConsent,
} from "@/lib/legal/validate-sensitive";
import { resolveProfileType } from "@/lib/profile-types";
import { inviteTutor } from "@/lib/invites/invite-secondary-tutor";
import { parseTutorInvite } from "@/lib/invites/tutor-invite";
import { resolvePetVeterinaryId } from "@/lib/admin/parse-veterinary-body";

export const GET = withApi(
  { rateLimit: "api" },
  async (_request, context) => {
    const params = await context.params;
    const code = params?.code ?? "";
    const activation = await findActivationByCode(code);

    if (!activation) {
      return NextResponse.json({ error: "Código no encontrado" }, { status: 404 });
    }

    const session = await getSession();
    return NextResponse.json({
      activation: toActivationPublicView(activation, session?.userId),
    });
  },
);

export const POST = withApi(
  { rateLimit: "auth" },
  async (request, context, meta) => {
    if (!meta.userId) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const params = await context.params;
    const code = params?.code ?? "";

    let body: {
      link_profile_id?: string;
      beneficiary_name?: string;
      emergency_contact_name?: string;
      emergency_contact_phone?: string;
      secondary_contact_name?: string | null;
      secondary_contact_phone?: string | null;
      instructions?: string;
      medical_notes?: string;
      allergies?: string;
      blood_type?: string | null;
      profile_type?: string;
      sensitiveDataConsent?: boolean;
      avatar?: { mime?: string; data?: string } | null;
      pet_breed?: string | null;
      pet_birth_date?: string | null;
      veterinary_id?: string | null;
      health_insurance?: string | null;
      tutor_invite?: unknown;
      holder_relation?: unknown;
      invite_primary_contact?: unknown;
    };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
    }

    const {
      link_profile_id,
      beneficiary_name,
      emergency_contact_name,
      emergency_contact_phone,
      secondary_contact_name,
      secondary_contact_phone,
      instructions,
      medical_notes,
      allergies,
      blood_type,
      sensitiveDataConsent,
      avatar,
      pet_breed,
      pet_birth_date,
      health_insurance,
    } = body;

    if (link_profile_id?.trim()) {
      try {
        const result = await linkActivationToExistingProfile(
          code,
          meta.userId,
          link_profile_id.trim(),
        );
        return NextResponse.json({
          profile: result.profile,
          activation: toActivationPublicView(result.activation, meta.userId),
        });
      } catch (error) {
        if (error instanceof ActivationError) {
          return NextResponse.json(
            { error: error.message, code: error.code },
            { status: activationErrorStatus(error.code) },
          );
        }
        console.error("[activar POST] link", error);
        return NextResponse.json({ error: "Error interno" }, { status: 500 });
      }
    }

    if (
      !beneficiary_name?.trim() ||
      !emergency_contact_name?.trim() ||
      !emergency_contact_phone?.trim()
    ) {
      return NextResponse.json(
        { error: "Completá nombre y contacto de emergencia" },
        { status: 400 },
      );
    }

    const activation = await findActivationByCode(code);
    if (!activation) {
      return NextResponse.json({ error: "Código no encontrado" }, { status: 404 });
    }

    const resolvedProfileType = resolveProfileType(
      activation.profile_type ?? body.profile_type,
    );
    const isPet = resolvedProfileType === "pet";

    if (!isPet && !instructions?.trim()) {
      return NextResponse.json(
        { error: "Completá las instrucciones" },
        { status: 400 },
      );
    }

    const resolvedBloodType =
      resolvedProfileType === "person" ? normalizeBloodType(blood_type) : null;
    const resolvedHealthInsurance =
      resolvedProfileType === "person"
        ? health_insurance?.trim().slice(0, 200) || null
        : null;

    const tutorInvite = parseTutorInvite(
      resolvedProfileType === "object" ? null : body.tutor_invite,
    );
    if (tutorInvite.error) {
      return NextResponse.json({ error: tutorInvite.error }, { status: 400 });
    }
    const tutor = tutorInvite.value;

    const holderRelation =
      resolvedProfileType === "person" &&
      (body.holder_relation === "self" || body.holder_relation === "other")
        ? body.holder_relation
        : null;
    // En un perfil propio el contacto 1 es otra persona, y también puede ser tutor.
    const primaryInvite = parseTutorInvite(
      holderRelation === "self" && body.invite_primary_contact === true
        ? { name: emergency_contact_name, phone: emergency_contact_phone }
        : null,
    );
    if (primaryInvite.error) {
      return NextResponse.json(
        { error: "Revisá el nombre y el WhatsApp del contacto 1 para invitarlo" },
        { status: 400 },
      );
    }
    // El tutor 2 aparece como contacto público solo si ya tenemos su teléfono.
    const secondaryName = tutor
      ? tutor.phone
        ? tutor.name
        : null
      : secondary_contact_name?.trim() || null;
    const secondaryPhone = tutor ? tutor.phone : secondary_contact_phone?.trim() || null;

    const consentError = validateSensitiveDataConsent({
      profileType: resolvedProfileType,
      allergies: isPet ? "" : allergies,
      medicalNotes: isPet ? "" : medical_notes,
      bloodType: resolvedBloodType,
      healthInsurance: resolvedHealthInsurance,
      sensitiveDataConsent,
    });
    if (consentError) {
      return NextResponse.json({ error: consentError }, { status: 400 });
    }

    let resolvedPetBreed: string | null = null;
    let resolvedPetBirthDate: string | null = null;
    if (isPet) {
      if (pet_breed !== undefined && pet_breed !== null && pet_breed !== "") {
        const breed = parsePetBreed(pet_breed);
        if (typeof breed !== "string") {
          return NextResponse.json({ error: "Raza inválida" }, { status: 400 });
        }
        resolvedPetBreed = breed;
      }
      if (
        pet_birth_date !== undefined &&
        pet_birth_date !== null &&
        pet_birth_date !== ""
      ) {
        const birth = parsePetBirthDate(pet_birth_date);
        if (typeof birth !== "string") {
          return NextResponse.json(
            { error: "Fecha de nacimiento inválida" },
            { status: 400 },
          );
        }
        resolvedPetBirthDate = birth;
      }
    }

    let resolvedVeterinaryId: string | null = null;
    if (isPet && body.veterinary_id !== undefined) {
      const vet = await resolvePetVeterinaryId(body.veterinary_id);
      if (!vet.ok) {
        return NextResponse.json({ error: vet.error }, { status: 400 });
      }
      resolvedVeterinaryId = vet.veterinaryId;
    }

    const { claimActivationForUser } = await import("@/lib/db/queries-activation");

    try {
      const result = await claimActivationForUser(code, meta.userId, {
        beneficiary_name: beneficiary_name.trim(),
        emergency_contact_name: emergency_contact_name.trim(),
        emergency_contact_phone: emergency_contact_phone.trim(),
        secondary_contact_name: secondaryName,
        secondary_contact_phone: secondaryPhone,
        instructions: instructions?.trim() || "",
        medical_notes: isPet ? "" : medical_notes ?? "",
        allergies: isPet ? "" : allergies ?? "",
        blood_type: resolvedBloodType,
        health_insurance: resolvedHealthInsurance,
        profile_type: resolvedProfileType,
        ...sensitiveConsentFields(Boolean(sensitiveDataConsent)),
        pet_breed: resolvedPetBreed,
        pet_birth_date: resolvedPetBirthDate,
        holder_relation: holderRelation,
        veterinary_id: isPet ? resolvedVeterinaryId : null,
      });

      if (avatar?.data && avatar?.mime && result.profile?.id) {
        const { setProfileAvatar } = await import("@/lib/db/queries");
        try {
          await setProfileAvatar(
            result.profile.id,
            meta.userId,
            avatar.data,
            avatar.mime,
          );
        } catch (avatarError) {
          console.error("[activar POST] avatar", avatarError);
        }
      }

      let invite = null;
      let contactInvite = null;
      let inviteError: string | null = null;
      try {
        if (primaryInvite.value) {
          contactInvite = await inviteTutor(result.profile, meta.userId, primaryInvite.value, {
            isSecondaryContact: false,
          });
        }
        if (tutor) {
          invite = await inviteTutor(result.profile, meta.userId, tutor, {
            isSecondaryContact: true,
          });
        }
      } catch (error) {
        // El perfil ya quedó creado: la invitación se puede rehacer desde el panel.
        console.error("[activar POST] invitación", error);
        inviteError =
          "El perfil se creó, pero no pudimos generar una invitación. Podés hacerlo desde el panel, en Compartir.";
      }

      return NextResponse.json({
        profile: result.profile,
        activation: toActivationPublicView(result.activation, meta.userId),
        invite,
        contactInvite,
        inviteError,
      });
    } catch (error) {
      if (error instanceof ActivationError) {
        return NextResponse.json(
          { error: error.message, code: error.code },
          { status: activationErrorStatus(error.code) },
        );
      }
      console.error("[activar POST]", error);
      return NextResponse.json({ error: "Error interno" }, { status: 500 });
    }
  },
);
