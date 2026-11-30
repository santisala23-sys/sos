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
    <div>
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/30">
        <Camera className="h-8 w-8" aria-hidden />
      </div>
      <h2 className="mt-5 text-center text-xl font-black text-neutral-900 sm:text-2xl">
        Escaneá el QR con la cámara del celular
      </h2>
      <p className="mx-auto mt-2 max-w-md text-center text-sm leading-relaxed text-neutral-600 sm:text-base">
        El QR del producto abre SOSme solo. No uses otra cámara dentro de la
        web: la de tu teléfono ya lo lee.
      </p>

      <ol className="mt-8 space-y-3">
        {steps.map((step, index) => (
          <li
            key={step}
            className="flex gap-3 rounded-2xl border border-violet-100/80 bg-violet-50/40 px-4 py-3.5"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-sm font-black text-violet-700 shadow-sm ring-1 ring-violet-100">
              {index + 1}
            </span>
            <span className="pt-1 text-sm leading-relaxed text-neutral-800 sm:text-base">
              {step}
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/90 to-white px-4 py-3.5">
        <Smartphone
          className="mt-0.5 h-5 w-5 shrink-0 text-teal-700"
          aria-hidden
        />
        <p className="text-sm leading-relaxed text-teal-950">
          En iPhone usá la app Cámara. En Android, la cámara o Google Lens.
        </p>
      </div>

      <p className="mt-5 flex items-center justify-center gap-2 text-xs font-medium text-neutral-500">
        <QrCode className="h-3.5 w-3.5" aria-hidden />
        Un QR = un producto. No se crea un código paralelo.
      </p>
    </div>
  );
}