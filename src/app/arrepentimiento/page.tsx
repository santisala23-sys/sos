import type { Metadata } from "next";
import { StoreShell } from "@/components/store/StoreShell";
import { WithdrawalForm } from "@/components/store/WithdrawalForm";

export const metadata: Metadata = {
  title: "Botón de arrepentimiento",
  description: "Cancelá una compra hecha en la web de SOSme dentro de los 10 días corridos.",
};

export default function ArrepentimientoPage() {
  return (
    <StoreShell title="Botón de arrepentimiento">
      <p className="mt-4 max-w-xl font-light leading-normal">
        Tenés 10 días corridos desde la compra o desde que recibís el producto para arrepentirte, sin tener que dar
        motivos. No hace falta crear una cuenta.
      </p>
      <WithdrawalForm />
    </StoreShell>
  );
}
