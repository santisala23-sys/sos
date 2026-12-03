"use client";

import { safeRedirectPath, withRedirect } from "@/lib/utils/safe-redirect";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GoogleSignInButton,
  startGoogleRegister,
} from "@/components/auth/GoogleSignInButton";
import {
  LegalAcceptanceModal,
  LegalCheckbox,
} from "@/components/auth/LegalAcceptanceModal";
import { botonPrimario } from "@/components/landing/ui";
import { cn } from "@/lib/utils/cn";

type AuthFormProps = {
  mode: "login" | "register";
  initialError?: string | null;
  redirectTo?: string | null;
};

export function AuthForm({ mode, initialError = null, redirectTo = null }: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [declaredEligible, setDeclaredEligible] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(false);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalHighlight, setLegalHighlight] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const isRegister = mode === "register";
  const registrationReady = acceptedTerms && declaredEligible;

  const inputClass =
    "w-full rounded-2xl border border-petroleo/20 bg-white px-4 py-3 text-base text-petroleo transition-colors placeholder:text-petroleo/40 focus:border-violeta focus:outline-none focus:ring-2 focus:ring-violeta/25";
  const submitClass = cn(botonPrimario, "w-full disabled:pointer-events-none disabled:opacity-50");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (isRegister) {
      if (!declaredEligible) {
        setError(
          "Tenés que confirmar que sos mayor de edad y que contás con legitimación para actuar como tutor responsable",
        );
        return;
      }
      if (!acceptedTerms) {
        setError("Tenés que aceptar los Términos y la Política de Privacidad para continuar");
        return;
      }
    }

    setLoading(true);

    const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
    const body = isRegister
      ? { email, password, fullName, acceptedTerms, declaredEligible }
      : { email, password };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Error al procesar la solicitud");
        return;
      }

      if (data.needsVerification) {
        router.push(withRedirect("/verificar", redirectTo));
        router.refresh();
        return;
      }

      router.push(safeRedirectPath(redirectTo) ?? "/dashboard");
      router.refresh();
    } catch {
      setError("Error de conexión. Probá de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  async function proceedWithGoogle() {
    setGoogleLoading(true);
    try {
      await startGoogleRegister(redirectTo);
    } catch {
      setGoogleLoading(false);
      setError("No se pudo iniciar sesión con Google. Probá de nuevo.");
    }
  }

  async function handleGoogleRegister() {
    if (googleLoading || loading) return;

    if (!registrationReady) {
      setLegalModalOpen(true);
      return;
    }

    await proceedWithGoogle();
  }

  async function handleLegalModalAccept() {
    setLegalModalOpen(false);
    setDeclaredEligible(true);
    setAcceptedTerms(true);
    setLegalHighlight(true);

    window.setTimeout(async () => {
      setLegalHighlight(false);
      await proceedWithGoogle();
    }, 550);
  }

  const googleEnabled = Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);

  if (!isRegister) {
    return (
      <div className="flex flex-col gap-3">
        {googleEnabled && (
          <GoogleSignInButton mode="login" disabled={loading} redirectTo={redirectTo} />
        )}

        {googleEnabled && (
          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-petroleo/15" />
            <span className="text-xs font-medium uppercase tracking-wide text-petroleo/50">
              o con email
            </span>
            <div className="h-px flex-1 bg-petroleo/15" />
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              autoComplete="email"
              placeholder="tu@email.com"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">Contraseña</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              autoComplete="current-password"
              placeholder="••••••••"
            />
          </label>

          <div className="flex justify-center pt-1">
            <Link
              href="/recuperar-contrasena"
              className="inline-flex items-center justify-center px-4 py-1.5 text-sm font-medium text-violeta underline-offset-4 hover:underline"
            >
              Olvidé mi contraseña
            </Link>
          </div>

          {error && (
            <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className={submitClass}
          >
            {loading ? "Procesando..." : "Iniciar sesión"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-3">
        {googleEnabled && (
          <GoogleSignInButton
            mode="register"
            disabled={loading || googleLoading}
            onRegisterClick={handleGoogleRegister}
          />
        )}

        {googleEnabled && (
          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-petroleo/15" />
            <span className="text-xs font-medium uppercase tracking-wide text-petroleo/50">
              o con email
            </span>
            <div className="h-px flex-1 bg-petroleo/15" />
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <p className="rounded-2xl bg-celeste px-4 py-2.5 text-sm">
            Incluye <strong>1 perfil QR</strong>.{" "}
            <Link href="/contacto" className="font-semibold underline-offset-2 hover:underline">
              Más perfiles
            </Link>
          </p>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">Nombre completo</span>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass}
              autoComplete="name"
              placeholder="Ej: María García"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              autoComplete="email"
              placeholder="tu@email.com"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">Contraseña</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              autoComplete="new-password"
              placeholder="Mín. 8 caracteres, letra y número"
            />
          </label>

          <fieldset
            className={`flex flex-col gap-2 rounded-2xl border bg-crema p-3 transition-all duration-500 ${
              legalHighlight
                ? "border-violeta shadow-md shadow-violeta/10"
                : "border-petroleo/15"
            }`}
          >
            <legend className="px-1 text-xs font-semibold">
              Confirmaciones finales
            </legend>

            <LegalCheckbox
              checked={declaredEligible}
              onChange={setDeclaredEligible}
              highlight={legalHighlight}
            >
              Declaro ser <strong>mayor de 18 años</strong> y contar con legitimación para usar
              SOSme como tutor responsable (titular, padre/madre/tutor legal, dueño o responsable
              del beneficiario al cargar datos de terceros, incluidos menores).
            </LegalCheckbox>

            <LegalCheckbox
              checked={acceptedTerms}
              onChange={setAcceptedTerms}
              highlight={legalHighlight}
            >
              Acepto los{" "}
              <Link href="/terminos" className="font-semibold text-violeta underline-offset-2 hover:underline" target="_blank">
                Términos y Condiciones
              </Link>{" "}
              y la{" "}
              <Link href="/privacidad" className="font-semibold text-violeta underline-offset-2 hover:underline" target="_blank">
                Política de Privacidad
              </Link>{" "}
              de SOSme.
            </LegalCheckbox>
          </fieldset>

          {error && (
            <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || googleLoading || !registrationReady}
            className={submitClass}
          >
            {loading ? "Procesando..." : "Crear cuenta"}
          </button>
        </form>
      </div>

      <LegalAcceptanceModal
        open={legalModalOpen}
        onAccept={handleLegalModalAccept}
        onCancel={() => setLegalModalOpen(false)}
      />
    </>
  );
}
