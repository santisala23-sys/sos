import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Package, PawPrint, User } from "lucide-react";
import { ActivarMarketingLayout } from "@/components/activation/ActivarMarketingLayout";
import { ActivationClaimView } from "@/components/activation/ActivationClaimView";
import { getSession } from "@/lib/auth/session";
import {
  findActivationByCode,
  listUnlinkedProfilesForUser,
  toActivationPublicView,
} from "@/lib/db/queries-activation";
import { normalizeActivationCode } from "@/lib/activation/codes";
import { getActivationTypeCopy } from "@/lib/profile-types";

type ActivarPageProps = {
  params: Promise<{ code: string }>;
};

export async function generateMetadata({
  params,
}: ActivarPageProps): Promise<Metadata> {
  const { code } = await params;
  return {
    title: `Activar QR ${normalizeActivationCode(code)}`,
    description: "Activá tu código SOSme en el producto que compraste.",
  };
}

export default async function ActivarPage({ params }: ActivarPageProps) {
  const { code: rawCode } = await params;
  const code = normalizeActivationCode(rawCode);
  if (!code) notFound();

  const activationRow = await findActivationByCode(code);
  if (!activationRow) notFound();

  const session = await getSession();
  const activation = toActivationPublicView(activationRow, session?.userId);
  const redirectPath = `/activar/${code}`;
  const linkableProfiles =
    session && activation.status === "unclaimed"
      ? await listUnlinkedProfilesForUser(session.userId, activation.profileType)
      : [];
  const copy = getActivationTypeCopy(activation.profileType);
  const HeaderIcon =
    activation.profileType === "pet"
      ? PawPrint
      : activation.profileType === "object"
        ? Package
        : User;

  if (activation.status === "claimed" && activation.publicSlug) {
    redirect(`/p/${activation.publicSlug}`);
  }

  // En el celular, con sesión, el encabezado se compacta para llegar antes al formulario.
  const compactOnMobile = Boolean(session) && activation.profileType !== "object";

  return (
    <ActivarMarketingLayout>
      <section className="mx-auto max-w-[88rem] px-3 pb-20 pt-8 sm:px-6 sm:pb-24 sm:pt-14 lg:px-8">
        <div className="mx-auto max-w-xl">
          <div className="text-center">
            <div
              className={`mx-auto h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/25 ${compactOnMobile ? "hidden sm:flex" : "flex"}`}
            >
              <HeaderIcon className="h-7 w-7" aria-hidden />
            </div>
            <p
              className={`text-xs font-bold uppercase tracking-[0.18em] text-violet-600 ${compactOnMobile ? "sm:mt-5" : "mt-5"}`}
            >
              Activar código
            </p>
            <h1 className="mt-2 text-2xl font-black text-neutral-900 sm:text-3xl">
              {copy.title}
            </h1>
            {(activation.partnerName || activation.productLabel) && (
              <p className="mt-2 text-neutral-600">
                {activation.partnerName}
                {activation.productLabel ? ` · ${activation.productLabel}` : ""}
              </p>
            )}
            <p
              className={`mt-2 text-sm leading-relaxed text-neutral-600 ${compactOnMobile ? "hidden sm:block" : ""}`}
            >
              {copy.subtitle}
            </p>
            <p className="mt-2 inline-block rounded-full bg-neutral-100 px-3 py-1 font-mono text-xs text-neutral-600">
              {code}
            </p>
          </div>

          <div className="mt-6 rounded-[2rem] border border-violet-100/90 bg-white/90 p-2 shadow-xl shadow-violet-500/10 ring-1 ring-black/[0.03] sm:mt-8 sm:p-8">
            <ActivationClaimView
              code={code}
              activation={activation}
              isLoggedIn={Boolean(session)}
              redirectPath={redirectPath}
              linkableProfiles={linkableProfiles}
            />
          </div>

          <p className="mt-8 text-center text-sm text-neutral-600">
            <Link
              href="/activar"
              className="font-semibold text-violet-700 hover:text-violet-900 hover:underline"
            >
              ← Cómo escanear con la cámara
            </Link>
          </p>
        </div>
      </section>
    </ActivarMarketingLayout>
  );
}