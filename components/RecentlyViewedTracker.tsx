"use client";

import { useEffect } from "react";
import type { ProductWithRating } from "@/lib/data";
import { recordProductView } from "@/lib/recently-viewed";

/**
 * Invisible helper rendered on a product page: records the viewed product
 * in the browser's recently-viewed history once per page visit.
 */
export default function RecentlyViewedTracker({
  product,
}: {
  product: ProductWithRating;
}) {
  useEffect(() => {
    recordProductView(product);
  }, [product]);

  return null;
}
