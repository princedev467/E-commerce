import Image from "next/image";
import Link from "next/link";
import type { ProductWithRating } from "@/lib/data";
import { formatINR } from "@/lib/format";
import AddToCartButton from "./AddToCartButton";
import WishlistButton from "./WishlistButton";

export function Stars({ rating }: { rating: number }) {
  const full = Math.round(rating);
  return (
    <span className="text-amber-500" aria-label={`Rated ${rating} out of 5`}>
      {"★".repeat(full)}
      <span className="text-slate-300">{"★".repeat(Math.max(0, 5 - full))}</span>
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
  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <Link href={`/products/${product.id}`} className="relative block aspect-[4/3] bg-slate-100">
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover transition duration-300 group-hover:scale-105"
        />
        {product.stock === 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-red-600 px-2.5 py-1 text-xs font-semibold text-white">
            Out of stock
          </span>
        )}
      </Link>
      <div className="absolute right-3 top-3 z-10">
        <WishlistButton productId={product.id} onRemoved={onWishlistRemoved} />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
          {product.category}
        </span>
        <Link href={`/products/${product.id}`} className="font-semibold leading-snug text-slate-900 hover:text-indigo-700">
          {product.name}
        </Link>
        <div className="flex items-center gap-2 text-sm">
          <Stars rating={product.averageRating} />
          <span className="text-slate-500">
            {product.averageRating > 0 ? product.averageRating.toFixed(1) : "New"} ({product.reviewCount})
          </span>
        </div>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-lg font-bold text-slate-900">{formatINR(product.priceInPaise)}</span>
          <AddToCartButton product={product} compact />
        </div>
      </div>
    </div>
  );
}
