import type { Metadata } from "next";
import { AlertTriangle, PawPrint } from "lucide-react";
import {
  getPetByValidVetToken,
  listPetVetVisits,
  listPetWeightEntries,
  listPreventiveItems,
} from "@/lib/db/queries-pet-medical";
import { isUuid } from "@/lib/pet-medical";
import { formatKg } from "@/lib/health-book";
import { describePetAge } from "@/lib/utils/pet-age";
import { VetBook } from "@/components/vet/VetBook";

type PageProps = {
  params: Promise<{ token: string }>;
};

export const metadata: Metadata = {
  title: "Libreta sanitaria — Vista veterinario",
  description: "Acceso temporal a la libreta sanitaria de la mascota",
  robots: { index: false, follow: false },
};

function InvalidLinkScreen() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-teal-50 to-neutral-100 px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-lg">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <AlertTriangle className="h-7 w-7" aria-hidden />
        </div>
        <h1 className="mt-4 text-xl font-black text-neutral-900">
          Enlace expirado o inválido
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600">
          Este acceso para veterinarios ya no es válido. Pedile al tutor que
          genere un nuevo enlace desde el panel de la mascota (válido por 24
          horas).
        </p>
      </div>
    </main>
  );
}

export default async function VetViewPage({ params }: PageProps) {
  const { token } = await params;

  if (!token || !isUuid(token)) {
    return <InvalidLinkScreen />;
  }

  const pet = await getPetByValidVetToken(token);
  if (!pet) {
    return <InvalidLinkScreen />;
  }

  const [visits, preventive, weights] = await Promise.all([
    listPetVetVisits(pet.id),
    listPreventiveItems(pet.id),
    listPetWeightEntries(pet.id),
  ]);

  const facts = [
    pet.pet_breed?.trim(),
    pet.pet_birth_date ? describePetAge(pet.pet_birth_date) : null,
    pet.latest_weight_kg != null ? `${formatKg(pet.latest_weight_kg)}\u00a0kg` : null,
  ].filter(Boolean);

  return (
    <main className="min-h-dvh bg-gradient-to-b from-teal-50 via-white to-neutral-100">
      <div className="mx-auto w-full max-w-lg space-y-4 px-4 pt-4 pb-28 sm:py-10">
        <header className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-teal-700 to-emerald-800 p-4 text-white shadow-lg shadow-teal-900/20">
          {pet.avatar_b64 ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`data:${pet.avatar_mime ?? "image/jpeg"};base64,${pet.avatar_b64}`}
              alt=""
              className="h-16 w-16 shrink-0 rounded-2xl object-cover"
            />
          ) : (
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <PawPrint className="h-8 w-8" aria-hidden />
            </span>
          )}
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-teal-100">
              SOSme · Vista veterinario
            </p>
            <h1 className="break-words text-2xl font-black leading-tight">
              {pet.beneficiary_name}
            </h1>
            {facts.length > 0 && (
              <p className="mt-0.5 break-words text-sm text-teal-50">{facts.join(" · ")}</p>
            )}
          </div>
        </header>

        {pet.allergies?.trim() && (
          <div className="flex gap-3 rounded-2xl border-2 border-rose-300 bg-rose-50 p-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-700" aria-hidden />
            <div className="min-w-0">
              <p className="text-sm font-black text-rose-800">Alergias</p>
              <p className="whitespace-pre-wrap break-words text-sm text-rose-950">{pet.allergies}</p>
            </div>
          </div>
        )}

        {pet.medical_notes?.trim() && (
          <div className="rounded-2xl border border-neutral-200 bg-white p-3">
            <p className="text-sm font-black text-neutral-800">Notas del tutor</p>
            <p className="whitespace-pre-wrap break-words text-sm text-neutral-700">{pet.medical_notes}</p>
          </div>
        )}

        <VetBook
          token={token}
          petName={pet.beneficiary_name}
          items={preventive}
          visits={visits}
          weights={weights}
        />

        <p className="text-center text-xs text-neutral-500">
          Acceso temporal · el historial es de solo lectura · podés agregar visitas
        </p>
      </div>
    </main>
  );
}
