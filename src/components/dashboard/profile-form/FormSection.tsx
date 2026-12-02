import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const TONES = {
  violet: "bg-violet-600 text-white",
  red: "bg-red-600 text-white",
  rose: "bg-rose-100 text-rose-700",
} as const;

type FormSectionProps = {
  icon: LucideIcon;
  title: string;
  /** Para qué sirve el dato. */
  description: string;
  optional?: boolean;
  tone?: keyof typeof TONES;
  children: React.ReactNode;
};

export function FormSection({
  icon: Icon,
  title,
  description,
  optional = false,
  tone = "violet",
  children,
}: FormSectionProps) {
  return (
    <section className="min-w-0 rounded-2xl border border-neutral-200 bg-neutral-50/60 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
            TONES[tone],
          )}
        >
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h3 className="text-base font-black leading-tight text-neutral-900">
            {title}
            {optional && (
              <span className="ml-1.5 text-xs font-semibold text-neutral-500">(opcional)</span>
            )}
          </h3>
          <p className="mt-1 text-sm leading-snug text-neutral-600">{description}</p>
        </div>
      </div>
      <div className="mt-4 flex min-w-0 flex-col gap-4">{children}</div>
    </section>
  );
}

export const fieldClass =
  "box-border min-w-0 w-full max-w-full rounded-lg border border-neutral-300 bg-white px-4 py-3 text-base transition-colors focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-200";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-sm font-semibold text-neutral-800">{label}</span>
      {children}
      {hint && <span className="text-xs leading-snug text-neutral-500">{hint}</span>}
    </label>
  );
}
