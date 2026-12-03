import { QrCode, Smartphone } from "lucide-react";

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
      <h2 className="titulo-marca text-[clamp(30px,3vw,40px)]">
        Escaneá el QR con la cámara del celular
      </h2>
      <p className="mt-3 font-light leading-relaxed">
        El QR del producto abre SOSme solo. Usá la cámara nativa del teléfono, no
        una app aparte.
      </p>

      <ol className="mt-6 space-y-3">
        {steps.map((step, index) => (
          <li key={step} className="flex gap-3.5 rounded-[20px] bg-white px-4 py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violeta font-semibold text-crema">
              {index + 1}
            </span>
            <span className="min-w-0 flex-1 pt-1.5 leading-snug">{step}</span>
          </li>
        ))}
      </ol>

      <div className="mt-4 flex items-start gap-3 rounded-[20px] bg-menta px-4 py-3.5">
        <Smartphone className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
        <p className="text-[15px] leading-relaxed">
          En iPhone usá la app Cámara. En Android, la cámara o Google Lens.
        </p>
      </div>

      <p className="mt-4 flex items-center gap-2 text-sm opacity-75">
        <QrCode className="h-4 w-4 shrink-0" aria-hidden />
        Un QR = un producto. No se crea un código paralelo.
      </p>
    </div>
  );
}
