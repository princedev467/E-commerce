"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import type { ProductWithRating } from "@/lib/data";
import type { ColourVariant } from "@/db/schema";
import { discountPercent, formatINR } from "@/lib/format";
import AddToCartButton from "./AddToCartButton";
import WishlistButton from "./WishlistButton";
import CompareButton from "./CompareButton";
import ColourSwatches from "./ColourSwatches";
import { StarIcon } from "./icons";

/** Stock at or below this shows an "Only N left" badge on the card. */
const LOW_STOCK_THRESHOLD = 5;

/** Five SVG stars with partial fill for fractional ratings. */
export function Stars({ rating }: { rating: number }) {
  const clamped = Math.max(0, Math.min(5, rating));
  return (
    <span
      className="relative inline-flex shrink-0"
      role="img"
      aria-label={`Rated ${rating} out of 5`}
    >
      <span className="flex text-slate-300">
        {Array.from({ length: 5 }, (_, i) => (
          <StarIcon key={i} filled className="h-3.5 w-3.5" />
        ))}
      </span>
      <span
        className="absolute inset-y-0 left-0 flex overflow-hidden text-amber-500"
        style={{ width: `${(clamped / 5) * 100}%` }}
        aria-hidden
      >
        {Array.from({ length: 5 }, (_, i) => (
          <StarIcon key={i} filled className="h-3.5 w-3.5 shrink-0" />
        ))}
      </span>
    </span>
  );
}

function Badge({
  children,
  className,
}: {
  children: ReactNode;
  className: string;
}) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm ${className}`}
    >
      {children}
    </span>
  );
}

export default function ProductCard({
  product,
  onWishlistRemoved,
}: {
  product: ProductWithRating;
  onWishlistRemoved?: (productId: number) => void;
}) {
  const [selectedColour, setSelectedColour] = useState<ColourVariant | null>(
    null
  );
  const variants = product.colourVariants ?? [];
  const imageUrl = selectedColour?.imageUrl ?? product.imageUrl;
  const discount = discountPercent(
    product.priceInPaise,
    product.compareAtPriceInPaise
  );
  const outOfStock = product.stock === 0;
  const lowStock = !outOfStock && product.stock <= LOW_STOCK_THRESHOLD;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
      <Link
        href={`/products/${product.id}`}
        className="relative block aspect-[4/3] bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
        aria-label={product.name}
      >
        <Image
          key={imageUrl}
          src={imageUrl}
          alt={
            selectedColour
              ? `${product.name} in ${selectedColour.name}`
              : product.name
          }
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          className={`object-cover transition duration-300 group-hover:scale-105 ${
            outOfStock ? "opacity-60 grayscale" : ""
          }`}
        />
        <span className="absolute left-2 top-2 flex max-w-[calc(100%-3.5rem)] flex-col items-start gap-1">
          {discount !== null && (
            <Badge className="bg-emerald-600">{discount}% off</Badge>
          )}
          {outOfStock ? (
            <Badge className="bg-red-600">Out of stock</Badge>
          ) : lowStock ? (
            <Badge className="bg-amber-500">Only {product.stock} left</Badge>
          ) : product.featured ? (
            <Badge className="bg-indigo-600">Featured</Badge>
          ) : null}
        </span>
      </Link>
      <div className="absolute right-2 top-2 z-10 flex flex-col items-end gap-1.5">
        <WishlistButton productId={product.id} onRemoved={onWishlistRemoved} />
        <CompareButton
          product={{
            id: product.id,
            name: product.name,
            imageUrl: product.imageUrl,
          }}
        />
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <span className="truncate text-[11px] font-semibold uppercase tracking-wide text-indigo-600">
          {product.category}
        </span>
        <Link
          href={`/products/${product.id}`}
          className="line-clamp-2 min-h-10 text-sm font-semibold leading-snug text-slate-900 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          {product.name}
        </Link>
        <div className="flex h-4 items-center gap-1.5 text-xs">
          {product.reviewCount > 0 ? (
            <>
              <Stars rating={product.averageRating} />
              <span className="text-slate-500">
                {product.averageRating.toFixed(1)} ({product.reviewCount})
              </span>
            </>
          ) : (
            <span className="font-medium text-slate-400">New arrival</span>
          )}
        </div>
        {variants.length > 0 && (
          <div className="flex h-5 items-center pt-0.5">
            <ColourSwatches
              variants={variants}
              selectedName={selectedColour?.name ?? null}
              onSelect={setSelectedColour}
            />
          </div>
        )}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-2 gap-y-1.5 pt-1.5">
          <span className="min-w-0">
            <span className="block text-base font-bold leading-tight text-slate-900">
              {formatINR(product.priceInPaise)}
            </span>
            {discount !== null && product.compareAtPriceInPaise && (
              <span className="block text-xs leading-tight text-slate-400 line-through">
                {formatINR(product.compareAtPriceInPaise)}
              </span>
            )}
          </span>
          <AddToCartButton product={product} compact imageUrl={imageUrl} />
        </div>
      </div>
    </article>
  );
}
