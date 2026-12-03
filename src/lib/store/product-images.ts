/**
 * Imágenes del catálogo (tienda en home):
 *
 * 1. Archivos en `public/images/products/` (jpg/png).
 * 2. Mapeo por slug en `STORE_PRODUCT_IMAGES_BY_SLUG` (una foto) o
 *    `STORE_PRODUCT_GALLERY_BY_SLUG` (varias fotos en la card).
 * 3. Con base de datos: campo `image_url` del producto (admin tienda) o migraciones
 *    en `db/migrations/` (p. ej. 039_collar_qr_hueso_patita.sql).
 * 4. Sin DB / demo local: `src/lib/store/catalog-fallback.ts` (`image_url` por producto).
 *
 * Slugs actuales collares: `collar-qr-hueso`, `collar-qr-patita`.
 */
import type { StoreProductType } from "@/lib/store/product-types";
import { normalizeGalleryUrls } from "@/lib/store/gallery-urls";

export const STORE_PRODUCT_IMAGES_BY_SLUG: Record<string, string> = {
  "collar-qr-hueso": "/images/products/collar-qr-hueso.jpg",
  "collar-qr-patita": "/images/products/collar-qr-patita.jpg",
  "chapita-qr-mascotas": "/images/products/chapita-qr-mascotas-qr.jpg",
  "collar-qr": "/images/products/collar-qr.png",
  "colgante-qr": "/images/products/colgante-qr-lanyard.jpg",
  "iman-qr": "/images/products/iman-qr.png",
  "credencial-plastificada": "/images/products/tarjeta-credencial-qr-tarjeta.jpg",
  "tarjeta-credencial-qr": "/images/products/tarjeta-credencial-qr-tarjeta.jpg",
  "sticker-qr": "/images/products/sticker-qr-casco.jpg",
};

/** Slug → multiple images (carousel). Takes precedence over image_url. */
export const STORE_PRODUCT_GALLERY_BY_SLUG: Record<string, readonly string[]> = {
  "collar-qr-hueso": ["/images/products/collar-qr-hueso.jpg"],
  "collar-qr-patita": ["/images/products/collar-qr-patita.jpg"],
  "collar-con-qr-patita-celeste": [
    "/images/products/collar-patita-celeste-frente.jpg",
    "/images/products/collar-patita-celeste-qr.jpg",
  ],
  "collar-con-qr-patita-rosa": [
    "/images/products/collar-patita-rosa-frente.jpg",
    "/images/products/collar-patita-rosa-qr.jpg",
  ],
  "collar-con-qr-hueso-violeta": [
    "/images/products/collar-hueso-violeta-frente.jpg",
    "/images/products/collar-hueso-violeta-qr.jpg",
  ],
  "chapita-qr-mascotas": [
    "/images/products/chapita-qr-mascotas-qr.jpg",
    "/images/products/chapita-qr-mascotas-front.jpg",
  ],
  "collar-qr": [
    "/images/landing/hero-golden-retriever.jpg",
    "/images/landing/hero-golden-retriever-2.jpg",
  ],
  "tarjeta-credencial-qr": [
    "/images/products/tarjeta-credencial-qr-tarjeta.jpg",
    "/images/landing/use-case-personas-photo.png",
    "/images/products/tarjeta-credencial-qr-uso.jpg",
  ],
  "credencial-plastificada": [
    "/images/products/tarjeta-credencial-qr-tarjeta.jpg",
    "/images/landing/use-case-personas-photo.png",
    "/images/products/tarjeta-credencial-qr-uso.jpg",
  ],
  "sticker-qr": ["/images/products/sticker-qr-casco.jpg"],
};

export const STORE_PRODUCT_IMAGES_BY_TYPE: Record<
  Exclude<StoreProductType, "otro" | "combo">,
  string
> = {
  collar: "/images/products/collar-qr.png",
  colgante: "/images/products/colgante-qr-lanyard.jpg",
  iman: "/images/products/iman-qr.png",
  credencial: "/images/products/tarjeta-credencial-qr-tarjeta.jpg",
  sticker: "/images/products/sticker-qr-casco.jpg",
};

const STICKER_HELMET_IMAGE = "/images/products/sticker-qr-casco.jpg";

function isStickerProduct(product: { slug: string; product_type: string }) {
  return product.slug === "sticker-qr" || product.product_type === "sticker";
}

export function getStoreProductImage(product: {
  slug: string;
  product_type: string;
  image_url?: string | null;
}): string | null {
  if (isStickerProduct(product)) return STICKER_HELMET_IMAGE;

  const bySlug = STORE_PRODUCT_IMAGES_BY_SLUG[product.slug];
  if (bySlug) return bySlug;

  if (product.image_url?.trim()) {
    return product.image_url.trim();
  }

  const type = product.product_type as StoreProductType;
  if (type !== "otro" && type !== "combo" && STORE_PRODUCT_IMAGES_BY_TYPE[type]) {
    return STORE_PRODUCT_IMAGES_BY_TYPE[type];
  }

  return null;
}

export function getStoreProductImages(product: {
  slug: string;
  product_type: string;
  image_url?: string | null;
  gallery_urls?: unknown;
}): string[] {
  if (isStickerProduct(product)) return [STICKER_HELMET_IMAGE];

  const fromDb = normalizeGalleryUrls(product.gallery_urls);
  if (fromDb.length > 0) {
    return fromDb.filter(
      (url) =>
        !url.includes("sticker-qr-laptop") && !url.includes("use-case-valijas"),
    );
  }

  const gallery = STORE_PRODUCT_GALLERY_BY_SLUG[product.slug];
  if (gallery?.length) {
    return [...gallery];
  }

  const single = getStoreProductImage(product);
  return single ? [single] : [];
}
