"use client";

import { useEffect, useRef, useState } from "react";
import { useCart } from "./CartContext";
import { CartIcon, CheckIcon } from "./icons";
import type { Product } from "@/db/schema";

export default function AddToCartButton({
  product,
  compact = false,
  imageUrl,
}: {
  product: Product;
  compact?: boolean;
  /** Image to store in the cart (e.g. the colour chosen on the card). */
  imageUrl?: string;
}) {
  const { addItem, items } = useCart();
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  function handleAdd() {
    addItem({
      productId: product.id,
      name: product.name,
      priceInPaise: product.priceInPaise,
      imageUrl: imageUrl ?? product.imageUrl,
      stock: product.stock,
    });
    setAdded(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1500);
  }

  const outOfStock = product.stock === 0;
  // The cart already holds every available unit — adding more would
  // only fail at checkout, so say so here instead.
  const inCart =
    items.find((i) => i.productId === product.id)?.quantity ?? 0;
  const allInCart = !outOfStock && inCart >= product.stock;
  return (
    <button
      type="button"
      onClick={handleAdd}
      disabled={outOfStock || allInCart}
      aria-label={
        outOfStock
          ? `${product.name} is out of stock`
          : allInCart
            ? `All ${product.stock} available ${product.name} already in your cart`
            : `Add ${product.name} to cart`
      }
      className={
        "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg font-medium text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-slate-300 " +
        (compact ? "px-3 py-1.5 text-sm " : "px-5 py-2.5 ") +
        (added ? "bg-emerald-600" : "bg-slate-900 hover:bg-indigo-600")
      }
    >
      {outOfStock ? (
        "Out of stock"
      ) : allInCart ? (
        compact ? "Max in cart" : `All ${product.stock} in cart`
      ) : added ? (
        <>
          <CheckIcon className="h-4 w-4" /> Added
        </>
      ) : (
        <>
          <CartIcon className="h-4 w-4" /> {compact ? "Add" : "Add to cart"}
        </>
      )}
    </button>
  );
}
