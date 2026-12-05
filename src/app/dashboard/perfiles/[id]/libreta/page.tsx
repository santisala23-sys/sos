"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import type { QrProfile } from "@/types/database";
import { HealthBook } from "@/components/health-book/HealthBook";
import { ProPlanNotice } from "@/components/dashboard/ProPlanNotice";
import { isHealthBookPaused } from "@/lib/profile-access";

export default function PetHealthBookPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [profile, setProfile] = useState<QrProfile | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [canEdit, setCanEdit] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/qr-profiles/${params.id}`);
      if (!res.ok) {
        router.push("/dashboard");
        return;
      }
      const data = await res.json();
      const loaded = data.profile as QrProfile | null;
      if (!loaded || loaded.profile_type !== "pet") {
        router.push(`/dashboard/perfiles/${params.id}`);
        return;
      }
      const share = data.share as { can_edit_profile?: boolean } | null;
      setIsOwner(data.access === "owner");
      setCanEdit(data.access === "owner" || Boolean(share?.can_edit_profile));
      setProfile(loaded);
      setLoading(false);
    }
    void load();
  }, [params.id, router]);

  if (loading) {
    return (
      <main className="flex min-h-[50vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-teal-200 border-t-teal-600" />
          <p className="text-sm font-medium text-neutral-500">Cargando libreta...</p>
        </div>
      </main>
    );
  }

  if (!profile) return null;

  return (
    <main className="mx-auto w-full max-w-xl space-y-4 px-4 py-4 sm:px-6 sm:py-8">
      <div className="flex items-center justify-between gap-3">
        <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-teal-800">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Panel
        </Link>
        {canEdit && (
          <Link
            href={`/dashboard/perfiles/${profile.id}/editar?from=${encodeURIComponent(`/dashboard/perfiles/${profile.id}/libreta`)}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-teal-200 bg-white px-4 text-sm font-semibold text-teal-900"
          >
            <Pencil className="h-4 w-4" aria-hidden />
            Editar datos
          </Link>
        )}
      </div>

      {isOwner && (
        <Link
          href={`/dashboard/perfiles/${profile.id}/compartir`}
          className="block rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-900 hover:bg-violet-100"
        >
          Co-tutores e invitaciones →
        </Link>
      )}

      {isHealthBookPaused(profile) ? (
        <section className="space-y-3">
          <h1 className="text-2xl font-black text-neutral-900">
            Libreta de {profile.beneficiary_name}
          </h1>
          <ProPlanNotice profile={profile} canRenew={isOwner} />
        </section>
      ) : (
        <>
          <ProPlanNotice profile={profile} canRenew={isOwner} />
          <HealthBook profile={profile} canWrite={isOwner} />
        </>
      )}
    </main>
  );
}
