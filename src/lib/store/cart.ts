"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { MAX_ITEM_QUANTITY } from "@/lib/store/checkout";

/** Carrito guardado en el navegador, para que siga al pasar a la página de compra. */
export type Cart = Record<string, number>;

const KEY = "sosme-carrito";
const EMPTY = "{}";
const listeners = new Set<() => void>();
let memory = EMPTY;

function read(): string {
  try {
    return window.localStorage.getItem(KEY) ?? EMPTY;
  } catch {
    return memory;
  }
}

function write(cart: Cart) {
  memory = JSON.stringify(cart);
  try {
    window.localStorage.setItem(KEY, memory);
  } catch {
    // Sin almacenamiento (modo privado): el carrito dura lo que la pestaña.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function parse(raw: string): Cart {
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(data ?? {}).filter(
        (entry): entry is [string, number] =>
          Number.isInteger(entry[1]) && (entry[1] as number) > 0,
      ),
    );
  } catch {
    return {};
  }
}

export function useCart() {
  const raw = useSyncExternalStore(subscribe, read, () => EMPTY);
  const cart = useMemo(() => parse(raw), [raw]);
  /** Falso en el servidor y hasta leer el carrito guardado. */
  const ready = useSyncExternalStore(subscribe, () => true, () => false);

  const setQty = useCallback((productId: string, qty: number) => {
    const next = parse(read());
    if (qty <= 0) delete next[productId];
    else next[productId] = Math.min(qty, MAX_ITEM_QUANTITY);
    write(next);
  }, []);

  const add = useCallback(
    (productId: string) => setQty(productId, (parse(read())[productId] ?? 0) + 1),
    [setQty],
  );

  const clear = useCallback(() => write({}), []);

  return { cart, ready, add, setQty, clear };
}
