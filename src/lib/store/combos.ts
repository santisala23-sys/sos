import type { StoreProductRow } from "@/lib/db/queries-store";

export function isCombo(product: Pick<StoreProductRow, "product_type">): boolean {
  return product.product_type === "combo";
}

export function activeCombos(products: StoreProductRow[]): StoreProductRow[] {
  return products.filter((p) => p.is_active && isCombo(p)).sort((a, b) => a.sort_order - b.sort_order);
}
