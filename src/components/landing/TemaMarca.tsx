import { clash, pramukh } from "@/components/landing/fonts";
import { cn } from "@/lib/utils/cn";

/** Aplica la paleta y las tipografías de la marca a una pantalla (ver .tema-marca en globals.css). */
export function TemaMarca({ children }: { children: React.ReactNode }) {
  return (
    <div className={cn("tema-marca flex flex-1 flex-col", clash.variable, pramukh.variable)}>
      {children}
    </div>
  );
}
