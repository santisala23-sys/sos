"use client";

import { useEffect, useId, useState } from "react";
import { MapPin } from "lucide-react";
import { campoTienda } from "@/components/store/StoreShell";
import { getGoogleMapsEmbedUrl } from "@/lib/alerts/send-alert";
import type { AddressSuggestion, AddressZone } from "@/lib/store/address-search";
import { cn } from "@/lib/utils/cn";

type Props = {
  zone: AddressZone;
  value: string;
  onChange: (value: string) => void;
};

/** Dirección de envío con sugerencias y mapa. Siempre se puede escribir a mano. */
export function AddressField({ zone, value, onChange }: Props) {
  const id = useId();
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [picked, setPicked] = useState<(AddressSuggestion & { zone: AddressZone }) | null>(null);
  const selected = picked && picked.label === value && picked.zone === zone ? picked : null;
  const expanded = open && !selected && suggestions.length > 0;

  useEffect(() => {
    if (!open || selected) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      if (value.trim().length < 4 || !/\d/.test(value)) {
        setSuggestions([]);
        return;
      }
      try {
        const res = await fetch("/api/store/addresses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ q: value, zone }),
          signal: controller.signal,
        });
        const data = await res.json().catch(() => ({}));
        setSuggestions(res.ok ? (data.suggestions ?? []) : []);
        setActive(-1);
      } catch {
        // Sin sugerencias: se puede seguir escribiendo.
      }
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, zone, open, selected]);

  function pick(suggestion: AddressSuggestion) {
    setPicked({ ...suggestion, zone });
    onChange(suggestion.label);
    setOpen(false);
    setSuggestions([]);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!expanded) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i < 0 && step < 0 ? suggestions.length - 1 : (i + step + suggestions.length) % suggestions.length));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      pick(suggestions[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">Dirección de envío</label>
      <div className="relative">
        <input
          id={id}
          required
          minLength={6}
          maxLength={220}
          role="combobox"
          aria-expanded={expanded}
          aria-controls={`${id}-list`}
          aria-activedescendant={expanded && active >= 0 ? `${id}-${active}` : undefined}
          aria-autocomplete="list"
          aria-describedby={`${id}-help`}
          autoComplete="off"
          placeholder={zone === "caba" ? "Calle y altura" : "Calle y altura, localidad"}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onBlur={() => setOpen(false)}
          onKeyDown={handleKeyDown}
          className={campoTienda}
        />
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="Direcciones sugeridas"
          className={cn("absolute z-20 mt-1 w-full overflow-hidden rounded-2xl border border-petroleo/15 bg-white shadow-lg", !expanded && "hidden")}
        >
          {suggestions.map((s, i) => (
            <li
              key={s.label}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              // mousedown llega antes que el blur del campo
              onMouseDown={(e) => {
                e.preventDefault();
                pick(s);
              }}
              onMouseEnter={() => setActive(i)}
              className={cn("flex cursor-pointer gap-2 px-4 py-3 text-sm", i === active && "bg-celeste")}
            >
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-violeta" aria-hidden />
              {s.label}
            </li>
          ))}
        </ul>
      </div>
      <p id={`${id}-help`} className="mt-1.5 text-xs font-light">
        {zone === "caba"
          ? "Escribí calle y altura y elegí la opción. Si no aparece, dejala escrita."
          : "Escribí calle, altura y localidad (por ejemplo: Mitre 500, Avellaneda). Si no aparece, dejala escrita con el código postal."}
      </p>
      {selected && (
        <iframe
          title={`Mapa de ${selected.label}`}
          src={
            selected.lat != null && selected.lon != null
              ? getGoogleMapsEmbedUrl(selected.lat, selected.lon)
              : `https://maps.google.com/maps?q=${encodeURIComponent(`${selected.label}, Argentina`)}&z=16&output=embed`
          }
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="mt-3 h-56 w-full rounded-2xl border border-petroleo/10"
        />
      )}
    </div>
  );
}
