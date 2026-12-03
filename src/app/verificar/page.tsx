import type { Metadata } from "next";
import { MailCheck } from "lucide-react";
import { AuthRecoveryShell } from "@/components/auth/AuthRecoveryShell";
import { VerifyEmailView } from "@/components/auth/VerifyEmailView";

export const metadata: Metadata = {
  title: "Verificá tu email",
  description: "Confirmá tu correo para activar tu cuenta de SOSme.",
};

export const dynamic = "force-dynamic";

type VerifyEmailPageProps = {
  searchParams: Promise<{ redirect?: string }>;
};

export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const { redirect } = await searchParams;

  return (
    <AuthRecoveryShell
      icon={MailCheck}
      eyebrow="Último paso"
      title="Verificá tu email"
      description="Confirmá tu correo con el código que te enviamos para activar tu cuenta."
      footer={<></>}
    >
      <VerifyEmailView redirectTo={redirect ?? null} />
    </AuthRecoveryShell>
  );
}
