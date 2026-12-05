import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { notifyTutor } from "@/lib/alerts/notify-tutor";
import {
  createScanLog,
  findRecentScanLogForSosUpgrade,
  findQrProfileBySlug,
  findScanLogById,
  setScanLogAccuracy,
  upgradeScanLogToSos,
} from "@/lib/db/queries";
import { createScanToken, verifyScanToken } from "@/lib/security/scan-token";
import { parseAccuracy, parseCoordinates } from "@/lib/utils/coordinates";

export const POST = withApi(
  { rateLimit: "alerts" },
  async (request) => {
    const body = await request.json();
    const { slug, userAgent, scanToken: bodyScanToken } = body as {
      slug?: string;
      userAgent?: string;
      scanToken?: string;
    };
    const coords = parseCoordinates(body?.latitude, body?.longitude);
    const latitude = coords?.latitude ?? null;
    const longitude = coords?.longitude ?? null;

    if (!slug?.trim()) {
      return NextResponse.json({ error: "slug es requerido" }, { status: 400 });
    }

    const profile = await findQrProfileBySlug(slug.trim(), true);
    if (!profile) {
      return NextResponse.json(
        { error: "Perfil no encontrado o inactivo" },
        { status: 404 },
      );
    }

    const scanTokenRaw = bodyScanToken?.trim() || null;
    let sessionScanLogId: string | null = null;
    if (scanTokenRaw) {
      const payload = await verifyScanToken(scanTokenRaw);
      if (payload?.slug === profile.slug) {
        sessionScanLogId = payload.scanLogId;
      }
    }

    let scanLog: { id: string; scanned_at: string | Date; alert_type?: string } | null =
      null;

    if (sessionScanLogId) {
      const existing = await findScanLogById(sessionScanLogId);
      if (existing?.profile_id === profile.id && existing.alert_type === "sos") {
        scanLog = {
          id: existing.id,
          scanned_at: existing.scanned_at,
          alert_type: existing.alert_type,
        };
      } else {
        scanLog = await upgradeScanLogToSos({
          scanLogId: sessionScanLogId,
          profileId: profile.id,
          latitude,
          longitude,
          locationIsApproximate: false,
        });
      }
    }

    if (!scanLog) {
      const recent = await findRecentScanLogForSosUpgrade(profile.id);
      if (recent) {
        scanLog = await upgradeScanLogToSos({
          scanLogId: recent.id,
          profileId: profile.id,
          latitude,
          longitude,
          locationIsApproximate: false,
        });
      }
    }

    if (!scanLog) {
      scanLog = await createScanLog({
        profile_id: profile.id,
        user_agent: userAgent ?? null,
        alert_type: "sos",
        latitude,
        longitude,
      });
    }

    if (coords) {
      await setScanLogAccuracy(scanLog.id, parseAccuracy(body?.accuracy));
    }

    const scanToken = await createScanToken({
      scanLogId: scanLog.id,
      slug: profile.slug,
    });

    try {
      await notifyTutor({
        profileId: profile.id,
        type: "sos",
        beneficiaryName: profile.beneficiary_name,
        emergencyContactName: profile.emergency_contact_name,
        emergencyContactPhone: profile.emergency_contact_phone,
        scannedAt: String(scanLog.scanned_at),
        scanLogId: scanLog.id,
        latitude,
        longitude,
      });
    } catch (error) {
      console.error("[alerts/sos] notifyTutor failed", error);
    }

    return NextResponse.json({ scanLogId: scanLog.id, scanToken });
  },
);