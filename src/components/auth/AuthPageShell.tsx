import Link from "next/link";
import { Bell, QrCode, Shield } from "lucide-react";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthNavbar } from "@/components/auth/AuthNavbar";
import { BrandPage } from "@/components/landing/BrandPage";
import { eyebrow, lead, wrap } from "@/components/landing/ui";
import { cn } from "@/lib/utils/cn";
import { withRedirect } from "@/lib/utils/safe-redirect";

type AuthPageShellProps = {
  mode: "login" | "register";
  error?: string | null;
  redirectTo?: string | null;
};

const FEATURES = [
  { icon: QrCode, text: "Gestioná tus perfiles QR" },
  { icon: Bell, text: "Revisá alertas y escaneos" },
  { icon: Shield, text: "Descargá e imprimí tus códigos" },
] as const;

const COPY = {
  login: {
    eyebrow: "Bienvenido de nuevo",
    title: "Ingresá a tu",
    highlight: "panel SOSme",
    lead: "Accedé con Google o tu email para ver alertas, editar perfiles y descargar tus QR.",
    switchText: "¿No tenés cuenta?",
    switchLabel: "Creá una",
    switchHref: "/register",
  },
  register: {
    eyebrow: "Empezá ahora",
    title: "Creá tu cuenta",
    highlight: "SOSme",
    lead: "1 perfil QR incluido · Sin tarjeta de crédito",
    switchText: "¿Ya tenés cuenta?",
    switchLabel: "Iniciá sesión",
    switchHref: "/login",
  },
} as const;

export function AuthPageShell({ mode, error, redirectTo }: AuthPageShellProps) {
  const copy = COPY[mode];

  return (
    <BrandPage nav={<AuthNavbar redirectTo={redirectTo} />}>
      <section className={cn(wrap, "grid items-start gap-8 pb-16 pt-9 lg:grid-cols-[1fr_480px] lg:gap-16 lg:pb-24 lg:pt-20")}>
        <div className="mx-auto w-full max-w-[480px] text-center lg:max-w-none lg:text-left">
          <p className={cn(eyebrow, "text-violeta")}>{copy.eyebrow}</p>
          <h1 className="titulo-marca mt-4 text-[clamp(44px,6vw,80px)]">
            {copy.title} <span className="subrayado-marca">{copy.highlight}</span>
          </h1>
          <p className={cn(lead, "mx-auto mt-5 lg:mx-0")}>{copy.lead}</p>
          {mode === "login" && (
            <ul className="mt-8 hidden flex-col gap-3 lg:flex">
              {FEATURES.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-[17px]">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-celeste">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mx-auto w-full max-w-[480px]">
          <div className="rounded-[28px] border border-petroleo/10 bg-white p-5 shadow-[0_18px_40px_rgba(33,80,90,.10)] sm:p-8">
            <AuthForm mode={mode} initialError={error} redirectTo={redirectTo} />
          </div>
          <p className="mt-6 text-center text-[15px]">
            {copy.switchText}{" "}
            <Link href={withRedirect(copy.switchHref, redirectTo)} className="font-medium text-violeta underline-offset-4 hover:underline">
              {copy.switchLabel}
            </Link>
          </p>
        </div>
      </section>
    </BrandPage>
  );
}
