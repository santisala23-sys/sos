"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, MapPin, MessageCircle } from "lucide-react";
import type { PublicEmergencyProfile } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { ContactActions } from "@/components/public/ContactActions";
import { OfficialEmergencyNumbers } from "@/components/public/OfficialEmergencyNumbers";
import { PublicThemeToggle } from "@/components/public/PublicThemeToggle";
import { publicThemeStyles } from "@/components/public/publicThemeStyles";
import { ScannerPushPrompt } from "@/components/public/ScannerPushPrompt";
import { ScanMessageThread } from "@/components/shared/ScanMessageThread";
import { usePublicTheme } from "@/components/public/usePublicTheme";
import { parseAllergies } from "@/lib/allergies";
import { getProfileTypeConfig } from "@/lib/profile-types";
import {
  clearStoredScanSession,
  getStoredScanSession,
  SCAN_SESSION_RESUME_IDLE_MS,
  scannerAuthHeaders,
  storeScanSession,
  touchScanSession,
} from "@/lib/scan-session/storage";
import {
  geolocationErrorMessage,
  requestGeolocation,
  describeAccuracy,
  POOR_ACCURACY_M,
} from "@/lib/utils/geolocation";
import { describePetAge, normalizePetBirthDateIso } from "@/lib/utils/pet-age";

type EmergencyProfileViewProps = {
  profile: PublicEmergencyProfile;
  /** Vista del tutor: no registra escaneo ni abre chat/SOS reales. */
  previewMode?: boolean;
};

export function EmergencyProfileView({
  profile,
  previewMode = false,
}: EmergencyProfileViewProps) {
  const { isLight, toggle, mounted } = usePublicTheme();
  const t = publicThemeStyles(isLight);

  const scanTriggered = useRef(false);
  const scanTokenRef = useRef<string | null>(null);
  const scanLogIdRef = useRef<string | null>(null);
  const [scanLogId, setScanLogId] = useState<string | null>(null);
  const [scanToken, setScanToken] = useState<string | null>(null);
  const [geoPhase, setGeoPhase] = useState<
    "skipped" | "loading" | "granted" | "denied"
  >("skipped");
  const [objectSavePhase, setObjectSavePhase] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [objectSaveError, setObjectSaveError] = useState<string | null>(null);
  const [sosLoading, setSosLoading] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const [showOfficialEmergency, setShowOfficialEmergency] = useState(false);
  const [coords, setCoords] = useState<{
    latitude: number;
    longitude: number;
    accuracy?: number;
  } | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionRestored, setSessionRestored] = useState(false);

  const locationShared = geoPhase === "granted";
  const poorLocation =
    locationShared && coords?.accuracy != null && coords.accuracy > POOR_ACCURACY_M;
  const isObjectProfile = profile.profile_type === "object";
  const isPetProfile = profile.profile_type === "pet";
  const petAgeLabel =
    isPetProfile && profile.pet_birth_date
      ? describePetAge(normalizePetBirthDateIso(profile.pet_birth_date) ?? profile.pet_birth_date)
      : null;
  const typeConfig = getProfileTypeConfig(profile.profile_type);

  // Lo que hay que leer primero. Si no cargaron nada, el recuadro no aparece.
  const instructions = profile.instructions?.trim();
  const allergies = typeConfig.showAllergies ? profile.allergies?.trim() : "";
  const medicalNotes = typeConfig.showMedicalNotes ? profile.medical_notes?.trim() : "";
  const bloodType = typeConfig.showBloodType ? profile.blood_type?.trim() : "";
  const healthInsurance = typeConfig.showHealthInsurance ? profile.health_insurance?.trim() : "";
  const hasKeyInfo = Boolean(instructions || allergies || medicalNotes || bloodType);
  const keyTitle = isPetProfile
    ? "Si me encontraste"
    : isObjectProfile
      ? typeConfig.instructionsLabel
      : "Importante";
  const petSummary = isPetProfile
    ? [profile.pet_breed?.trim(), petAgeLabel].filter(Boolean).join(" · ")
    : "";

  const triggerScanAlert = useCallback(async () => {
    if (scanTriggered.current) return;
    scanTriggered.current = true;

    try {
      const res = await fetch("/api/alerts/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: profile.slug,
          userAgent: navigator.userAgent,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        scanTokenRef.current = data.scanToken;
        scanLogIdRef.current = data.scanLogId;
        setScanToken(data.scanToken);
        setScanLogId(data.scanLogId);
        storeScanSession(profile.slug, {
          scanToken: data.scanToken,
          scanLogId: data.scanLogId,
          geoPhase: "skipped",
        });
      } else {
        scanTriggered.current = false;
      }
    } catch {
      scanTriggered.current = false;
    }
  }, [profile.slug]);

  useEffect(() => {
    async function initSession() {
      if (previewMode) {
        setSessionReady(true);
        return;
      }

      const stored = getStoredScanSession(profile.slug);
      const resumeFresh =
        stored?.scanToken &&
        Date.now() - stored.updatedAt < SCAN_SESSION_RESUME_IDLE_MS;

      if (stored?.scanToken && !resumeFresh) {
        clearStoredScanSession(profile.slug);
      }

      if (resumeFresh && stored?.scanToken) {
        let resumeHandled = false;
        try {
          const res = await fetch(
            `/api/scan-logs/resume?scanToken=${encodeURIComponent(stored.scanToken)}`,
          );
          if (res.ok) {
            const data = await res.json();
            if (data.valid) {
              scanTriggered.current = true;
              scanTokenRef.current = data.scanToken ?? stored.scanToken;
              scanLogIdRef.current = data.scanLogId;
              setScanToken(scanTokenRef.current);
              setScanLogId(data.scanLogId);

              const hasExactCoords =
                data.latitude != null &&
                data.longitude != null &&
                data.locationIsApproximate !== true;
              if (hasExactCoords) {
                setCoords({
                  latitude: data.latitude,
                  longitude: data.longitude,
                });
                setGeoPhase("granted");
              } else {
                setGeoPhase("skipped");
              }

              setSessionRestored(true);
              touchScanSession(profile.slug);
              setSessionReady(true);
              resumeHandled = true;
            }
          }
        } catch {
          /* fall through */
        }

        if (resumeHandled) return;

        clearStoredScanSession(profile.slug);
      }

      await triggerScanAlert();
      setSessionReady(true);
    }

    initSession();
  }, [profile.slug, triggerScanAlert, previewMode]);

  useEffect(() => {
    if (previewMode || !sessionReady || scanLogId) return;

    const retry = () => {
      if (!scanLogIdRef.current) void triggerScanAlert();
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") retry();
    };

    const timeoutId = window.setTimeout(retry, 2500);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearTimeout(timeoutId);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [previewMode, sessionReady, scanLogId, triggerScanAlert]);

  useEffect(() => {
    if (previewMode || !scanLogId || !scanToken) return;
    storeScanSession(profile.slug, {
      scanToken,
      scanLogId,
      geoPhase:
        geoPhase === "granted" ? "granted" : "skipped",
    });
  }, [scanLogId, scanToken, geoPhase, profile.slug]);

  useEffect(() => {
    if (scanLogId && sessionRestored) {
      touchScanSession(profile.slug);
    }
  }, [scanLogId, sessionRestored, profile.slug]);

  async function sendLocationToServer(location: {
    latitude: number;
    longitude: number;
    accuracy?: number;
  }) {
    const token = scanTokenRef.current;
    if (!token) return false;

    try {
      const res = await fetch("/api/alerts/location", {
        method: "PATCH",
        headers: scannerAuthHeaders(token),
        body: JSON.stringify({
          latitude: location.latitude,
          longitude: location.longitude,
          accuracy: location.accuracy,
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async function handleShareLocation() {
    setGeoPhase("loading");
    const result = await requestGeolocation();

    if (!result.ok) {
      setGeoPhase("denied");
      return;
    }

    for (let attempt = 0; attempt < 8 && !scanTokenRef.current; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 400));
    }

    const sent = await sendLocationToServer(result);
    if (!sent) {
      setGeoPhase("denied");
      return;
    }

    setCoords(result);
    setGeoPhase("granted");
  }

  async function handleSaveLocation() {
    setObjectSavePhase("loading");
    setObjectSaveError(null);
    const result = await requestGeolocation();

    if (!result.ok) {
      setObjectSaveError(geolocationErrorMessage(result.reason));
      setObjectSavePhase("error");
      return;
    }

    setCoords(result);

    try {
      const res = await fetch(`/api/p/${profile.slug}/saved-location`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: result.latitude,
          longitude: result.longitude,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setObjectSaveError(
          data.error ??
            "No pudimos guardar la ubicación en SOSme. Intentá de nuevo en unos segundos.",
        );
        setObjectSavePhase("error");
        return;
      }

      for (let attempt = 0; attempt < 8 && !scanTokenRef.current; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 400));
      }

      if (scanTokenRef.current) {
        await sendLocationToServer(result);
        setGeoPhase("granted");
      }

      setObjectSavePhase("success");
      window.setTimeout(() => {
        setObjectSavePhase("idle");
        setObjectSaveError(null);
      }, 3500);
    } catch {
      setObjectSaveError(
        "Error de conexión al guardar. Revisá tu internet e intentá de nuevo.",
      );
      setObjectSavePhase("error");
    }
  }

  async function handleSos() {
    setShowOfficialEmergency(true);
    setSosLoading(true);
    // Dejá visibles los números oficiales mientras corre el aviso a la familia.
    window.setTimeout(() => {
      document
        .getElementById("official-emergency-numbers")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
    const cached = coords;
    let location = cached;
    if (!location) {
      // En un SOS no se espera mucho a que el GPS afine.
      const result = await requestGeolocation({ settleMs: 3000 });
      if (result.ok) {
        location = result;
        setCoords(result);
      }
    }

    let locationSent = false;
    if (location && scanTokenRef.current) {
      locationSent = await sendLocationToServer(location);
      if (locationSent) {
        setCoords(location);
        setGeoPhase("granted");
      }
    }

    try {
      const res = await fetch("/api/alerts/sos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: profile.slug,
          userAgent: navigator.userAgent,
          scanToken: scanTokenRef.current ?? undefined,
          latitude: location?.latitude ?? null,
          longitude: location?.longitude ?? null,
          accuracy: location?.accuracy ?? null,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        scanTokenRef.current = data.scanToken;
        scanLogIdRef.current = data.scanLogId;
        setScanToken(data.scanToken);
        setScanLogId(data.scanLogId);
        storeScanSession(profile.slug, {
          scanToken: data.scanToken,
          scanLogId: data.scanLogId,
          geoPhase: locationSent ? "granted" : "skipped",
        });
      }
      setSosSent(true);
    } finally {
      setSosLoading(false);
    }
  }

  if (!mounted) {
    return <div className="min-h-dvh bg-crema" />;
  }

  return (
    <div className={`${t.page} overflow-x-hidden`}>
      <header
        className={`relative flex flex-col items-center rounded-b-3xl px-4 pb-2 text-white ${
          isLight ? "bg-violet-600" : "bg-violet-800"
        } ${profile.avatar_b64 ? "" : "pt-6"}`}
      >
        {profile.avatar_b64 && (
          <div className="h-[122px] w-[110px] overflow-hidden rounded-b-full border-[3px] border-t-0 border-crema">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`data:${profile.avatar_mime ?? "image/jpeg"};base64,${profile.avatar_b64}`}
              alt={profile.beneficiary_name}
              className="h-full w-full object-cover"
            />
          </div>
        )}
        <h1
          className={`font-titulo relative max-w-full break-words rounded-full bg-menta px-5 py-1 text-center text-2xl font-bold leading-tight text-petroleo ${
            profile.avatar_b64 ? "-mt-3.5" : "mb-3"
          }`}
        >
          {profile.beneficiary_name}
        </h1>
      </header>

      {previewMode && (
        <aside className={t.strip}>
          <strong className={t.stripStrong}>Vista previa del tutor</strong> — así
          ven quienes escanean el QR. No se registra escaneo ni alertas.
        </aside>
      )}

      <main className="relative space-y-2.5 px-3.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2.5">
        {!sessionReady && <p className={t.loading}>Cargando...</p>}

        {sessionReady && (
          <>
            {hasKeyInfo && (
              <section
                aria-labelledby="key-info-heading"
                className={`overflow-hidden rounded-2xl border-[2.5px] border-red-700 ${
                  isLight ? "bg-white text-neutral-900" : "bg-neutral-900 text-white"
                }`}
              >
                <h2
                  id="key-info-heading"
                  className="font-titulo flex items-center gap-2 bg-red-700 px-3.5 py-2 text-xl font-bold leading-none text-white"
                >
                  <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden />
                  {keyTitle}
                </h2>
                <div className="space-y-1 break-words px-3.5 py-2.5 text-base leading-snug">
                  {instructions && <p className="whitespace-pre-wrap">{instructions}</p>}
                  {allergies && (
                    <p>
                      <strong>{typeConfig.allergiesLabel}:</strong>{" "}
                      {parseAllergies(allergies).join(", ") || allergies}
                    </p>
                  )}
                  {medicalNotes && (
                    <p className="whitespace-pre-wrap">
                      <strong>Condiciones / medicación:</strong> {medicalNotes}
                    </p>
                  )}
                  {bloodType && (
                    <p>
                      <strong>Grupo sanguíneo:</strong> {bloodType}
                    </p>
                  )}
                </div>
              </section>
            )}

            <section aria-label="Contactos de emergencia">
              <ContactActions
                profile={profile}
                alertType="scan"
                latitude={coords?.latitude}
                longitude={coords?.longitude}
                scanLogId={scanLogId}
                variant="emergency"
                isLight={isLight}
              />
            </section>

            {!previewMode && !isObjectProfile && (
              <section aria-label="Ubicación" className="space-y-1.5">
                {locationShared && !poorLocation ? (
                  <p
                    role="status"
                    className={`flex items-center justify-center gap-2 rounded-full border px-4 py-3 text-sm font-semibold ${
                      isLight ? "border-green-300 bg-green-50 text-green-800" : "border-green-500/40 bg-green-950/50 text-green-300"
                    }`}
                  >
                    <MapPin className="h-5 w-5 shrink-0" aria-hidden />
                    Ubicación compartida con la familia
                    {coords?.accuracy != null && ` (${describeAccuracy(coords.accuracy)})`}
                  </p>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={geoPhase === "loading"}
                      onClick={handleShareLocation}
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-petroleo bg-menta px-4 text-base font-semibold text-petroleo active:scale-[0.98] disabled:opacity-60"
                    >
                      <MapPin className="h-5 w-5 shrink-0" aria-hidden />
                      {geoPhase === "loading"
                        ? "Obteniendo GPS..."
                        : poorLocation
                          ? "Enviar de nuevo"
                          : "Enviar mi ubicación"}
                    </button>
                    {(poorLocation || geoPhase === "denied") && (
                      <p role="alert" className="px-2 text-center text-sm">
                        {poorLocation
                          ? `La enviamos, pero tu teléfono la dio con un margen de ${describeAccuracy(coords!.accuracy!)}. Activá el GPS y la «ubicación precisa» para este navegador, y volvé a intentar.`
                          : "No pudimos enviar tu ubicación a la familia. Revisá el permiso de ubicación e intentá de nuevo."}
                      </p>
                    )}
                  </>
                )}
              </section>
            )}

            {isObjectProfile && !previewMode && (
              <section
                aria-labelledby="save-location-heading"
                className={t.card}
              >
                <div className="p-5">
                  <div className="flex items-start gap-3">
                    <span className={t.iconWrapGreen}>
                      <MapPin className="h-5 w-5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 id="save-location-heading" className={t.cardTitle}>
                        Guardar ubicación
                      </h2>
                      <p className={t.cardSubtitle}>
                        Marcá dónde dejaste {profile.beneficiary_name}. Podés
                        escanear de nuevo cada vez que lo muevas.
                      </p>
                    </div>
                  </div>

                  {objectSavePhase === "success" && (
                    <p
                      className={`mt-4 rounded-xl px-4 py-3 text-sm font-semibold ${
                        isLight
                          ? "bg-green-50 text-green-800"
                          : "bg-green-950/50 text-green-200"
                      }`}
                      role="status"
                    >
                      Ubicación guardada. La familia la ve en Actividad y en tu
                      panel de SOSme.
                    </p>
                  )}

                  {objectSavePhase === "error" && objectSaveError && (
                    <p
                      className={`mt-4 rounded-xl px-4 py-3 text-sm ${
                        isLight
                          ? "bg-amber-50 text-amber-900"
                          : "bg-amber-950/40 text-amber-100"
                      }`}
                      role="alert"
                    >
                      {objectSaveError}
                    </p>
                  )}

                  <Button
                    type="button"
                    size="xl"
                    disabled={objectSavePhase === "loading"}
                    onClick={handleSaveLocation}
                    className="mt-4 w-full gap-2 bg-sky-500 py-5 text-lg font-black tracking-wide text-white hover:bg-sky-400"
                  >
                    <MapPin className="h-6 w-6" aria-hidden />
                    {objectSavePhase === "loading"
                      ? "Guardando..."
                      : "GUARDAR UBICACIÓN"}
                  </Button>
                </div>
              </section>
            )}

            {scanLogId && scanToken && !previewMode && (
              <section
                aria-labelledby="chat-heading"
                className={`rounded-2xl p-3 ${isLight ? "bg-celeste" : "bg-neutral-900"}`}
              >
                <h2
                  id="chat-heading"
                  className="font-titulo flex items-center gap-2 text-xl font-bold leading-none"
                >
                  <MessageCircle className="h-5 w-5 shrink-0" aria-hidden />
                  Chat con la familia
                </h2>
                <p className="mb-2 mt-1 text-xs">
                  {sessionRestored
                    ? "Retomaste la conversación anterior en este dispositivo."
                    : "Escribiles desde acá, sin usar tu número."}
                </p>
                <ScanMessageThread
                  scanLogId={scanLogId}
                  scanToken={scanToken}
                  mode="public"
                  dark={!isLight}
                  compact
                  afterMessages={
                    <ScannerPushPrompt
                      scanToken={scanToken}
                      scanLogId={scanLogId}
                      dark={!isLight}
                    />
                  }
                />
              </section>
            )}

            {petSummary && (
              <section aria-labelledby="about-heading" className={`rounded-2xl border px-3 py-2.5 ${isLight ? "border-celeste bg-white" : "border-neutral-800 bg-neutral-900/80"}`}>
                <h2 id="about-heading" className="font-titulo text-xl font-bold leading-none">
                  Sobre {profile.beneficiary_name}
                </h2>
                <p className="mt-1 text-sm">{petSummary}</p>
              </section>
            )}
          </>
        )}

        {!previewMode && (
          <div className="space-y-2">
            <Button
              type="button"
              variant="danger"
              size="xl"
              disabled={sosLoading || sosSent}
              onClick={handleSos}
              className="w-full gap-2 whitespace-normal !rounded-full px-4 py-4 text-lg leading-tight"
            >
              <AlertTriangle className="h-6 w-6 shrink-0" aria-hidden />
              {sosSent
                ? "Alerta enviada a la familia"
                : sosLoading
                  ? "Enviando alerta..."
                  : "NECESITO AYUDA / SOS"}
            </Button>
            <p className="text-center text-xs">
              {showOfficialEmergency ? (
                "Abajo tenés los números oficiales. Llamá al 911 si la situación es grave."
              ) : (
                <>
                  En una emergencia grave llamá al <strong>911</strong>.
                </>
              )}
            </p>
          </div>
        )}

        {showOfficialEmergency && !previewMode && (
          <OfficialEmergencyNumbers isLight={isLight} />
        )}

        {sessionReady && healthInsurance && (
          <section aria-labelledby="health-insurance-heading" className={`rounded-2xl border px-3 py-2.5 ${isLight ? "border-celeste bg-white" : "border-neutral-800 bg-neutral-900/80"}`}>
            <h2 id="health-insurance-heading" className="font-titulo text-xl font-bold leading-none">
              {typeConfig.healthInsuranceLabel}
            </h2>
            <p className="mt-1 break-words text-sm">{healthInsurance}</p>
          </section>
        )}

        <div className="flex items-center justify-between gap-3 pt-2">
          <p className="text-xs">
            {!previewMode && (
              <Link href="/aviso-escaneadores-publicos" className={t.stripLink}>
                Qué datos se registran
              </Link>
            )}
          </p>
          <PublicThemeToggle isLight={isLight} onToggle={toggle} />
        </div>
        <p className={t.footerBrand}>{typeConfig.publicHeader} · SOSme</p>
      </main>
    </div>
  );
}
