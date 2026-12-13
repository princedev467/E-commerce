"use client";

import { useCallback, useEffect, useState } from "react";
import type { ProductWithRating } from "@/lib/data";
import {
  RECENTLY_VIEWED_EVENT,
  clearRecentlyViewed,
  readRecentlyViewed,
} from "@/lib/recently-viewed";
import ProductCard from "./ProductCard";
import { PRODUCT_GRID_CLASS } from "./ProductGrid";

/**
 * "Recently viewed" rail. Reads the browser's view history after mount
 * (localStorage is not available during server rendering), stays in sync
 * across tabs and with views recorded on the same page, and renders
 * nothing when there is no history yet.
 */
export default function RecentlyViewed({
  excludeId,
}: {
  excludeId?: number;
}) {
  const [items, setItems] = useState<ProductWithRating[] | null>(null);

  const refresh = useCallback(() => {
    setItems(readRecentlyViewed());
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener(RECENTLY_VIEWED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(RECENTLY_VIEWED_EVENT, refresh);
    };
  }, [refresh]);

  // Not mounted yet, or no history: render nothing (avoids a flash of
  // an empty section and any hydration mismatch).
  if (items === null) return null;
  const visible = excludeId
    ? items.filter((p) => p.id !== excludeId)
    : items;
  if (visible.length === 0) return null;

  return (
    <section aria-label="Recently viewed products">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">Recently viewed</h2>
        <button
          type="button"
          onClick={() => {
            clearRecentlyViewed();
            setItems([]);
          }}
          className="text-sm font-medium text-slate-500 hover:text-red-600 hover:underline"
        >
          Clear history
        </button>
      </div>
      <div className={PRODUCT_GRID_CLASS}>
        {visible.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
