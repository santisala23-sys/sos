import { KeyRound } from "lucide-react";

export default function SellerNoAccessPage() {
  return (
    <div className="mt-6 rounded-[28px] bg-white p-6 text-center">
      <KeyRound className="mx-auto h-14 w-14 text-violeta" aria-hidden />
      <h1 className="mt-4 text-3xl font-medium leading-tight">Este link ya no sirve</h1>
      <p className="mt-3 text-xl font-light leading-snug">
        Pedile a SOSme que te mande el link de nuevo. Tocá el botón de abajo.
      </p>
    </div>
  );
}
