import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  verifySessionToken,
} from "@/lib/auth/session";
import { isUserAdmin } from "@/lib/auth/admin";
import {
  checkEdgeRateLimit,
  edgeRateLimitResponse,
  getEdgeClientIp,
} from "@/lib/security/edge-rate-limit";
import { safeRedirectPath, withRedirect } from "@/lib/utils/safe-redirect";

function getPublicRateLimitPreset(pathname: string): "public" | "contact" | null {
  if (pathname === "/api/contact") return "contact";
  if (/^\/p\/[^/]+$/.test(pathname)) return "public";
  if (/^\/api\/p\/[^/]+/.test(pathname)) return "public";
  if (pathname.startsWith("/api/alerts/")) return "public";
  return null;
}

/** Rutas que cambian cosas y que una cuenta sin el mail verificado no debería usar. */
const NEEDS_VERIFIED_EMAIL = [/^\/api\/activar\//, /^\/api\/qr-profiles(\/|$)/, /^\/api\/push\/subscribe$/, /^\/api\/profile-share-invites(\/|$)/];
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // CSRF: un pedido que cambia datos y viene de otro sitio se rechaza. Sin Origin (servidores, cron, la Mac) pasa.
  if (pathname.startsWith("/api/") && !SAFE_METHODS.has(request.method)) {
    const origin = request.headers.get("origin");
    if (origin) {
      let sameSite = false;
      try {
        sameSite = new URL(origin).host === request.nextUrl.host;
      } catch {}
      if (!sameSite) {
        return NextResponse.json({ error: "Origen no permitido" }, { status: 403 });
      }
    }
  }

  const rateLimitPreset = getPublicRateLimitPreset(pathname);
  if (rateLimitPreset) {
    const ip = getEdgeClientIp(request);
    const rl = checkEdgeRateLimit(ip, rateLimitPreset, pathname);
    if (!rl.allowed) {
      return edgeRateLimitResponse(rl.retryAfterSec);
    }
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (
    pathname.startsWith("/api/") &&
    !SAFE_METHODS.has(request.method) &&
    session?.emailVerified === false &&
    NEEDS_VERIFIED_EMAIL.some((re) => re.test(pathname))
  ) {
    return NextResponse.json({ error: "Verificá tu email para continuar", code: "email_unverified" }, { status: 403 });
  }

  const isDashboard = pathname.startsWith("/dashboard");
  const isAdmin = pathname.startsWith("/admin");
  const isAuthPage =
    pathname === "/login" || pathname === "/register";
  const isPasswordRecoveryPage =
    pathname === "/recuperar-contrasena" ||
    pathname === "/restablecer-contrasena";
  const isVerifyPage = pathname === "/verificar";

  const needsVerification = !!session && session.emailVerified === false;
  const redirectParam = safeRedirectPath(request.nextUrl.searchParams.get("redirect"));

  if (isVerifyPage) {
    if (!session) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      return NextResponse.redirect(url);
    }
    if (!needsVerification) {
      return NextResponse.redirect(new URL(redirectParam ?? "/dashboard", request.url));
    }
    return NextResponse.next();
  }

  if ((isDashboard || isAdmin) && !session) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  if (
    needsVerification &&
    (isDashboard || isAdmin || (isAuthPage && !isPasswordRecoveryPage))
  ) {
    return NextResponse.redirect(
      new URL(withRedirect("/verificar", redirectParam), request.url),
    );
  }

  if (isAdmin && session) {
    const admin = await isUserAdmin(session.userId);
    if (!admin) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  if (isAuthPage && session && !isPasswordRecoveryPage) {
    return NextResponse.redirect(new URL(redirectParam ?? "/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/api/:path*",
    "/p/:slug",
    "/api/contact",
    "/api/p/:slug/:path*",
    "/api/alerts/:path*",
    "/dashboard/:path*",
    "/admin/:path*",
    "/login",
    "/register",
    "/verificar",
    "/recuperar-contrasena",
    "/restablecer-contrasena",
  ],
};
