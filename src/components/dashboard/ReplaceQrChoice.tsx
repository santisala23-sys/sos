"use client";

import type { ProfileProduct } from "@/lib/db/queries-activation";

export type QrChoice = { replacing: boolean; chosen: string };

export const ADD_QR: QrChoice = { replacing: false, chosen: "" };

/** El QR que se da de baja. Con uno solo no hay nada que elegir; con varios, se elige a mano. */
export function replacedProduct(products: ProfileProduct[], choice: QrChoice) {
  if (!choice.replacing) return undefined;
  return products.length === 1 ? products[0] : products.find((product) => product.id === choice.chosen);
}

function Option({
  name,
  checked,
  onSelect,
  children,
}: {
  name: string;
  checked: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <label
      className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-base text-neutral-900 ${
        checked ? "border-violet-500 bg-violet-50" : "border-neutral-300 bg-white"
      }`}
    >
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="h-5 w-5 shrink-0 accent-violet-600" />
      <span>{children}</span>
    </label>
  );
}

/** Agregar el QR nuevo o reemplazar uno anterior, con el aviso de lo que deja de funcionar. */
export function ReplaceQrChoice({
  products,
  choice,
  onChange,
}: {
  products: ProfileProduct[];
  choice: QrChoice;
  onChange: (choice: QrChoice) => void;
}) {
  if (products.length === 0) return null;
  const old = replacedProduct(products, choice);
  const single = products.length === 1;

  return (
    <div className="space-y-4">
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-bold text-neutral-800">¿Qué querés hacer?</legend>
        <Option name="qr-action" checked={!choice.replacing} onSelect={() => onChange(ADD_QR)}>
          Agregarlo y conservar {single ? "el que ya tengo" : "los que ya tengo"}
        </Option>
        <Option name="qr-action" checked={choice.replacing} onSelect={() => onChange({ ...choice, replacing: true })}>
          {single ? `Reemplazar mi QR anterior (${products[0].activation_code})` : "Reemplazar un QR anterior"}
        </Option>
      </fieldset>

      {choice.replacing && !single && (
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-bold text-neutral-800">¿Cuál reemplazás?</legend>
          {products.map((product) => (
            <Option
              key={product.id}
              name="qr-replaced"
              checked={choice.chosen === product.id}
              onSelect={() => onChange({ replacing: true, chosen: product.id })}
            >
              <span className="font-mono tracking-wider">{product.activation_code}</span>
            </Option>
          ))}
        </fieldset>
      )}

      {old && (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          El QR <strong>{old.activation_code}</strong> va a dejar de abrir este perfil y no se puede volver a activar.
          Los QR que hayas descargado o impreso desde «Ver y descargar QR» siguen funcionando.
        </p>
      )}
    </div>
  );
}
