import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type VetSocialProofBannerProps = {
  className?: string;
};

/** Acceso a la libreta veterinaria — hero home. */
export function VetSocialProofBanner({ className }: VetSocialProofBannerProps) {
  return (
    <Link
      href="#libreta-sanitaria"
      className={cn(
        "group mt-3 inline-flex max-w-full items-center gap-2.5 rounded-full border border-violet-200/90 bg-violet-50/90 py-2 pl-2 pr-4 text-[14px] leading-snug text-petroleo shadow-sm transition-colors hover:border-violet-300 hover:bg-violet-50",
        className,
      )}
    >
      <span
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white"
        aria-hidden
      >
        <ShieldCheck className="h-4 w-4" strokeWidth={2.25} />
      </span>
      <span>
        <strong className="font-semibold text-violet-800">Tu veterinaria</strong>
        {" puede cargar vacunas y visitas en SOSme"}
      </span>
    </Link>
  );
}