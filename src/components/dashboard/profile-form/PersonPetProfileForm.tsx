"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  Droplet,
  HeartPulse,
  PawPrint,
  Phone,
  User,
  UserPlus,
} from "lucide-react";
import type { HolderRelation, QrProfile } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { AllergyInput } from "@/components/dashboard/profile-form/AllergyInput";
import { BloodTypeSelector } from "@/components/dashboard/profile-form/BloodTypeSelector";
import { Field, fieldClass, FormSection } from "@/components/dashboard/profile-form/FormSection";
import { HolderSelector } from "@/components/dashboard/profile-form/HolderSelector";
import { PhotoPicker } from "@/components/dashboard/profile-form/PhotoPicker";
import { formatAllergies, parseAllergies } from "@/lib/allergies";
import { parseTutorInvite, type TutorInviteDelivery } from "@/lib/invites/tutor-invite";
import { profileHasSensitiveData } from "@/lib/legal/sensitive-data";
import { getProfileTypeConfig } from "@/lib/profile-types";
import { cn } from "@/lib/utils/cn";

export type ProfileFormResult = {
  invites: TutorInviteDelivery[];
  inviteError: string | null;
};

type PersonPetProfileFormProps = {
  profileType: "person" | "pet";
  profile?: QrProfile;
  createEndpoint: string;
  onSuccess: (profile?: QrProfile, result?: ProfileFormResult) => void;
  onCancel?: () => void;
};

type StepId = "who" | "health" | "contacts" | "help";

const STEPS: Record<"person" | "pet", { id: StepId; label: string }[]> = {
  person: [
    { id: "who", label: "La persona" },
    { id: "health", label: "Salud" },
    { id: "contacts", label: "Contactos" },
    { id: "help", label: "Cómo ayudar" },
  ],
  pet: [
    { id: "who", label: "Tu mascota" },
    { id: "contacts", label: "Contactos" },
    { id: "help", label: "Si la encuentran" },
  ],
};

function dataUrlToAvatarPayload(dataUrl: string) {
  const semi = dataUrl.indexOf(";");
  const comma = dataUrl.indexOf(",");
  const mime = dataUrl.startsWith("data:") && semi > 5 ? dataUrl.slice(5, semi) : "image/jpeg";
  return { mime, data: comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl };
}

/**
 * Formulario de persona y mascota. Al crear va por pasos; al editar muestra
 * las mismas secciones en una sola pantalla.
 */
export function PersonPetProfileForm({
  profileType,
  profile,
  createEndpoint,
  onSuccess,
  onCancel,
}: PersonPetProfileFormProps) {
  const isEditing = Boolean(profile);
  const isPet = profileType === "pet";
  const config = getProfileTypeConfig(profileType);
  const steps = STEPS[profileType];

  const [stepIndex, setStepIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    profile?.avatar_b64
      ? `data:${profile.avatar_mime ?? "image/jpeg"};base64,${profile.avatar_b64}`
      : null,
  );
  // undefined = sin cambios; null = quitar; string = nuevo data URL
  const [avatarChange, setAvatarChange] = useState<string | null | undefined>(undefined);

  const [relation, setRelation] = useState<HolderRelation | null>(
    profile?.holder_relation ?? null,
  );
  const [invitePrimary, setInvitePrimary] = useState(false);
  const accountName = useRef("");
  const [name, setName] = useState(profile?.beneficiary_name ?? "");
  const [petBreed, setPetBreed] = useState(profile?.pet_breed ?? "");
  const [petBirthDate, setPetBirthDate] = useState(profile?.pet_birth_date ?? "");
  const [veterinaryId, setVeterinaryId] = useState(profile?.veterinary_id ?? "");
  const [veterinaries, setVeterinaries] = useState<
    { id: string; name: string; address: string; phone: string }[]
  >([]);
  const [bloodType, setBloodType] = useState(profile?.blood_type ?? "");
  const [allergyItems, setAllergyItems] = useState(() => parseAllergies(profile?.allergies));
  const [medicalNotes, setMedicalNotes] = useState(profile?.medical_notes ?? "");
  const [healthInsurance, setHealthInsurance] = useState(profile?.health_insurance ?? "");
  const [contactName, setContactName] = useState(profile?.emergency_contact_name ?? "");
  const [contactPhone, setContactPhone] = useState(profile?.emergency_contact_phone ?? "");
  const [secondName, setSecondName] = useState(profile?.secondary_contact_name ?? "");
  const [secondPhone, setSecondPhone] = useState(profile?.secondary_contact_phone ?? "");
  const [secondEmail, setSecondEmail] = useState("");
  const [instructions, setInstructions] = useState(profile?.instructions ?? "");
  const [isActive, setIsActive] = useState(profile?.is_active ?? true);
  const [consent, setConsent] = useState(Boolean(profile?.sensitive_data_consent_at));

  // Si no se tocaron las alergias, se conserva el texto original tal cual.
  const originalAllergies = profile?.allergies ?? "";
  const allergies =
    formatAllergies(allergyItems) === formatAllergies(parseAllergies(originalAllergies))
      ? originalAllergies
      : formatAllergies(allergyItems);

  const needsConsent =
    profileHasSensitiveData({
      profileType,
      allergies,
      medicalNotes,
      bloodType,
      healthInsurance,
    }) && !profile?.sensitive_data_consent_at;

  const wizard = !isEditing;
  const isSelf = !isPet && relation === "self";
  const isOther = !isPet && relation === "other";

  // Nombre de la cuenta, para precargarlo como contacto 1 cuando el perfil es de otra persona.
  useEffect(() => {
    if (isEditing || isPet) return;
    void fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        accountName.current = String(data?.user?.fullName ?? "").trim().split(/\s+/)[0] ?? "";
      })
      .catch(() => {});
  }, [isEditing, isPet]);

  useEffect(() => {
    if (!isPet) return;
    void fetch("/api/veterinaries")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setVeterinaries(data?.veterinaries ?? []))
      .catch(() => {});
  }, [isPet]);

  function chooseRelation(next: HolderRelation) {
    setRelation(next);
    setError(null);
    const mine = accountName.current;
    if (!mine) return;
    if (next === "other") setContactName((current) => current || mine);
    else setContactName((current) => (current === mine ? "" : current));
  }
  const step = steps[stepIndex]!;
  const isLastStep = stepIndex === steps.length - 1;
  const show = (id: StepId) => !wizard || step.id === id;

  const topRef = useRef<HTMLDivElement | null>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    topRef.current?.focus({ preventScroll: true });
  }, [stepIndex]);

  function validate(id: StepId): string | null {
    if (id === "who") {
      if (!isPet && !isEditing && !relation) return "Elegí para quién es este QR";
      if (!name.trim()) {
        if (isPet) return "Escribí el nombre de tu mascota";
        return isSelf ? "Escribí tu nombre" : "Escribí su nombre";
      }
    }
    if (id === "contacts") {
      if (!contactName.trim()) return "Escribí el nombre del contacto de emergencia 1";
      if (!contactPhone.trim()) return "Escribí el teléfono del contacto de emergencia 1";
      if (
        isSelf &&
        invitePrimary &&
        parseTutorInvite({ name: contactName, phone: contactPhone }).error
      ) {
        return "Revisá el WhatsApp del contacto 1 para invitarlo";
      }
      if (!isEditing) {
        return parseTutorInvite({ name: secondName, phone: secondPhone, email: secondEmail })
          .error;
      }
    }
    if (id === "help") {
      if (config.instructionsRequired && !instructions.trim()) {
        return "Escribí cómo ayudar";
      }
      if (needsConsent && !consent) {
        return "Para guardar datos médicos necesitás confirmar el consentimiento";
      }
    }
    return null;
  }

  function goTo(index: number) {
    setError(null);
    setStepIndex(index);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;

    if (wizard && !isLastStep) {
      const problem = validate(step.id);
      if (problem) setError(problem);
      else goTo(stepIndex + 1);
      return;
    }

    for (const [index, item] of steps.entries()) {
      const problem = validate(item.id);
      if (problem) {
        if (wizard) setStepIndex(index);
        setError(problem);
        return;
      }
    }

    setLoading(true);
    setError(null);

    const tutorInvite = parseTutorInvite({
      name: secondName,
      phone: secondPhone,
      email: secondEmail,
    }).value;

    const payload = {
      ...(isEditing ? { is_active: isActive } : { profile_type: profileType, beneficiary_name: name }),
      emergency_contact_name: contactName,
      emergency_contact_phone: contactPhone,
      ...(isEditing
        ? {
            secondary_contact_name: secondName.trim() || null,
            secondary_contact_phone: secondPhone.trim() || null,
          }
        : {
            tutor_invite: tutorInvite,
            ...(isPet
              ? {}
              : { holder_relation: relation, invite_primary_contact: isSelf && invitePrimary }),
          }),
      instructions: instructions.trim(),
      ...(isPet
        ? {
            pet_breed: petBreed.trim() || null,
            pet_birth_date: petBirthDate || null,
            veterinary_id: veterinaryId || null,
          }
        : {
            allergies: allergies.trim() || null,
            blood_type: bloodType || null,
            medical_notes: medicalNotes || null,
            health_insurance: healthInsurance.trim() || null,
          }),
      ...(needsConsent ? { sensitiveDataConsent: consent } : {}),
      ...(avatarChange !== undefined
        ? { avatar: avatarChange === null ? null : dataUrlToAvatarPayload(avatarChange) }
        : {}),
    };

    try {
      const res = await fetch(isEditing ? `/api/qr-profiles/${profile!.id}` : createEndpoint, {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Error al guardar");
        return;
      }
      onSuccess(data.profile as QrProfile | undefined, {
        invites: [data.contactInvite, data.invite].filter(Boolean) as TutorInviteDelivery[],
        inviteError: data.inviteError ?? null,
      });
    } catch {
      setError("Error de conexión. Probá de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  const invited = [
    isSelf && invitePrimary ? contactName.trim() : "",
    secondName.trim(),
  ].filter(Boolean);
  const tutorSummary = ["Vos", ...invited.map((who) => `${who} (invitación pendiente)`)].join(", ");

  return (
    <form
      onSubmit={handleSubmit}
      onInput={() => setError(null)}
      noValidate
      className="flex w-full min-w-0 max-w-full flex-col gap-4"
    >
      {wizard && (
        <div ref={topRef} tabIndex={-1} className="scroll-mt-28 outline-none">
          <p className="text-xs font-bold uppercase tracking-wide text-violet-700" aria-live="polite">
            Paso {stepIndex + 1} de {steps.length} · {step.label}
          </p>
          <ol className="mt-2 flex gap-1.5" aria-hidden>
            {steps.map((item, index) => (
              <li
                key={item.id}
                className={cn(
                  "h-2 flex-1 rounded-full transition-colors",
                  index <= stepIndex ? "bg-violet-600" : "bg-neutral-200",
                )}
              />
            ))}
          </ol>
        </div>
      )}

      {show("who") && (
        <>
          {!isPet && wizard && <HolderSelector value={relation} onChange={chooseRelation} />}

          {(isPet || isEditing || relation) && (
          <FormSection
            icon={isPet ? PawPrint : User}
            title={isPet ? "Tu mascota" : isSelf ? "Tus datos" : "¿Quién es?"}
            description={
              isPet
                ? "Esto lo ve quien la encuentra: la foto y el nombre sirven para reconocerla."
                : isSelf
                  ? "Esto lo ve quien te ayuda: la foto y el nombre sirven para reconocerte."
                  : "Esto lo ve quien ayuda: la foto y el nombre sirven para reconocer a la persona."
            }
          >
            <PhotoPicker
              preview={avatarPreview}
              fallbackIcon={isPet ? PawPrint : User}
              onError={setError}
              onChange={(dataUrl) => {
                setAvatarPreview(dataUrl);
                setAvatarChange(dataUrl);
              }}
            />
            <Field
              label={`${
                isEditing
                  ? config.beneficiaryLabel
                  : isPet
                    ? "Ingresá el nombre de tu mascota"
                    : isSelf
                      ? "Ingresá tu nombre"
                      : "Ingresá su nombre"
              } *`}
              hint={
                isEditing
                  ? "El nombre no se puede cambiar."
                  : isPet
                    ? undefined
                    : "Solo el nombre, sin apellido (por privacidad)"
              }
            >
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                readOnly={isEditing}
                className={cn(fieldClass, isEditing && "cursor-not-allowed bg-neutral-100 text-neutral-600")}
                placeholder={config.beneficiaryPlaceholder}
                autoComplete="off"
              />
            </Field>
          </FormSection>
          )}

          {isPet && (
            <FormSection
              icon={ClipboardList}
              title="Cómo es"
              optional
              description="Ayuda a confirmar que es tu mascota. Se muestra en su perfil."
            >
              <Field label="Raza">
                <input
                  value={petBreed}
                  onChange={(e) => setPetBreed(e.target.value)}
                  className={fieldClass}
                  placeholder="Ej: Golden Retriever, Mestizo..."
                  maxLength={120}
                />
              </Field>
              <Field label="Fecha de nacimiento" hint="La usamos para calcular la edad.">
                <input
                  type="date"
                  value={petBirthDate}
                  onChange={(e) => setPetBirthDate(e.target.value)}
                  className={cn(fieldClass, "min-h-[50px] appearance-none")}
                  max={new Date().toISOString().slice(0, 10)}
                />
              </Field>
              {veterinaries.length > 0 && (
                <Field
                  label="Veterinaria"
                  hint="Opcional. Indica con qué veterinaria está asociado tu perro."
                >
                  <select
                    value={veterinaryId}
                    onChange={(e) => setVeterinaryId(e.target.value)}
                    className={cn(fieldClass, "min-h-[50px]")}
                  >
                    <option value="">Sin veterinaria asignada</option>
                    {veterinaries.map((vet) => (
                      <option key={vet.id} value={vet.id}>
                        {vet.name}
                        {vet.address ? ` — ${vet.address}` : ""}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
            </FormSection>
          )}
        </>
      )}

      {!isPet && show("health") && (
        <>
          <FormSection
            icon={Droplet}
            tone="red"
            title="Tipo de sangre"
            description="El personal de salud lo ve destacado en una emergencia."
          >
            <BloodTypeSelector value={bloodType} onChange={setBloodType} />
          </FormSection>

          <FormSection
            icon={AlertTriangle}
            tone="red"
            title="Alergias"
            description={
              isOther
                ? "Quien atiende las ve en rojo, antes de dar algo."
                : "Quien te atiende las ve en rojo, antes de darte algo."
            }
          >
            <AllergyInput items={allergyItems} onChange={setAllergyItems} />
          </FormSection>

          <FormSection
            icon={HeartPulse}
            tone="rose"
            title="Medicación y cobertura"
            optional
            description={
              isOther
                ? "Sirve para atender bien y saber a dónde derivar."
                : "Sirve para que te atiendan bien y sepan a dónde derivarte."
            }
          >
            <Field label={config.medicalNotesLabel}>
              <textarea
                rows={3}
                value={medicalNotes}
                onChange={(e) => setMedicalNotes(e.target.value)}
                className={fieldClass}
                placeholder={config.medicalNotesPlaceholder}
              />
            </Field>
            <Field label={config.healthInsuranceLabel}>
              <input
                value={healthInsurance}
                onChange={(e) => setHealthInsurance(e.target.value)}
                className={fieldClass}
                placeholder={config.healthInsurancePlaceholder}
                maxLength={200}
              />
            </Field>
          </FormSection>
        </>
      )}

      {show("contacts") && (
        <>
          <FormSection
            icon={Phone}
            title="Contacto de emergencia 1"
            description={
              isPet
                ? "Es a quien llama o escribe primero quien encuentra a tu mascota."
                : isSelf
                    ? "¿A quién llaman o escriben primero si te pasa algo?"
                    : isOther
                      ? "Normalmente sos vos: es a quien llaman o escriben primero."
                      : "Es a quien llaman o escriben primero."
            }
          >
            <Field label="Nombre *" hint="Solo el nombre, sin apellido (por privacidad)">
              <input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className={fieldClass}
                placeholder={config.contactPlaceholder}
                autoComplete="off"
              />
            </Field>
            <Field label="Teléfono *" hint="Elegí el país y escribí el número sin el prefijo.">
              <PhoneInput value={contactPhone} onChange={setContactPhone} />
            </Field>
            {wizard && isSelf && (
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3">
                <input
                  type="checkbox"
                  checked={invitePrimary}
                  onChange={(e) => setInvitePrimary(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-neutral-300 text-violet-600 focus:ring-violet-500"
                />
                <span className="text-sm text-neutral-700">
                  <strong className="block text-neutral-900">Invitar como tutor</strong>
                  Recibe tus alertas de escaneo y ve tu perfil, sin poder editarlo.
                </span>
              </label>
            )}
          </FormSection>

          <FormSection
            icon={UserPlus}
            title={isEditing ? "Contacto de emergencia 2" : "Sumar otro tutor"}
            optional
            description={
              isEditing
                ? "Otra persona de confianza a la que pueden llamar o escribir."
                : isSelf
                  ? "Otra persona que te cuida: la invitamos, recibe tus alertas y ve tu perfil, sin poder editarlo."
                  : "Vos ya sos tutor. Podés invitar a otra persona: recibe las alertas y ve el perfil, sin poder editarlo."
            }
          >
            <Field label="Nombre">
              <input
                value={secondName}
                onChange={(e) => setSecondName(e.target.value)}
                className={fieldClass}
                placeholder="Ej: Carlos (hermano)"
                maxLength={80}
                autoComplete="off"
              />
            </Field>
            <Field
              label="WhatsApp"
              hint={isEditing ? undefined : "Si lo cargás, aparece enseguida como contacto en el perfil."}
            >
              <PhoneInput value={secondPhone} onChange={setSecondPhone} />
            </Field>
            {isEditing ? (
              <p className="text-sm text-neutral-600">
                Para sumarlo como tutor,{" "}
                <Link
                  href={`/dashboard/perfiles/${profile!.id}/compartir`}
                  className="font-semibold text-violet-700 underline-offset-2 hover:underline"
                >
                  compartí el perfil
                </Link>
                .
              </p>
            ) : (
              <Field
                label="o su mail"
                hint="Le llega la invitación por mail. Si no cargás WhatsApp, aparece como contacto cuando acepte y deje su número."
              >
                <input
                  type="email"
                  inputMode="email"
                  value={secondEmail}
                  onChange={(e) => setSecondEmail(e.target.value)}
                  className={fieldClass}
                  placeholder="carlos@email.com"
                  autoComplete="off"
                />
              </Field>
            )}
          </FormSection>
        </>
      )}

      {show("help") && (
        <>
          <FormSection
            icon={ClipboardList}
            title={isPet ? "Si la encuentran" : "Cómo ayudar"}
            optional={!config.instructionsRequired}
            description="Es lo primero que lee quien escanea el QR."
          >
            <Field label={`${config.instructionsLabel}${config.instructionsRequired ? " *" : ""}`}>
              <textarea
                rows={4}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className={fieldClass}
                placeholder={config.instructionsPlaceholder}
              />
            </Field>
          </FormSection>

          {wizard && (
            <dl className="divide-y divide-violet-100 rounded-2xl border border-violet-100 bg-violet-50/60 px-4 text-sm">
              {[
                ...(isPet ? [] : [["Perfil", isSelf ? "Es tuyo" : `De ${name.trim()}`]]),
                ["Nombre", name.trim()],
                ...(isPet
                  ? []
                  : [
                      ["Tipo de sangre", bloodType || "No sé"],
                      ["Alergias", allergyItems.join(", ") || "Ninguna cargada"],
                    ]),
                ["Contacto 1", contactName.trim()],
                ["Tutores", tutorSummary],
              ].map(([term, value]) => (
                <div key={term} className="flex justify-between gap-4 py-2.5">
                  <dt className="shrink-0 text-neutral-600">{term}</dt>
                  <dd className="min-w-0 break-words text-right font-semibold text-neutral-900">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {isEditing && (
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-neutral-200 bg-neutral-50/60 px-4 py-3">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-neutral-300 text-violet-600 focus:ring-violet-500"
              />
              <span className="flex flex-col">
                <span className="text-sm font-semibold text-neutral-900">Perfil activo</span>
                <span className="text-xs text-neutral-500">Visible cuando alguien escanea el QR.</span>
              </span>
            </label>
          )}

          {needsConsent && (
            <label className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-amber-300 text-violet-600 focus:ring-violet-500"
              />
              <span>
                Declaro que tengo legitimación para cargar estos datos de salud, que cuento con el
                consentimiento expreso del titular (o soy el titular), y que entiendo que quien
                escanee el QR podrá ver esta información.{" "}
                <Link
                  href="/aviso-datos-sensibles"
                  className="font-semibold text-violet-800 underline-offset-2 hover:underline"
                  target="_blank"
                >
                  Más info
                </Link>
              </span>
            </label>
          )}
        </>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-800" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2 border-t border-neutral-200 pt-4">
        {wizard && stepIndex > 0 && (
          <Button
            key="back"
            type="button"
            variant="secondary"
            size="lg"
            onClick={() => goTo(stepIndex - 1)}
            className="gap-1.5 whitespace-nowrap px-4 text-base"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Atrás
          </Button>
        )}
        <Button
          type="submit"
          size="lg"
          disabled={loading}
          className="flex-1 gap-1.5 whitespace-nowrap px-4 text-base"
        >
          {loading ? (
            "Guardando..."
          ) : isEditing ? (
            "Guardar cambios"
          ) : isLastStep ? (
            "Crear perfil QR"
          ) : (
            <>
              Siguiente
              <ArrowRight className="h-4 w-4" aria-hidden />
            </>
          )}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" size="lg" onClick={onCancel} className="grow px-3 text-base sm:grow-0">
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
