import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { notifyTutor } from "@/lib/alerts/notify-tutor";
import {
  findQrProfileById,
  findScanLogById,
  setScanLogAccuracy,
  updateScanLogLocation,
} from "@/lib/db/queries";
import {
  authorizeScannerFromToken,
  denyScanner,
} from "@/lib/security/scanner-auth";
import { getScanTokenFromRequest } from "@/lib/security/scan-token";
import { parseAccuracy, parseCoordinates } from "@/lib/utils/coordinates";

export const PATCH = withApi(
  { rateLimit: "alerts" },
  async (request, _ctx, meta) => {
    const scanToken = getScanTokenFromRequest(request);
    if (!scanToken) {
      return NextResponse.json({ error: "Token de sesión requerido" }, { status: 401 });
    }

    const access = await authorizeScannerFromToken(scanToken, meta.ipHash);
    if (!access) {
      return denyScanner(meta.ipHash, "location_no_access");
    }

    const body = await request.json();
    const coords = parseCoordinates(body?.latitude, body?.longitude);
    if (!coords) {
      return NextResponse.json(
        { error: "latitude y longitude válidos son requeridos" },
        { status: 400 },
      );
    }
    const { latitude, longitude } = coords;

    const result = await updateScanLogLocation(
      access.scanLogId,
      latitude,
      longitude,
    );
    if (!result) {
      return NextResponse.json(
        { error: "Registro de escaneo no encontrado" },
        { status: 404 },
      );
    }

    const accuracyM = parseAccuracy(body?.accuracy);
    await setScanLogAccuracy(access.scanLogId, accuracyM);

    const fullLog = await findScanLogById(access.scanLogId);
    const profile = await findQrProfileById(result.profile_id);
    if (!profile) {
      return NextResponse.json({ ok: true });
    }

    try {
      await notifyTutor({
        profileId: profile.id,
        type: "location",
        beneficiaryName: result.beneficiary_name,
        emergencyContactName: result.emergency_contact_name,
        emergencyContactPhone: result.emergency_contact_phone,
        scannedAt: result.scanned_at,
        scanLogId: access.scanLogId,
        latitude,
        longitude,
        locationApproximate: false,
        locationAccuracyM: accuracyM,
        scannerNote: fullLog?.scanner_note,
      });
    } catch (error) {
      console.error("[alerts/location] notifyTutor failed", error);
    }

    return NextResponse.json({ ok: true });
  },
);
