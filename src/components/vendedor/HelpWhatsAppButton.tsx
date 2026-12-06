import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/utils/contact";

/** Siempre a mano: si algo no se entiende, se pide ayuda con un toque. */
export function HelpWhatsAppButton() {
  return (
    <a
      href={buildWhatsAppUrl("Hola SOSme, necesito ayuda con mi panel de vendedor")}
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-h-16 w-full items-center justify-center gap-3 rounded-full border-2 border-petroleo bg-white px-6 text-xl font-medium text-petroleo"
    >
      <MessageCircle className="h-7 w-7 shrink-0" aria-hidden />
      Pedir ayuda
    </a>
  );
}
