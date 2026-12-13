"use client";

import { useState } from "react";
import type { ProductWithRating } from "@/lib/data";
import ProductCard from "./ProductCard";
import { PRODUCT_GRID_CLASS } from "./ProductGrid";

export default function WishlistList({ items }: { items: ProductWithRating[] }) {
  const [visible, setVisible] = useState(items);

  function handleRemoved(productId: number) {
    setVisible((prev) => prev.filter((p) => p.id !== productId));
  }

  if (visible.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-lg font-semibold text-slate-900">Your wishlist is empty</p>
        <p className="mt-2 text-sm text-slate-500">
          Tap the heart on any product to save it here for later.
        </p>
      </div>
    );
  }

  return (
    <div className={PRODUCT_GRID_CLASS}>
      {visible.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          onWishlistRemoved={handleRemoved}
        />
      ))}
    </div>
  );
}
