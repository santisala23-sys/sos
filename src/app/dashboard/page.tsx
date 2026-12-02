"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Bell,
  CheckCircle2,
  QrCode,
  Share2,
} from "lucide-react";
import type {
  ProfileShareWithUser,
  QrProfile,
  ScanLogWithProfile,
  SharedProfileEntry,
} from "@/types/database";
import { AlertBanner } from "@/components/dashboard/AlertBanner";
import { ActivateProductDialog } from "@/components/activation/ActivateProductDialog";
import { LegalAcceptanceBanner } from "@/components/dashboard/LegalAcceptanceBanner";
import { ProfileCard } from "@/components/dashboard/ProfileCard";
import { PendingTutorInvites } from "@/components/invites/PendingTutorInvites";
import { WaitingInvites } from "@/components/invites/WaitingInvites";
import { CardScanAddButton } from "@/components/dashboard/ProfileCardActions";
import {
  PushDevicesSection,
  PushNotificationPanel,
  usePushNotifications,
} from "@/components/dashboard/PushNotificationSetup";
import { ObjectSavedLocationsBanner } from "@/components/dashboard/ObjectSavedLocationsBanner";
import { Button } from "@/components/ui/Button";

type OwnedProfile = QrProfile & { shares?: ProfileShareWithUser[] };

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
  const [planStatus, setPlanStatus] = useState<{
    planName: string;
    maxProfiles: number;
    currentCount: number;
    activeCount?: number;
    canCreateMore: boolean;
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
      if (data?.plan) setPlanStatus(data.plan);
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
  const activeProfilesCount = loading
    ? null
    : profiles.reduce((acc, p) => (p.is_active ? acc + 1 : acc), 0);

  const activatedProfile = highlightedSlug
    ? profiles.find((p) => p.slug === highlightedSlug)
    : null;

  return (
    <main className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Link
        href="/dashboard/actividad"
        className="inline-flex items-center gap-2 rounded-xl border border-violet-200 bg-white px-4 py-2.5 text-sm font-semibold text-violet-800 shadow-sm transition hover:bg-violet-50 lg:hidden"
      >
        <Activity className="h-4 w-4" aria-hidden />
        Ir a actividad
        {!loading && unreadCount > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </Link>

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

      {!legalBlocked && <PushNotificationPanel push={push} />}

      {!legalBlocked && <PendingTutorInvites onChanged={() => void loadData()} />}

      {!loading && unreadCount > 0 && !legalBlocked && (
        <AlertBanner unreadCount={unreadCount} />
      )}

      <section className="relative overflow-hidden rounded-[1.75rem] border border-white/90 bg-gradient-to-br from-violet-600 via-violet-700 to-indigo-800 p-6 text-white shadow-2xl shadow-violet-600/30 sm:p-8">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          aria-hidden
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgb(255 255 255 / 0.35) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="relative">
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
            Hola, este es tu panel
          </h1>
          <p className="mt-2 max-w-xl text-base text-violet-100 sm:text-lg">
            Gestioná perfiles QR de emergencia, la libreta de tus mascotas y las
            alertas de escaneo.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-4 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-violet-200">
                <QrCode className="h-4 w-4" aria-hidden />
                <span className="text-xs font-semibold uppercase tracking-wide">
                  QRs activos
                </span>
              </div>
              <p className="mt-2 text-2xl font-black">
                {loading
                  ? "—"
                  : (() => {
                      const n =
                        planStatus?.activeCount ?? activeProfilesCount ?? 0;
                      return n === 1 ? "1 QR activo" : `${n} QRs activos`;
                    })()}
              </p>
            </div>
            <div
              className={`rounded-2xl border px-4 py-4 backdrop-blur-sm ${
                !loading && unreadCount > 0
                  ? "border-red-300/70 bg-red-500/15"
                  : "border-white/20 bg-white/10"
              }`}
            >
              <div
                className={`flex items-center gap-2 ${
                  !loading && unreadCount > 0 ? "text-red-100" : "text-violet-200"
                }`}
              >
                <Bell className="h-4 w-4" aria-hidden />
                <span className="text-xs font-semibold uppercase tracking-wide">
                  Alertas
                </span>
              </div>
              <p
                className={`mt-2 text-2xl font-black ${
                  !loading && unreadCount > 0 ? "text-white" : ""
                }`}
              >
                {loading ? "—" : unreadCount}
              </p>
              {!loading && unreadCount > 0 && (
                <Link
                  href="/dashboard/actividad"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-bold text-red-700 shadow-sm transition hover:bg-red-50"
                >
                  Ver alerta
                </Link>
              )}
            </div>
          </div>

          {!legalBlocked && (
            <div className="mt-6" id="activar-producto">
              <button
                type="button"
                onClick={() => setHintOpen(true)}
                className="flex w-full items-center gap-3 rounded-2xl border border-white/30 bg-white/15 px-5 py-4 text-left text-white backdrop-blur-sm transition hover:bg-white/25 sm:max-w-md"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-amber-950">
                  <QrCode className="h-5 w-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-base font-black">Activar mi producto</span>
                  <span className="mt-0.5 block text-sm text-violet-100">
                    Usá la cámara del celular en el QR del producto
                  </span>
                </span>
              </button>
            </div>
          )}
        </div>
      </section>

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

      {!loading && !legalBlocked && (
        <ObjectSavedLocationsBanner profiles={profiles} />
      )}

      <section aria-labelledby="profiles-heading">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">
            Tus productos activados
          </p>
          <div className="mt-2 flex items-center justify-between gap-4">
            <h2
              id="profiles-heading"
              className="text-2xl font-black tracking-tight text-neutral-900 sm:text-3xl"
            >
              Mis perfiles de QRs
            </h2>
            {!legalBlocked && (
              <CardScanAddButton onClick={() => setHintOpen(true)} />
            )}
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600 sm:text-base">
            Entrá a editar un perfil para ver su QR, compartirlo o cambiar sus
            datos.
          </p>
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

      {!legalBlocked && <PushDevicesSection push={push} />}
    </main>
  );
}
