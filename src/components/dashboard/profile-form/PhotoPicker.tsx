"use client";

import { useRef, useState } from "react";
import { Camera, type LucideIcon } from "lucide-react";
import { AvatarCropper } from "@/components/dashboard/AvatarCropper";

type PhotoPickerProps = {
  preview: string | null;
  fallbackIcon: LucideIcon;
  /** null = quitar la foto. */
  onChange: (dataUrl: string | null) => void;
  onError: (message: string | null) => void;
};

export function PhotoPicker({ preview, fallbackIcon: Icon, onChange, onError }: PhotoPickerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);

  function handleSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onError("La foto debe ser una imagen (JPG, PNG o WebP).");
      return;
    }
    onError(null);
    setCropFile(file);
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {cropFile && (
        <AvatarCropper
          file={cropFile}
          onCancel={() => setCropFile(null)}
          onConfirm={(dataUrl) => {
            onChange(dataUrl);
            setCropFile(null);
          }}
        />
      )}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="relative rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
        aria-label={preview ? "Cambiar foto" : "Agregar foto"}
      >
        <span className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-neutral-100 shadow-md ring-1 ring-neutral-200">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Foto de perfil" className="h-full w-full object-cover" />
          ) : (
            <Icon className="h-12 w-12 text-neutral-400" aria-hidden />
          )}
        </span>
        <span className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-violet-600 text-white shadow-md">
          <Camera className="h-4 w-4" aria-hidden />
        </span>
      </button>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="text-sm font-semibold text-violet-700 hover:underline"
        >
          {preview ? "Cambiar foto" : "Agregar foto"}
        </button>
        {preview && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-sm font-medium text-neutral-500 hover:text-red-600"
          >
            Quitar
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" onChange={handleSelect} className="hidden" />
    </div>
  );
}
