import Link from "next/link";
import type { Metadata } from "next";
import { ActivarMarketingLayout } from "@/components/activation/ActivarMarketingLayout";
import { ActivateWithCameraHint } from "@/components/activation/ActivateWithCameraHint";
import { botonContorno, botonPrimario, eyebrow, lead, wrap } from "@/components/landing/ui";
import { getSession } from "@/lib/auth/session";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: "Activar producto",
  description:
    "Escaneá el QR de tu collar, chapita o sticker con la cámara del celular y vinculalo a tu cuenta SOSme.",
};

export default async function ActivarIndexPage() {
  const session = await getSession();

  return (
    <ActivarMarketingLayout>
      <section className={cn(wrap, "grid items-start gap-8 pb-16 pt-9 lg:grid-cols-[1fr_540px] lg:gap-16 lg:pb-24 lg:pt-20")}>
        <div className="text-center lg:text-left">
          <p className={cn(eyebrow, "text-violeta")}>Activar producto</p>
          <h1 className="titulo-marca mt-4 text-[clamp(48px,6vw,84px)]">
            Vinculá tu <span className="subrayado-marca">QR SOSme</span>
          </h1>
          <p className={cn(lead, "mx-auto mt-5 lg:mx-0")}>
            Si ya compraste un collar, chapita o credencial, el código impreso es el
            que activás una sola vez. Después queda como tu QR de emergencia.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
            {session ? (
              <Link href="/dashboard" className={botonPrimario}>
                Ir al panel →
              </Link>
            ) : (
              <>
                <Link href={`/login?redirect=${encodeURIComponent("/activar")}`} className={botonPrimario}>
                  Ya tengo cuenta
                </Link>
                <Link href={`/register?redirect=${encodeURIComponent("/activar")}`} className={botonContorno}>
                  Crear cuenta
                </Link>
              </>
            )}
          </div>

          <p className="mt-6 text-[15px]">
            ¿Todavía no tenés producto?{" "}
            <Link href="/#catalogo" className="font-medium text-violeta underline-offset-4 hover:underline">
              Ver tienda
            </Link>
          </p>
        </div>

        <div className="rounded-[28px] bg-celeste p-5 sm:p-8">
          <ActivateWithCameraHint variant={session ? "loggedIn" : "public"} />
        </div>
      </section>
    </ActivarMarketingLayout>
  );
}
