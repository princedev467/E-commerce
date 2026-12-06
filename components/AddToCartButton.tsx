"use client";

import { useState } from "react";
import { useCart } from "./CartContext";
import type { Product } from "@/db/schema";

export default function AddToCartButton({
  product,
  compact = false,
}: {
  product: Product;
  compact?: boolean;
}) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  function handleAdd() {
    addItem({
      productId: product.id,
      name: product.name,
      priceInPaise: product.priceInPaise,
      imageUrl: product.imageUrl,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  return (
    <button
      onClick={handleAdd}
      disabled={product.stock === 0}
      className={
        compact
          ? "rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-300"
          : "rounded-lg bg-slate-900 px-5 py-2.5 font-medium text-white hover:bg-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-300"
      }
    >
      {product.stock === 0 ? "Out of stock" : added ? "Added ✓" : "Add to cart"}
    </button>
  );
}
