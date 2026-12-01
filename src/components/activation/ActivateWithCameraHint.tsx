import { Camera, QrCode, Smartphone } from "lucide-react";

type ActivateWithCameraHintProps = {
  variant: "public" | "loggedIn";
};

const STEPS = {
  public: [
    "Abrí la cámara de este celular. No hace falta una app.",
    "Apuntá al QR del collar, chapita o sticker.",
    "Entrá al enlace. Si ya tenés cuenta, iniciá sesión. Si ya cargaste el perfil, vas a poder vincularlo a este producto — no hace falta crear otro.",
  ],
  loggedIn: [
    "Abrí la cámara de este celular. No hace falta una app.",
    "Apuntá al QR del collar, chapita o sticker.",
    "Entrá al enlace. Si ya tenés un perfil (por ejemplo tu mascota), vas a poder vincularlo en lugar de crear otro.",
  ],
} as const;

export function ActivateWithCameraHint({ variant }: ActivateWithCameraHintProps) {
  const steps = STEPS[variant];

  return (
    <div className="text-center sm:text-left">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/30 sm:mx-0">
        <Camera className="h-7 w-7" aria-hidden />
      </div>
      <h2 className="mt-5 text-xl font-black tracking-tight text-neutral-900 sm:text-2xl">
        Escaneá el QR con la cámara del celular
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-neutral-600 sm:mx-0 sm:text-base">
        El QR del producto abre SOSme solo. Usá la cámara nativa del teléfono, no
        una app aparte.
      </p>

      <ol className="mt-8 space-y-3 text-left">
        {steps.map((step, index) => (
          <li
            key={step}
            className="flex gap-3 rounded-2xl border border-violet-100/90 bg-white px-4 py-3.5 shadow-sm"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-sm font-black text-white shadow-md">
              {index + 1}
            </span>
            <span className="min-w-0 flex-1 pt-0.5 text-sm leading-relaxed text-neutral-800 sm:text-base">
              {step}
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-teal-200/70 bg-teal-50/50 px-4 py-3.5 text-left">
        <Smartphone
          className="mt-0.5 h-5 w-5 shrink-0 text-teal-700"
          aria-hidden
        />
        <p className="text-sm leading-relaxed text-teal-950">
          En iPhone usá la app Cámara. En Android, la cámara o Google Lens.
        </p>
      </div>

      <p className="mt-5 flex items-center justify-center gap-2 text-xs font-medium text-neutral-500 sm:justify-start">
        <QrCode className="h-3.5 w-3.5" aria-hidden />
        Un QR = un producto. No se crea un código paralelo.
      </p>
    </div>
  );
}