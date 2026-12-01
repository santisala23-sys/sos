import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Sparkles } from "lucide-react";
import { ActivarMarketingLayout } from "@/components/activation/ActivarMarketingLayout";
import { ActivateWithCameraHint } from "@/components/activation/ActivateWithCameraHint";
import { Button } from "@/components/ui/Button";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Activar producto",
  description:
    "Escaneá el QR de tu collar, chapita o sticker con la cámara del celular y vinculalo a tu cuenta SOSme.",
};

export default async function ActivarIndexPage() {
  const session = await getSession();

  return (
    <ActivarMarketingLayout>
      <section className="mx-auto max-w-[88rem] px-4 pb-20 pt-10 sm:px-6 sm:pb-24 sm:pt-14 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-violet-200/90 bg-white/90 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-violet-700 shadow-sm">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            Activar producto
          </p>
          <h1 className="mt-5 text-3xl font-black leading-[1.08] tracking-tight text-neutral-900 sm:text-4xl lg:text-[2.65rem]">
            Vinculá tu{" "}
            <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-700 bg-clip-text text-transparent">
              QR SOSme
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-neutral-600 sm:text-lg">
            Si ya compraste un collar, chapita o credencial, el código impreso
            es el que activás una sola vez. Después queda como tu QR de
            emergencia.
          </p>
        </div>

        <div className="mx-auto mt-10 max-w-xl">
          {session ? (
            <div className="mb-5 rounded-2xl border border-violet-200/90 bg-violet-50/80 px-4 py-3 text-center text-sm text-violet-950 sm:text-base">
              Sesión iniciada como{" "}
              <strong className="font-bold text-violet-900">
                {session.email}
              </strong>
            </div>
          ) : null}
          <div className="rounded-[2rem] border border-violet-100/90 bg-white/90 p-6 shadow-xl shadow-violet-500/10 ring-1 ring-black/[0.03] backdrop-blur-sm sm:p-8">
            <ActivateWithCameraHint variant={session ? "loggedIn" : "public"} />
          </div>

          <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:justify-center">
            {session ? (
              <Link href="/dashboard" className="sm:inline-flex">
                <Button size="md" className="w-full gap-2 rounded-2xl sm:w-auto">
                  Ir al panel
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </Link>
            ) : (
              <>
                <Link
                  href={`/login?redirect=${encodeURIComponent("/activar")}`}
                  className="sm:inline-flex"
                >
                  <Button size="md" className="w-full rounded-2xl sm:w-auto">
                    Ya tengo cuenta
                  </Button>
                </Link>
                <Link
                  href={`/register?redirect=${encodeURIComponent("/activar")}`}
                  className="sm:inline-flex"
                >
                  <Button
                    variant="ghost"
                    size="md"
                    className="w-full rounded-2xl border border-violet-200/90 bg-white/85 shadow-sm sm:w-auto"
                  >
                    Crear cuenta
                  </Button>
                </Link>
              </>
            )}
          </div>

          <p className="mt-8 text-center text-sm text-neutral-600">
            ¿Todavía no tenés producto?{" "}
            <Link
              href="/#catalogo"
              className="font-semibold text-violet-700 hover:text-violet-900 hover:underline"
            >
              Ver tienda
            </Link>
          </p>
        </div>
      </section>
    </ActivarMarketingLayout>
  );
}