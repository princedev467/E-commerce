import type { ReactNode } from "react";
import type { ProductWithRating } from "@/lib/data";
import ProductCard from "./ProductCard";

/**
 * The one product-grid density used everywhere products are listed:
 * 2 per row on phones, 3 on small screens, 4 on desktop, 5 on wide screens.
 */
export const PRODUCT_GRID_CLASS =
  "grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

export default function ProductGrid({
  products,
  onWishlistRemoved,
  className = "",
}: {
  products: ProductWithRating[];
  onWishlistRemoved?: (productId: number) => void;
  className?: string;
}) {
  return (
    <div className={`${PRODUCT_GRID_CLASS} ${className}`}>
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
