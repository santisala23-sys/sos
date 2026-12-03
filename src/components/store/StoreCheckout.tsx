"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  ShoppingCart,
} from "lucide-react";
import type { StoreProductRow } from "@/lib/db/queries-store";
import {
  STORE_PRODUCT_TYPES,
  getStoreProductTypeLabel,
} from "@/lib/store/product-types";
import { getStoreProductImages } from "@/lib/store/product-images";
import { StoreProductPrice } from "@/components/store/StoreProductPrice";
import { isCombo } from "@/lib/store/combos";
import { qualifiesForFreeShipping } from "@/lib/store/shipping";
import { getStoreProPromoLabel } from "@/lib/store/pro-promo";
import {
  formatCentsAsPesos,
  formatStorePriceForOrder,
  resolveStoreProductPricing,
} from "@/lib/store/store-pricing";
import { StoreCartDrawer } from "@/components/store/StoreCartDrawer";
import { ProductImageCarousel } from "@/components/store/ProductImageCarousel";
import {
  buildStoreCartWhatsAppMessage,
  buildWhatsAppUrl,
} from "@/lib/utils/contact";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

type CartLine = Record<string, number>;

type StoreCheckoutProps = {
  products: StoreProductRow[];
  layout?: "carousel" | "grid" | "home";
  showActivateLink?: boolean;
};

const AUTO_ADVANCE_MS = 4800;
const CARD_GAP_PX = 24;
const LOOP_COPIES = 3;
const MIN_CARD_WIDTH_PX = 300;
const MAX_CARD_WIDTH_PX = 420;

function productIcon(type: string): string {
  return STORE_PRODUCT_TYPES.find((t) => t.value === type)?.icon ?? "📦";
}

type ProductCardProps = {
  product: StoreProductRow;
  qty: number;
  onAdd: () => void;
  onSetQty: (qty: number) => void;
  onOpenCart: () => void;
};

function ProductCard({
  product,
  qty,
  onAdd,
  onSetQty,
  onOpenCart,
}: ProductCardProps) {
  const images = getStoreProductImages(product);
  const variantLabel =
    product.slug === "collar-qr-hueso"
      ? "Diseño hueso"
      : product.slug === "collar-qr-patita"
        ? "Diseño patita"
        : getStoreProductTypeLabel(product.product_type);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-violet-100/80 bg-white/95 shadow-lg shadow-violet-500/10 ring-1 ring-black/[0.03] transition duration-300 hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-500/15">
      <div className="relative aspect-[5/6] overflow-hidden bg-neutral-100 sm:aspect-[4/5]">
        {images.length > 1 ? (
          <ProductImageCarousel images={images} alt={product.name} />
        ) : images.length === 1 ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={images[0]}
            alt={product.name}
            className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <span
            className="flex h-full w-full items-center justify-center text-4xl"
            aria-hidden
          >
            {productIcon(product.product_type)}
          </span>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-violet-800 shadow-sm backdrop-blur-sm">
          {variantLabel}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <h2 className="text-base font-bold leading-snug text-neutral-900 sm:text-lg">
          {product.name}
        </h2>
        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-neutral-600">
          {product.description}
        </p>

        <div className="mt-4 border-t border-violet-100/80 pt-4">
          <StoreProductPrice
            price_cents={product.price_cents}
            price_label={product.price_label}
            discount_percent={product.discount_percent}
            promoLabel={getStoreProPromoLabel(product)}
          />

          {qty === 0 ? (
            <Button
              type="button"
              size="md"
              className="mt-3 w-full gap-2 rounded-xl font-semibold shadow-sm shadow-violet-500/15"
              onClick={onAdd}
            >
              <ShoppingCart className="h-4 w-4" aria-hidden />
              Agregar al carrito
            </Button>
          ) : (
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center rounded-xl border border-violet-100 bg-violet-50/50">
                  <button
                    type="button"
                    onClick={() => onSetQty(qty - 1)}
                    className="rounded-l-xl px-3 py-2 text-neutral-600 hover:bg-white"
                    aria-label="Quitar uno"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-[2rem] text-center text-sm font-semibold tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSetQty(qty + 1)}
                    className="rounded-r-xl px-3 py-2 text-neutral-600 hover:bg-white"
                    aria-label="Agregar uno"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onOpenCart}
                  className="text-xs font-semibold text-violet-700 hover:underline"
                >
                  Ver carrito
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

/** Botón de agregar y cantidad, con los colores de marca. */
function HomeCartControls({ qty, onAdd, onSetQty, onOpenCart }: Omit<ProductCardProps, "product">) {
  if (qty === 0) {
    return (
      <button
        type="button"
        onClick={onAdd}
        className="min-h-11 w-full rounded-full bg-violeta px-3 text-[15px] font-medium text-crema transition-transform hover:-translate-y-0.5"
      >
        Agregar
      </button>
    );
  }
  return (
    <div className="space-y-1">
      <div className="flex min-h-11 items-center justify-between rounded-full border-2 border-violeta text-violeta">
        <button type="button" onClick={() => onSetQty(qty - 1)} className="px-4 py-2" aria-label="Quitar uno">
          <Minus className="h-4 w-4" />
        </button>
        <span className="font-medium tabular-nums">{qty}</span>
        <button type="button" onClick={() => onSetQty(qty + 1)} className="px-4 py-2" aria-label="Agregar uno">
          <Plus className="h-4 w-4" />
        </button>
      </div>
      <button type="button" onClick={onOpenCart} className="min-h-9 w-full text-sm font-medium text-violeta underline underline-offset-2">
        Ver carrito
      </button>
    </div>
  );
}

/** Tarjeta de combo: fotos de lo que trae, precio suelto tachado y envío gratis. */
function ComboCard({ product, qty, onAdd, onSetQty, onOpenCart }: ProductCardProps) {
  const images = getStoreProductImages(product).slice(0, 3);
  const pricing = resolveStoreProductPricing(product);
  const price = pricing.saleCents;
  const compare = product.compare_price_cents ?? null;
  const savings = price != null && compare != null && compare > price ? compare - price : 0;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[22px] border border-petroleo/10 bg-white text-petroleo">
      <div className="relative flex aspect-[4/3] gap-0.5 bg-celeste/40">
        {images.map((src) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={src} src={src} alt="" loading="lazy" className="h-full min-w-0 flex-1 object-cover" />
        ))}
        {savings > 0 && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-amarillo px-2.5 py-1 text-xs font-medium">
            Ahorrás {formatCentsAsPesos(savings)}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="text-[19px] font-medium leading-tight">{product.name}</h3>
        <p className="text-sm font-light leading-snug">{product.description}</p>
        <p className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-1">
          <strong className="font-titulo text-[30px] font-bold leading-none">{pricing.displayLabel}</strong>
          {savings > 0 && <s className="text-sm text-petroleo/50">{formatCentsAsPesos(compare!)}</s>}
        </p>
        <p className="flex flex-wrap gap-1.5 text-xs">
          {qualifiesForFreeShipping(price) && <span className="rounded-full bg-menta px-2.5 py-1 font-medium">Envío gratis CABA</span>}
          <span className="rounded-full bg-celeste px-2.5 py-1">{getStoreProPromoLabel(product)}</span>
        </p>
        <div className="pt-1.5">
          <HomeCartControls qty={qty} onAdd={onAdd} onSetQty={onSetQty} onOpenCart={onOpenCart} />
        </div>
      </div>
    </article>
  );
}

function ComboList({
  combos,
  cart,
  onAdd,
  onSetQty,
  onOpenCart,
}: {
  combos: StoreProductRow[];
  cart: CartLine;
  onAdd: (id: string) => void;
  onSetQty: (id: string, qty: number) => void;
  onOpenCart: () => void;
}) {
  if (combos.length === 0) return null;
  return (
    <div className="mb-12 font-texto text-petroleo">
      <h3 className="mb-5 text-2xl font-medium">Combos</h3>
      <ul className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-[18px] lg:overflow-visible lg:px-0">
        {combos.map((combo) => (
          <li key={combo.id} className="w-[82%] max-w-[20rem] shrink-0 snap-start lg:w-auto lg:max-w-none">
            <ComboCard
              product={combo}
              qty={cart[combo.id] ?? 0}
              onAdd={() => onAdd(combo.id)}
              onSetQty={(qty) => onSetQty(combo.id, qty)}
              onOpenCart={onOpenCart}
            />
          </li>
        ))}
      </ul>
      <h3 className="mt-10 text-2xl font-medium">Productos sueltos</h3>
    </div>
  );
}

/** Tarjeta compacta de la home, con los colores de marca. */
function HomeProductCard({ product, qty, onAdd, onSetQty, onOpenCart }: ProductCardProps) {
  const image = getStoreProductImages(product)[0];
  // El nombre manda además del tipo: un collar cargado con otro tipo sigue siendo para mascotas.
  const isPet = product.product_type === "collar" || /collar|chapita/i.test(product.name);
  const pricing = resolveStoreProductPricing(product);
  const promo = getStoreProPromoLabel(product)?.replace(" (", ": ").replace(")", "");
  const hasDiscount =
    pricing.hasNumericPrice && pricing.discountPercent > 0 && pricing.originalCents != null;
  const price =
    pricing.hasNumericPrice && pricing.saleCents != null
      ? formatCentsAsPesos(pricing.saleCents)
      : pricing.displayLabel;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[22px] border border-petroleo/10 bg-white">
      <div className="relative aspect-[4/5] overflow-hidden bg-celeste/40">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={product.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <span className="flex h-full items-center justify-center text-4xl" aria-hidden>
            {productIcon(product.product_type)}
          </span>
        )}
        <span
          className={cn(
            "absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-xs font-medium",
            isPet ? "bg-menta text-petroleo" : "bg-violeta text-crema",
          )}
        >
          {isPet ? "Mascotas" : "Personas"}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="text-[17px] font-medium leading-tight">{product.name}</h3>
        <p className="flex flex-wrap items-baseline gap-x-2">
          <strong className="font-titulo text-[26px] font-bold leading-none">{price}</strong>
          {hasDiscount && (
            <s className="text-sm text-petroleo/50">{formatCentsAsPesos(pricing.originalCents!)}</s>
          )}
        </p>
        {product.product_type === "sticker" && (
          <p className="text-[13px] font-light leading-snug">4 stickers con el mismo QR: casco y repuestos.</p>
        )}
        {promo && <p className="text-[13px] font-light leading-snug">{promo}</p>}
        <div className="mt-auto pt-1.5">
          <HomeCartControls qty={qty} onAdd={onAdd} onSetQty={onSetQty} onOpenCart={onOpenCart} />
        </div>
      </div>
    </article>
  );
}

export function StoreCheckout({
  products: allProducts,
  layout = "carousel",
  showActivateLink = true,
}: StoreCheckoutProps) {
  const combos = useMemo(() => allProducts.filter(isCombo), [allProducts]);
  const products = useMemo(() => allProducts.filter((p) => !isCombo(p)), [allProducts]);
  const [cart, setCart] = useState<CartLine>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [slideIndex, setSlideIndex] = useState(products.length);
  const [cardsVisible, setCardsVisible] = useState(1);
  const [cardWidth, setCardWidth] = useState(0);
  const [paused, setPaused] = useState(false);
  const [animateSlide, setAnimateSlide] = useState(true);

  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const loopProducts = useMemo(
    () =>
      products.length > 0
        ? Array.from({ length: LOOP_COPIES }, () => products).flat()
        : [],
    [products],
  );

  const cartItems = allProducts
    .filter((p) => (cart[p.id] ?? 0) > 0)
    .map((p) => ({ product: p, quantity: cart[p.id] ?? 0 }));

  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const cartTotalCents = cartItems.reduce<number | null>((sum, item) => {
    if (sum == null) return null;
    const pricing = resolveStoreProductPricing(item.product);
    if (!pricing.hasNumericPrice || pricing.saleCents == null) return null;
    return sum + pricing.saleCents * item.quantity;
  }, 0);
  const cartTotalLabel =
    cartCount > 0 && cartTotalCents != null
      ? formatCentsAsPesos(cartTotalCents)
      : null;

  const canLoop = products.length > 0;
  const activeDot =
    products.length > 0
      ? ((slideIndex - products.length) % products.length + products.length) %
        products.length
      : 0;

  const whatsappUrl =
    cartCount > 0
      ? buildWhatsAppUrl(
          buildStoreCartWhatsAppMessage({
            items: cartItems.map(({ product, quantity }) => ({
              product_name: product.name,
              quantity,
              unit_price_label: formatStorePriceForOrder({
                price_cents: product.price_cents,
                price_label: product.price_label,
                discount_percent: product.discount_percent,
              }),
            })),
            totalLabel: cartTotalLabel,
            freeShipping: qualifiesForFreeShipping(cartTotalCents),
          }),
        )
      : null;

  const measureCarousel = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const width = viewport.offsetWidth;
    let next = MAX_CARD_WIDTH_PX;
    if (cardsVisible >= 3) {
      next = (width - CARD_GAP_PX * 2) / 2.45;
    } else if (cardsVisible === 2) {
      next = (width - CARD_GAP_PX) / 1.72;
    } else {
      next = width * 0.9;
    }
    next = Math.min(MAX_CARD_WIDTH_PX, Math.max(MIN_CARD_WIDTH_PX, next));
    setCardWidth(next);
  }, [cardsVisible]);

  useEffect(() => {
    const smMq = window.matchMedia("(min-width: 640px)");
    const lgMq = window.matchMedia("(min-width: 1024px)");

    const xlMq = window.matchMedia("(min-width: 1280px)");

    const update = () => {
      if (xlMq.matches) setCardsVisible(Math.min(3, products.length));
      else if (lgMq.matches) setCardsVisible(Math.min(2, products.length));
      else if (smMq.matches) setCardsVisible(Math.min(2, products.length));
      else setCardsVisible(1);
    };

    update();
    smMq.addEventListener("change", update);
    lgMq.addEventListener("change", update);
    xlMq.addEventListener("change", update);
    return () => {
      smMq.removeEventListener("change", update);
      lgMq.removeEventListener("change", update);
      xlMq.removeEventListener("change", update);
    };
  }, [products.length]);

  useEffect(() => {
    measureCarousel();
    const viewport = viewportRef.current;
    if (!viewport) return;
    const observer = new ResizeObserver(measureCarousel);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [measureCarousel]);

  useEffect(() => {
    setSlideIndex(products.length);
  }, [products.length]);

  useEffect(() => {
    if (layout !== "carousel" || paused || !canLoop || products.length < 2) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const id = window.setInterval(() => {
      setAnimateSlide(true);
      setSlideIndex((index) => index + 1);
    }, AUTO_ADVANCE_MS);

    return () => window.clearInterval(id);
  }, [layout, paused, canLoop, products.length]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || products.length === 0) return;

    function handleTransitionEnd(event: TransitionEvent) {
      if (event.propertyName !== "transform") return;

      setSlideIndex((index) => {
        if (index >= products.length * 2) {
          setAnimateSlide(false);
          return index - products.length;
        }
        if (index < products.length) {
          setAnimateSlide(false);
          return index + products.length;
        }
        return index;
      });
    }

    track.addEventListener("transitionend", handleTransitionEnd);
    return () => track.removeEventListener("transitionend", handleTransitionEnd);
  }, [products.length]);

  useEffect(() => {
    if (animateSlide) return;
    const id = window.requestAnimationFrame(() => setAnimateSlide(true));
    return () => window.cancelAnimationFrame(id);
  }, [animateSlide]);

  function setQty(productId: string, qty: number) {
    setCart((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[productId];
      else next[productId] = Math.min(qty, 99);
      return next;
    });
  }

  function addToCart(productId: string) {
    setQty(productId, (cart[productId] ?? 0) + 1);
    setCartOpen(true);
  }

  function goPrev() {
    setAnimateSlide(true);
    setSlideIndex((index) => index - 1);
  }

  function goNext() {
    setAnimateSlide(true);
    setSlideIndex((index) => index + 1);
  }

  function goToDot(dotIndex: number) {
    setAnimateSlide(true);
    setSlideIndex(products.length + dotIndex);
  }

  const slideOffset = slideIndex * (cardWidth + CARD_GAP_PX);
  const translateX = -slideOffset;
  const showControls = products.length > 1;

  if (layout === "home") {
    return (
      <>
        <ComboList combos={combos} cart={cart} onAdd={addToCart} onSetQty={setQty} onOpenCart={() => setCartOpen(true)} />
        <ul
          className={cn(
            "-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 lg:mx-0 lg:grid lg:gap-[18px] lg:overflow-visible lg:px-0",
            products.length >= 4 ? "lg:grid-cols-5" : products.length === 2 ? "lg:!mx-auto lg:w-full lg:max-w-lg lg:grid-cols-2" : "lg:!mx-auto lg:w-full lg:max-w-3xl lg:grid-cols-3",
          )}
        >
          {products.map((product) => (
            <li key={product.id} className="w-[72%] max-w-[18rem] shrink-0 snap-start lg:w-auto lg:max-w-none">
              <HomeProductCard
                product={product}
                qty={cart[product.id] ?? 0}
                onAdd={() => addToCart(product.id)}
                onSetQty={(qty) => setQty(product.id, qty)}
                onOpenCart={() => setCartOpen(true)}
              />
            </li>
          ))}
        </ul>
        <StoreCartDrawer
          open={cartOpen}
          items={cartItems}
          whatsappUrl={whatsappUrl}
          totalLabel={cartTotalLabel}
          totalCents={cartTotalCents}
          onClose={() => setCartOpen(false)}
          onOpen={() => setCartOpen(true)}
          onSetQty={setQty}
        />
      </>
    );
  }

  if (layout === "grid") {
    return (
      <div className="w-full">
        <ComboList combos={combos} cart={cart} onAdd={addToCart} onSetQty={setQty} onOpenCart={() => setCartOpen(true)} />
        <div
          className={
            products.length >= 3
              ? "grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
              : "grid gap-6 sm:grid-cols-2"
          }
        >
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              qty={cart[product.id] ?? 0}
              onAdd={() => addToCart(product.id)}
              onSetQty={(qty) => setQty(product.id, qty)}
              onOpenCart={() => setCartOpen(true)}
            />
          ))}
        </div>
        <StoreCartDrawer
          open={cartOpen}
          items={cartItems}
          whatsappUrl={whatsappUrl}
          totalLabel={cartTotalLabel}
          totalCents={cartTotalCents}
          onClose={() => setCartOpen(false)}
          onOpen={() => setCartOpen(true)}
          onSetQty={setQty}
        />
      </div>
    );
  }

  return (
    <div className="w-full">
      <ComboList combos={combos} cart={cart} onAdd={addToCart} onSetQty={setQty} onOpenCart={() => setCartOpen(true)} />
      <div
        className="relative min-w-0 -mx-1 sm:-mx-2"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setPaused(false);
          }
        }}
      >
        {showControls && (
          <>
            <button
              type="button"
              onClick={goPrev}
              className="absolute left-1 top-[42%] z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-violet-100 bg-white/95 text-violet-800 shadow-md transition hover:bg-violet-50 sm:left-2"
              aria-label="Producto anterior"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={goNext}
              className="absolute right-1 top-[42%] z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-violet-100 bg-white/95 text-violet-800 shadow-md transition hover:bg-violet-50 sm:right-2"
              aria-label="Producto siguiente"
            >
              <ChevronRight className="h-5 w-5" aria-hidden />
            </button>
          </>
        )}

        <div ref={viewportRef} className="overflow-hidden px-1 py-2 sm:px-3">
          <div
            ref={trackRef}
            className={cn(
              "flex",
              animateSlide && "transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
            )}
            style={{
              gap: CARD_GAP_PX,
              transform: cardWidth ? `translateX(${translateX}px)` : undefined,
            }}
          >
            {loopProducts.map((product, index) => (
              <div
                key={`${product.id}-${index}`}
                className="shrink-0"
                style={{ width: cardWidth || undefined }}
              >
                <ProductCard
                  product={product}
                  qty={cart[product.id] ?? 0}
                  onAdd={() => addToCart(product.id)}
                  onSetQty={(qty) => setQty(product.id, qty)}
                  onOpenCart={() => setCartOpen(true)}
                />
              </div>
            ))}
          </div>
        </div>

        {showControls && (
          <div className="mt-6 flex justify-center gap-2">
            {products.map((product, index) => (
              <button
                key={product.id}
                type="button"
                onClick={() => goToDot(index)}
                className={cn(
                  "h-2 rounded-full transition-all duration-300",
                  index === activeDot
                    ? "w-8 bg-violet-600"
                    : "w-2 bg-violet-200 hover:bg-violet-300",
                )}
                aria-label={`Ver ${product.name}`}
              />
            ))}
          </div>
        )}
      </div>

      <StoreCartDrawer
        open={cartOpen}
        items={cartItems}
        whatsappUrl={whatsappUrl}
        totalLabel={cartTotalLabel}
        totalCents={cartTotalCents}
        onClose={() => setCartOpen(false)}
        onOpen={() => setCartOpen(true)}
        onSetQty={setQty}
      />

      {showActivateLink ? (
        <p className="mt-10 text-center text-sm text-neutral-500">
          ¿Ya tenés tu QR?{" "}
          <Link href="/activar" className="font-semibold text-neutral-800 hover:underline">
            Activá tu producto
          </Link>
        </p>
      ) : null}
    </div>
  );
}
