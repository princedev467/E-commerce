import type { ReactNode } from "react";
import type { ProductWithRating } from "@/lib/data";
import ProductCard from "./ProductCard";

/**
 * The one product-grid density used everywhere products are listed:
 * 2 per row on phones, 3 on small screens, 4 on desktop, 5 on wide screens.
 */
export const PRODUCT_GRID_CLASS =
  "grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

/**
 * Dedicated search page density (Prince's queue): 5 cards per row on
 * desktop, stepping down responsively below that.
 */
export const SEARCH_GRID_CLASS =
  "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5";

export default function ProductGrid({
  products,
  onWishlistRemoved,
  className = "",
  variant = "default",
}: {
  products: ProductWithRating[];
  onWishlistRemoved?: (productId: number) => void;
  className?: string;
  /** "search" = 5 per row on desktop for the dedicated search page. */
  variant?: "default" | "search";
}) {
  return (
    <div
      className={`${variant === "search" ? SEARCH_GRID_CLASS : PRODUCT_GRID_CLASS} ${className}`}
    >
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          onWishlistRemoved={onWishlistRemoved}
        />
      ))}
    </div>
  );
}
