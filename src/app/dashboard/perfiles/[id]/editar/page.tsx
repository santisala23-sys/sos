"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, PawPrint, Package, User } from "lucide-react";
import type { ProfileType, QrProfile } from "@/types/database";
import { QrProfileForm } from "@/components/dashboard/QrProfileForm";
import { DeleteProfile, ProfileTools } from "@/components/dashboard/ProfileTools";
import { ProfileProducts } from "@/components/dashboard/ProfileProducts";
import { PROFILE_TYPES } from "@/lib/profile-types";

const TYPE_ICON: Record<ProfileType, typeof User> = {
  person: User,
  pet: PawPrint,
  object: Package,
};

function EditProfileContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [profile, setProfile] = useState<QrProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOwner, setIsOwner] = useState(false);

  const fromParam = searchParams.get("from");
  const backHref =
    fromParam && fromParam.startsWith("/")
      ? fromParam
      : "/dashboard";
  const backLabel = backHref.endsWith("/libreta")
    ? "Volver a la libreta"
    : backHref.startsWith("/dashboard/perfiles/")
      ? "Volver al perfil"
      : "Volver a mis perfiles";

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/qr-profiles/${params.id}`);
      if (!res.ok) {
        router.push("/dashboard#personas");
        return;
      }
      const data = await res.json();
      const share = data.share as { can_edit_profile?: boolean } | null;
      const allowed = data.access === "owner" || Boolean(share?.can_edit_profile);
      if (!allowed) {
        router.push("/dashboard");
        return;
      }
      setIsOwner(data.access === "owner");
      setProfile(data.profile ?? null);
      setLoading(false);
    }
    void load();
  }, [params.id, router]);

  if (loading) {
    return (
      <main className="flex min-h-[50vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-violet-200 border-t-violet-600" />
          <p className="text-sm font-medium text-neutral-500">Cargando editor...</p>
        </div>
      </main>
    );
  }

  if (!profile) return null;

  const typeLabel =
    PROFILE_TYPES.find((t) => t.value === profile.profile_type)?.label ??
    "Persona";
  const TypeIcon = TYPE_ICON[profile.profile_type as ProfileType] ?? User;

  return (
    <main className="mx-auto w-full max-w-2xl space-y-4 px-4 py-4 sm:px-6 sm:py-10">
      <Link
        href={backHref}
        className="inline-flex items-center gap-2 rounded-full border border-violet-100 bg-white px-3.5 py-2 text-sm font-semibold text-violet-700 shadow-sm transition-colors hover:bg-violet-50"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {backLabel}
      </Link>

      <header className="flex items-center gap-4 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-800 p-4 text-white shadow-lg">
        {profile.avatar_b64 ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`data:${profile.avatar_mime ?? "image/jpeg"};base64,${profile.avatar_b64}`} alt="" className="h-16 w-16 shrink-0 rounded-2xl object-cover" />
        ) : (
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <TypeIcon className="h-8 w-8" aria-hidden />
          </span>
        )}
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-violet-200">
            Perfil de emergencia · {typeLabel}
          </p>
          <h1 className="break-words text-2xl font-black leading-tight">
            {profile.beneficiary_name}
          </h1>
          {!profile.is_active && <p className="text-sm font-semibold text-amber-200">Inactivo</p>}
        </div>
      </header>

      <ProfileTools profile={profile} isOwner={isOwner} canHealthBook />

      {isOwner && <ProfileProducts profileId={profile.id} />}

      <section className="overflow-hidden rounded-3xl border border-violet-100 bg-white shadow-xl shadow-violet-500/10">
        <h2 className="px-5 pt-5 text-lg font-black text-neutral-900 sm:px-8">Datos del perfil</h2>
        <div className="px-5 py-6 sm:px-8 sm:py-8">
          <QrProfileForm
            profile={profile}
            onSuccess={() => router.push(backHref)}
            onCancel={() => router.push(backHref)}
          />
        </div>
      </section>

      {isOwner && <DeleteProfile profile={profile} onDeleted={() => router.push("/dashboard")} />}
    </main>
  );
}

export default function EditProfilePage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[50vh] items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-violet-200 border-t-violet-600" />
        </main>
      }
    >
      <EditProfileContent />
    </Suspense>
  );
}
