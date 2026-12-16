import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/with-api";
import { getSession } from "@/lib/auth/session";
import { notifyOtherTutors, notifyTutor } from "@/lib/alerts/notify-tutor";
import { notifyScanner } from "@/lib/alerts/notify-scanner";
import {
  addScanMessage,
  findUserAccountById,
  getScanLogContextForNotify,
  listScanMessageAuthors,
  listScanMessages,
  type ScanMessageMediaInput,
} from "@/lib/db/queries";
import { findScanLogForUser } from "@/lib/db/queries-profile-shares";
import { firstName } from "@/lib/utils/name";
import { getScanTokenFromRequest } from "@/lib/security/scan-token";
import {
  authorizeScannerAccess,
  authorizeScannerFromToken,
  denyScanner,
} from "@/lib/security/scanner-auth";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_MESSAGE_LENGTH = 2000;

type RouteContext = { params: Promise<{ id: string }> };

type MessageBody = {
  message?: string;
  slug?: string;
  media?: {
    type?: string;
    mime?: string;
    filename?: string;
    data?: string;
  };
};

async function resolveAccess(
  request: Request,
  scanLogId: string,
  slug: string | null,
  ipHash: string | null,
): Promise<"public" | "tutor" | null> {
  const token = getScanTokenFromRequest(request);
  if (token) {
    const scanner = await authorizeScannerFromToken(token, ipHash);
    if (scanner && scanner.scanLogId === scanLogId) return "public";
  }

  if (slug) {
    const scanner = await authorizeScannerAccess(request, scanLogId, slug);
    if (scanner) return "public";
  }

  const session = await getSession();
  if (session) {
    const log = await findScanLogForUser(scanLogId, session.userId);
    if (log) return "tutor";
  }

  if (slug) {
    await denyScanner(ipHash, "messages_slug_fallback_denied");
  }

  return null;
}

function parseMedia(
  media: MessageBody["media"],
): ScanMessageMediaInput | null {
  if (!media?.data?.trim() || !media.type) return null;
  if (media.type !== "image" && media.type !== "audio") {
    throw new Error("Tipo de media inválido");
  }
  const raw = media.data.trim();
  const comma = raw.indexOf(",");
  const base64Data =
    raw.startsWith("data:") && comma >= 0 ? raw.slice(comma + 1) : raw;
  return {
    type: media.type,
    mime: media.mime?.trim() || (media.type === "image" ? "image/jpeg" : "audio/webm"),
    filename: media.filename?.trim() || `${media.type}`,
    base64Data,
  };
}

function notifyPreview(
  text: string,
  media: ScanMessageMediaInput | null,
): string {
  const trimmed = text.trim();
  if (trimmed) return trimmed;
  if (media?.type === "image") return "Envió una foto";
  if (media?.type === "audio") return "Envió un audio";
  return "";
}

export const GET = withApi(
  { rateLimit: "api", rateLimitSuffix: "messages-read" },
  async (request, context, meta) => {
    const { id } = await (context.params as RouteContext["params"]);
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug");

    const access = await resolveAccess(request, id, slug, meta.ipHash);
    if (!access) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const messages = await listScanMessages(id);
    // Los nombres son solo para la familia: quien escaneó ve «Familia».
    if (access !== "tutor") return NextResponse.json({ messages });

    const userId = (await getSession())!.userId;
    const authors = new Map(
      (await listScanMessageAuthors(id)).map((a) => [
        a.id,
        a.user_id === userId ? "Vos" : (firstName(a.full_name) ?? "Co-tutor"),
      ]),
    );
    return NextResponse.json({
      messages: messages.map((m) => ({ ...m, author_name: authors.get(m.id) })),
    });
  },
);

export const POST = withApi(
  { rateLimit: "messages", rateLimitSuffix: "messages-send" },
  async (request, context, meta) => {
    const { id } = await (context.params as RouteContext["params"]);

    const body = (await request.json()) as MessageBody;
    const { message, slug } = body;

    let media: ScanMessageMediaInput | null = null;
    try {
      media = parseMedia(body.media);
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error instanceof Error ? error.message : "Media inválida",
        },
        { status: 400 },
      );
    }

    const text = message?.trim() ?? "";
    if (!text && !media) {
      return NextResponse.json(
        { error: "message o media es requerido" },
        { status: 400 },
      );
    }

    if (text.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { error: `Máximo ${MAX_MESSAGE_LENGTH} caracteres` },
        { status: 400 },
      );
    }

    const access = await resolveAccess(request, id, slug ?? null, meta.ipHash);
    if (!access) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const preview = notifyPreview(text, media);

    try {
      if (access === "public") {
        const created = await addScanMessage(id, "public", text, media);
        if (!created) {
          return NextResponse.json({ error: "Error al enviar" }, { status: 500 });
        }

        try {
          const ctx = await getScanLogContextForNotify(id);
          if (ctx) {
            await notifyTutor({
              profileId: ctx.profile_id,
              type: "message",
              beneficiaryName: ctx.beneficiary_name,
              emergencyContactName: ctx.emergency_contact_name,
              emergencyContactPhone: ctx.emergency_contact_phone,
              scannedAt: ctx.scanned_at,
              scanLogId: id,
              latitude: ctx.latitude,
              longitude: ctx.longitude,
              scannerNote: preview,
            });
          }
        } catch (notifyError) {
          console.error("[scan-messages POST] notify tutor:", notifyError);
        }

        return NextResponse.json({ message: created });
      }

      const userId = (await getSession())!.userId;
      const log = await findScanLogForUser(id, userId);
      if (!log) {
        return NextResponse.json({ error: "No autorizado" }, { status: 403 });
      }

      const created = await addScanMessage(id, "tutor", text, media, userId);
      if (!created) {
        return NextResponse.json({ error: "Error al enviar" }, { status: 500 });
      }

      try {
        await notifyScanner({
          scanLogId: id,
          slug: log.slug,
          body: preview,
        });
      } catch (notifyError) {
        console.error("[scan-messages POST] notify scanner:", notifyError);
      }

      try {
        const user = await findUserAccountById(userId);
        await notifyOtherTutors({
          profileId: log.profile_id,
          senderUserId: userId,
          senderName: firstName(user?.full_name),
          beneficiaryName: log.beneficiary_name,
          scanLogId: id,
          preview,
        });
      } catch (notifyError) {
        console.error("[scan-messages POST] notify other tutors:", notifyError);
      }

      return NextResponse.json({ message: created });
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "Error al enviar";
      console.error("[scan-messages POST]", error);
      return NextResponse.json({ error: msg }, { status: 400 });
    }
  },
);
