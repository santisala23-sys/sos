import { Sparkles } from "lucide-react";

type ProPlanPricingNoteProps = {
  className?: string;
  compact?: boolean;
};

export function ProPlanPricingNote({
  className = "",
  compact = false,
}: ProPlanPricingNoteProps) {
  return (
    <div
      className={`rounded-2xl border border-violet-200/80 bg-gradient-to-br from-violet-50/90 via-white to-indigo-50/40 px-5 py-5 shadow-sm sm:px-6 sm:py-6 ${className}`}
    >
      <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.16em] text-violet-700">
        <Sparkles className="h-4 w-4 shrink-0" aria-hidden />
        Plan Pro incluido
      </p>
      <p
        className={`mt-3 font-semibold text-neutral-900 ${compact ? "text-sm leading-relaxed" : "text-base leading-relaxed sm:text-lg"}`}
      >
        El <strong>primer año es gratis</strong> con chapita, credencial o
        llavero SOSme (libreta sanitaria en mascotas y hasta 4 tutores).
      </p>
      <p
        className={`mt-2 text-neutral-600 ${compact ? "text-sm leading-relaxed" : "text-sm leading-relaxed sm:text-base"}`}
      >
        Para renovar, el Plan Pro cuesta{" "}
        <strong className="text-neutral-800">lo mismo que el producto</strong>{" "}
        que compraste (misma credencial, chapita o llavero).
      </p>
    </div>
  );
}