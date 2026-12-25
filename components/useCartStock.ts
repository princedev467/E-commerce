"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useCart } from "./CartContext";
import { cartStockIssues, type CartStockIssue } from "@/lib/stock";

/**
 * Live stock check for the cart, shared by the cart and checkout
 * pages: fetches current stock for every cart line from
 * GET /api/products/stock, refreshes the stock snapshot kept in the
 * cart, and reports the lines that can no longer be fulfilled
 * (stock dropped, sold out, or the product was removed) before the
 * shopper reaches order placement. Order creation still re-checks
 * stock server-side, so this is an early, friendly warning.
 */
export function useCartStock(): {
  issues: CartStockIssue[];
  /** Live stock by product id, once the check has answered. */
  liveStock: Record<number, number> | null;
  checking: boolean;
} {
  const { items, syncStock } = useCart();
  const [liveStock, setLiveStock] = useState<Record<number, number> | null>(
    null
  );
  const [checking, setChecking] = useState(false);
  // Only refetch when the set of products changes, not on every
  // quantity tap (quantities are compared locally against liveStock).
  const idsKey = items.map((i) => i.productId).join(",");
  const syncRef = useRef(syncStock);
  syncRef.current = syncStock;

  useEffect(() => {
    if (!idsKey) {
      setLiveStock({});
      return;
    }
    let cancelled = false;
    setChecking(true);
    fetch(`/api/products/stock?ids=${idsKey}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("stock"))))
      .then((data: { stock?: Record<string, number> }) => {
        if (cancelled) return;
        const stock: Record<number, number> = {};
        for (const [id, value] of Object.entries(data.stock ?? {})) {
          stock[Number(id)] = value;
        }
        setLiveStock(stock);
        syncRef.current(stock);
      })
      .catch(() => {
        // Offline / DB hiccup: keep the cart usable with its snapshot;
        // checkout's server-side check remains the final guard.
        if (!cancelled) setLiveStock(null);
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [idsKey]);

  const issues = useMemo(
    () => (liveStock ? cartStockIssues(items, liveStock) : []),
    [items, liveStock]
  );

  return { issues, liveStock, checking };
}
