import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import {
  buildGoogleAuthUrl,
  googleOAuthRedirectCookieOptions,
  googleOAuthStateCookieOptions,
  isGoogleAuthConfigured,
} from "@/lib/auth/google";
import { safeRedirectPath } from "@/lib/utils/safe-redirect";

export async function GET(request: Request) {
  if (!isGoogleAuthConfigured()) {
    return NextResponse.json(
      { error: "Google OAuth no está configurado en el servidor" },
      { status: 503 },
    );
  }

  const state = randomUUID();
  const cookieStore = await cookies();
  cookieStore.set(googleOAuthStateCookieOptions(state));
  const redirect = safeRedirectPath(new URL(request.url).searchParams.get("redirect"));
  cookieStore.set(googleOAuthRedirectCookieOptions(redirect));

  return NextResponse.redirect(buildGoogleAuthUrl(state));
}
