import { getStoreProductImages } from "@/lib/store/product-images";
import { cn } from "@/lib/utils/cn";

type ProductImageSource = {
  slug: string;
  product_type: string;
  image_url?: string | null;
  gallery_urls?: unknown;
};

const SIZE_CLASS = {
  sm: "h-16 w-16",
  md: "h-14 w-14",
} as const;

/** Miniatura de catálogo: en combos muestra las fotos en franjas, como en la card. */
export function StoreProductThumbnail({
  product,
  size = "sm",
  className,
}: {
  product: ProductImageSource;
  size?: keyof typeof SIZE_CLASS;
  className?: string;
}) {
  const images = getStoreProductImages(product).slice(0, 3);
  const box = SIZE_CLASS[size];

  if (images.length === 0) {
    return <div className={cn(box, "shrink-0 rounded-xl bg-neutral-100", className)} aria-hidden />;
  }

  if (images.length === 1) {
    return (
      <div className={cn(box, "shrink-0 overflow-hidden rounded-xl bg-neutral-100", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[0]} alt="" className="h-full w-full object-cover" />
      </div>
    );
  }

  return (
    <div
      className={cn(box, "flex shrink-0 gap-px overflow-hidden rounded-xl bg-celeste/40", className)}
      aria-hidden
    >
      {images.map((src) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} src={src} alt="" className="h-full min-w-0 flex-1 object-cover" />
      ))}
    </div>
  );
}