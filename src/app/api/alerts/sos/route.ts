import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { notifyTutor } from "@/lib/alerts/notify-tutor";
import {
  createScanLog,
  findQrProfileBySlug,
  setScanLogAccuracy,
} from "@/lib/db/queries";
import { createScanToken } from "@/lib/security/scan-token";
import { parseAccuracy, parseCoordinates } from "@/lib/utils/coordinates";

export const POST = withApi(
  { rateLimit: "alerts" },
  async (request) => {
    const body = await request.json();
    const { slug, userAgent } = body as {
      slug?: string;
      userAgent?: string;
    };
    // Una ubicación inválida no frena el SOS: la alerta sale sin mapa.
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

    const scanLog = await createScanLog({
      profile_id: profile.id,
      user_agent: userAgent ?? null,
      alert_type: "sos",
      latitude,
      longitude,
    });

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
        scannedAt: scanLog.scanned_at,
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
