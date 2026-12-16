import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import {
  findQrProfileAvatar,
  findScanLogForUser,
} from "@/lib/db/queries-profile-shares";

type RouteContext = { params: Promise<{ id: string }> };

/** Foto del perfil de un evento, con el mismo permiso que ver el evento. */
export async function GET(_request: Request, { params }: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await params;
  const log = await findScanLogForUser(id, session.userId);
  const avatar = log ? await findQrProfileAvatar(log.profile_id) : null;

  if (!avatar) {
    return NextResponse.json({ error: "Sin foto" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(Buffer.from(avatar.b64, "base64")), {
    headers: {
      "Content-Type": avatar.mime,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
