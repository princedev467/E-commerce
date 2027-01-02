"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import type { ProductWithRating } from "@/lib/data";
import type { ColourVariant } from "@/db/schema";
import { discountPercent, formatINR } from "@/lib/format";
import { getProductGalleryImages } from "@/lib/product-gallery";
import { stockLabel, stockState } from "@/lib/stock";
import AddToCartButton from "./AddToCartButton";
import WishlistButton from "./WishlistButton";
import CompareButton from "./CompareButton";
import ColourSwatches from "./ColourSwatches";
import Stars from "./Stars";
import { EyeIcon, XIcon } from "./icons";

/**
 * Quick view for a product card: an eye button on the card opens a
 * modal with the product's photos, price, rating, stock, colours and
 * description, plus add-to-cart / wishlist / compare — all from the
 * product data the card already has, so opening it needs no extra
 * request and no database change. "View full details" goes to the
 * product page for reviews and related products.
 *
 * The modal is rendered in a portal on <body>: the card lifts on
 * hover (a transform), which would otherwise become the containing
 * block for a fixed-position dialog and size it to the card instead
 * of the viewport. Colour selection is shared with the card, so a
 * colour picked here is the one shown on the card and put in the cart.
 */
export default function ProductQuickView({
  product,
  selectedColour,
  onSelectColour,
}: {
  product: ProductWithRating;
  selectedColour: ColourVariant | null;
  onSelectColour: (variant: ColourVariant | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  const variants = product.colourVariants ?? [];
  const discount = discountPercent(
    product.priceInPaise,
    product.compareAtPriceInPaise
  );
  const state = stockState(product.stock);
  // The chosen colour's photo leads, then the stored gallery views —
  // the same image list the product page gallery uses, de-duplicated.
  const images = [
    ...new Set([
      ...(selectedColour?.imageUrl ? [selectedColour.imageUrl] : []),
      ...getProductGalleryImages(product),
    ]),
  ];
  const imageUrl =
    selectedImage && images.includes(selectedImage)
      ? selectedImage
      : images[0];

  function close() {
    setOpen(false);
    setSelectedImage(null);
    triggerRef.current?.focus();
  }

  // While open: lock page scroll, move focus into the dialog, close on
  // Escape, and keep Tab cycling inside the panel.
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
    // close() only touches refs and state setters, so it is stable
    // enough for this effect; re-running on every render would steal
    // focus back to the close button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`Quick view ${product.name}`}
        title="Quick view"
        className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-500 shadow-sm ring-1 ring-slate-200 transition hover:scale-110 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <EyeIcon className="h-5 w-5" />
      </button>
      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 sm:items-center sm:p-6"
            onClick={(event) => {
              if (event.target === event.currentTarget) close();
            }}
          >
            <div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              aria-describedby={descriptionId}
              className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-white shadow-xl sm:rounded-3xl"
            >
              <div className="grid sm:grid-cols-2">
                <div className="bg-slate-100">
                  <div className="relative aspect-[4/3] sm:aspect-square">
                    <Image
                      key={imageUrl}
                      src={imageUrl}
                      alt={
                        selectedColour
                          ? `${product.name} in ${selectedColour.name}`
                          : product.name
                      }
                      fill
                      sizes="(max-width: 640px) 100vw, 384px"
                      className={`object-cover ${
                        state === "out-of-stock" ? "opacity-60 grayscale" : ""
                      }`}
                    />
                    {discount !== null && (
                      <span className="absolute left-3 top-3 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
                        {discount}% off
                      </span>
                    )}
                  </div>
                  {images.length > 1 && (
                    <div
                      className="flex gap-2 overflow-x-auto p-3"
                      role="group"
                      aria-label={`Photos of ${product.name}`}
                    >
                      {images.map((src, index) => (
                        <button
                          key={src}
                          type="button"
                          onClick={() => setSelectedImage(src)}
                          aria-pressed={src === imageUrl}
                          aria-label={`Show photo ${index + 1} of ${images.length}`}
                          className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-lg ring-2 transition focus-visible:outline-none focus-visible:ring-indigo-500 ${
                            src === imageUrl
                              ? "ring-indigo-600"
                              : "ring-transparent hover:ring-slate-300"
                          }`}
                        >
                          <Image
                            src={src}
                            alt=""
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="relative flex flex-col gap-3 p-5 sm:p-6">
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={close}
                    aria-label="Close quick view"
                    className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-slate-500 ring-1 ring-slate-200 transition hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    <XIcon className="h-5 w-5" />
                  </button>
                  <span className="pr-12 text-[11px] font-semibold uppercase tracking-wide text-indigo-600">
                    {product.category}
                    {product.featured ? " · Featured" : ""}
                  </span>
                  <h2
                    id={titleId}
                    className="pr-12 text-xl font-bold leading-snug text-slate-900"
                  >
                    {product.name}
                  </h2>
                  <div className="flex items-center gap-2 text-sm">
                    {product.reviewCount > 0 ? (
                      <>
                        <Stars rating={product.averageRating} />
                        <span className="text-slate-500">
                          {product.averageRating.toFixed(1)} (
                          {product.reviewCount}{" "}
                          {product.reviewCount === 1 ? "review" : "reviews"})
                        </span>
                      </>
                    ) : (
                      <span className="font-medium text-slate-500">
                        New arrival — no reviews yet
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-2xl font-bold text-slate-900">
                      {formatINR(product.priceInPaise)}
                    </span>
                    {discount !== null && product.compareAtPriceInPaise && (
                      <span className="text-sm text-slate-500 line-through">
                        {formatINR(product.compareAtPriceInPaise)}
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-sm font-medium ${
                      state === "out-of-stock"
                        ? "text-red-600"
                        : state === "low-stock"
                          ? "text-amber-700"
                          : "text-emerald-700"
                    }`}
                  >
                    {stockLabel(product.stock)}
                  </p>
                  {variants.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-700">
                        Colour
                      </span>
                      <ColourSwatches
                        variants={variants}
                        max={8}
                        selectedName={selectedColour?.name ?? null}
                        onSelect={(variant) => {
                          onSelectColour(variant);
                          setSelectedImage(null);
                        }}
                      />
                    </div>
                  )}
                  <p
                    id={descriptionId}
                    className="line-clamp-4 text-sm leading-relaxed text-slate-600"
                  >
                    {product.description}
                  </p>
                  <div className="mt-auto flex flex-col gap-3 pt-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <AddToCartButton product={product} imageUrl={imageUrl} />
                      <WishlistButton productId={product.id} showLabel />
                      <CompareButton
                        product={{
                          id: product.id,
                          name: product.name,
                          imageUrl: product.imageUrl,
                        }}
                        showLabel
                      />
                    </div>
                    <Link
                      href={`/products/${product.id}`}
                      onClick={() => setOpen(false)}
                      className="text-sm font-semibold text-indigo-700 hover:text-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                      View full details, reviews and related products →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
