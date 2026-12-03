import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { AuthNavbar } from "@/components/auth/AuthNavbar";
import { BrandPage } from "@/components/landing/BrandPage";
import { TemaMarca } from "@/components/landing/TemaMarca";
import { eyebrow as eyebrowClass, wrap } from "@/components/landing/ui";
import { cn } from "@/lib/utils/cn";

type AuthRecoveryShellProps = {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
};

export function AuthRecoveryShell({
  icon: Icon,
  eyebrow,
  title,
  description,
  children,
  footer,
}: AuthRecoveryShellProps) {
  return (
    <BrandPage nav={<AuthNavbar />}>
      <TemaMarca>
        <section className={cn(wrap, "pb-16 pt-9 lg:pb-24 lg:pt-16")}>
          <div className="mx-auto w-full max-w-[480px]">
            <div className="mb-8 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-violeta text-crema">
                <Icon className="h-7 w-7" aria-hidden />
              </span>
              <p className={cn(eyebrowClass, "mt-5 text-violeta")}>{eyebrow}</p>
              <h1 className="mt-4">{title}</h1>
              <p className="mx-auto mt-4 max-w-sm font-light leading-relaxed">{description}</p>
            </div>

            <div className="rounded-[28px] border border-petroleo/10 bg-white p-5 shadow-[0_18px_40px_rgba(33,80,90,.10)] sm:p-8">
              {children}
            </div>

            {footer ?? (
              <p className="mt-6 text-center text-[15px]">
                <Link href="/login" className="font-medium text-violeta underline-offset-4 hover:underline">
                  Volver a iniciar sesión
                </Link>
              </p>
            )}
          </div>
        </section>
      </TemaMarca>
    </BrandPage>
  );
}
