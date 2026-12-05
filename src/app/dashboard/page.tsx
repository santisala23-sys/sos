"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, QrCode, Share2 } from "lucide-react";
import type {
  ProfilePendingInviteSummary,
  ProfileShareWithUser,
  QrProfile,
  ScanLogWithProfile,
  SharedProfileEntry,
} from "@/types/database";
import { AlertBanner } from "@/components/dashboard/AlertBanner";
import { ActivateProductDialog } from "@/components/activation/ActivateProductDialog";
import { LegalAcceptanceBanner } from "@/components/dashboard/LegalAcceptanceBanner";
import { ProfileCard } from "@/components/dashboard/ProfileCard";
import { WaitingInvites } from "@/components/invites/WaitingInvites";
import { CardScanAddButton } from "@/components/dashboard/ProfileCardActions";
import {
  PushDevicesSection,
  PushNotificationPanel,
  usePushNotifications,
} from "@/components/dashboard/PushNotificationSetup";
import { ObjectSavedLocationsBanner } from "@/components/dashboard/ObjectSavedLocationsBanner";
import { Button } from "@/components/ui/Button";

type OwnedProfile = QrProfile & {
  shares?: ProfileShareWithUser[];
  pendingInvites?: ProfilePendingInviteSummary[];
};

export default function DashboardPage() {
  const [profiles, setProfiles] = useState<OwnedProfile[]>([]);
  const [sharedProfiles, setSharedProfiles] = useState<SharedProfileEntry[]>([]);
  const [logs, setLogs] = useState<ScanLogWithProfile[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [hintOpen, setHintOpen] = useState(false);
  const [highlightedSlug, setHighlightedSlug] = useState<string | null>(null);
  const [legalStatus, setLegalStatus] = useState<{
    needsAcceptance: boolean;
    currentVersion: string;
    userVersion: string | null;
  } | null>(null);
  const push = usePushNotifications();

  const loadData = useCallback(async () => {
    const [profilesRes, sharedRes, logsRes, meRes] = await Promise.all([
      fetch("/api/qr-profiles"),
      fetch("/api/qr-profiles/shared-with-me"),
      fetch("/api/scan-logs"),
      fetch("/api/auth/me"),
    ]);

    if (profilesRes.ok) {
      const data = await profilesRes.json();
      setProfiles(data.profiles ?? []);
    }

    if (sharedRes.ok) {
      const data = await sharedRes.json();
      setSharedProfiles(data.profiles ?? []);
    }

    if (logsRes.ok) {
      const data = await logsRes.json();
      setLogs(data.logs ?? []);
      setUnreadCount(data.unreadCount ?? 0);
    }

    if (meRes.ok) {
      const data = await meRes.json();
      if (data?.legal) setLegalStatus(data.legal);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 15000);
    return () => clearInterval(interval);
  }, [loadData]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const activatedSlug = params.get("activado");
    if (activatedSlug) setHighlightedSlug(activatedSlug);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shouldScan =
      params.get("escanear") === "1" ||
      window.location.hash === "#activar-producto";
    if (shouldScan) {
      setHintOpen(true);
      if (params.get("escanear") === "1") {
        params.delete("escanear");
        const nextQuery = params.toString();
        const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ""}${window.location.hash}`;
        window.history.replaceState(null, "", nextUrl);
      }
    }
  }, []);

  useEffect(() => {
    if (window.location.hash === "#perfiles") {
      window.history.replaceState(null, "", "/dashboard");
    }
  }, []);

  const legalBlocked = legalStatus?.needsAcceptance ?? false;
  const activatedProfile = highlightedSlug
    ? profiles.find((p) => p.slug === highlightedSlug)
    : null;

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-4 sm:px-6 sm:py-10 lg:px-8">
      {legalStatus?.needsAcceptance && (
        <LegalAcceptanceBanner
          currentVersion={legalStatus.currentVersion}
          userVersion={legalStatus.userVersion}
          onAccepted={() =>
            setLegalStatus({
              ...legalStatus,
              needsAcceptance: false,
              userVersion: legalStatus.currentVersion,
            })
          }
        />
      )}

      {!legalBlocked && <WaitingInvites />}

      {!loading && unreadCount > 0 && !legalBlocked && (
        <AlertBanner unreadCount={unreadCount} />
      )}

      {!loading && activatedProfile && !legalBlocked && (
        <div className="flex items-start gap-4 rounded-2xl border border-green-200/80 bg-gradient-to-r from-green-50 to-emerald-50 p-5 shadow-lg shadow-green-500/10">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-600 text-white shadow-md">
            <CheckCircle2 className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="font-bold text-green-900">QR activado correctamente</p>
            <p className="mt-1 text-sm leading-relaxed text-green-800">
              El perfil <strong>{activatedProfile.beneficiary_name}</strong> está
              listo.
              {activatedProfile.profile_type === "pet" &&
                " Su libreta sanitaria está en la tarjeta, acá abajo."}
            </p>
            <Link
              href={`/dashboard/perfiles/${activatedProfile.id}/editar?from=${encodeURIComponent("/dashboard")}`}
              className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-green-900 underline underline-offset-2"
            >
              Ver y descargar su QR
            </Link>
          </div>
        </div>
      )}

      {hintOpen && (
        <ActivateProductDialog onClose={() => setHintOpen(false)} />
      )}

      <section aria-labelledby="profiles-heading" id="activar-producto">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h1
            id="profiles-heading"
            className="text-2xl font-black tracking-tight text-neutral-900 sm:text-3xl"
          >
            Mis perfiles de QRs
          </h1>
          {!legalBlocked && (
            <CardScanAddButton onClick={() => setHintOpen(true)} />
          )}
        </div>

        {loading ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="h-56 animate-pulse rounded-[1.35rem] bg-violet-50" />
            <div className="h-56 animate-pulse rounded-[1.35rem] bg-violet-50" />
          </div>
        ) : profiles.length === 0 ? (
          <div className="rounded-[1.35rem] border border-dashed border-neutral-200 bg-gradient-to-br from-neutral-50 to-white px-4 py-10 text-center sm:p-12">
            <h3 className="text-lg font-bold text-neutral-900">
              Todavía no tenés perfiles de QR
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-neutral-600">
              Escaneá el QR del colgante, chapita o sticker con la cámara de tu
              celular para vincularlo a tu cuenta.
            </p>
            {!legalBlocked && (
              <Button
                type="button"
                size="lg"
                className="mt-5 gap-2"
                onClick={() => setHintOpen(true)}
              >
                <QrCode className="h-5 w-5" aria-hidden />
                Cómo activar el producto
              </Button>
            )}
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {profiles.map((profile) => (
              <ProfileCard
                key={profile.id}
                profile={profile}
                shares={profile.shares}
                pendingInvites={profile.pendingInvites}
                onRefresh={loadData}
              />
            ))}
          </div>
        )}
      </section>

      {!loading && sharedProfiles.length > 0 && (
        <section aria-labelledby="shared-profiles-heading">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">
              Co-tutoría
            </p>
            <div className="mt-2 flex items-center gap-3">
              <Share2 className="h-7 w-7 text-sky-600" aria-hidden />
              <h2
                id="shared-profiles-heading"
                className="text-2xl font-black tracking-tight text-neutral-900 sm:text-3xl"
              >
                Compartidos conmigo
              </h2>
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600 sm:text-base">
              Perfiles que otra cuenta te compartió. Las acciones dependen de los
              permisos que te dieron.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {sharedProfiles.map((entry) => (
              <ProfileCard
                key={`shared-${entry.id}`}
                profile={entry}
                variant="shared"
                share={entry.share}
                ownerName={entry.owner_name}
                ownerEmail={entry.owner_email}
                onRefresh={loadData}
              />
            ))}
          </div>
        </section>
      )}

      {!loading && !legalBlocked && (
        <ObjectSavedLocationsBanner profiles={profiles} />
      )}

      {!legalBlocked && <PushNotificationPanel push={push} />}

      {!legalBlocked && <PushDevicesSection push={push} />}
    </main>
  );
}
