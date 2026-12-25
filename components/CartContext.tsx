"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface CartItem {
  productId: number;
  name: string;
  priceInPaise: number;
  imageUrl: string;
  quantity: number;
  /**
   * Last known stock for this product, so quantity can be capped at
   * what is actually available. Refreshed from the live stock check
   * on the cart/checkout pages; absent on carts saved before this.
   */
  stock?: number;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  totalInPaise: number;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (productId: number) => void;
  setQuantity: (productId: number, quantity: number) => void;
  /** Refresh each line's stock snapshot from a live stock check. */
  syncStock: (liveStock: Record<number, number>) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "ecommerce-cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw) as CartItem[]);
    } catch {
      // ignore corrupted storage
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, loaded]);

  const addItem = useCallback(
    (item: Omit<CartItem, "quantity">, quantity = 1) => {
      setItems((prev) => {
        const existing = prev.find((i) => i.productId === item.productId);
        if (existing) {
          return prev.map((i) => {
            if (i.productId !== item.productId) return i;
            // Never let the cart hold more than the known stock.
            const stock = item.stock ?? i.stock;
            const wanted = i.quantity + quantity;
            return {
              ...i,
              stock,
              quantity: stock === undefined ? wanted : Math.min(wanted, stock),
            };
          });
        }
        const capped =
          item.stock === undefined
            ? quantity
            : Math.min(quantity, item.stock);
        return capped > 0 ? [...prev, { ...item, quantity: capped }] : prev;
      });
    },
    []
  );

  const removeItem = useCallback((productId: number) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const setQuantity = useCallback((productId: number, quantity: number) => {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.productId !== productId)
        : prev.map((i) =>
            i.productId === productId
              ? {
                  ...i,
                  // Cap at known stock; live issues are surfaced by
                  // the cart/checkout stock check, not silently fixed.
                  quantity:
                    i.stock === undefined
                      ? quantity
                      : Math.min(quantity, Math.max(i.stock, i.quantity)),
                }
              : i
          )
    );
  }, []);

  const syncStock = useCallback((liveStock: Record<number, number>) => {
    setItems((prev) => {
      let changed = false;
      const next = prev.map((i) => {
        const stock = liveStock[i.productId] ?? 0;
        if (i.stock === stock) return i;
        changed = true;
        return { ...i, stock };
      });
      return changed ? next : prev;
    });
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((sum, i) => sum + i.quantity, 0);
    const totalInPaise = items.reduce(
      (sum, i) => sum + i.priceInPaise * i.quantity,
      0
    );
    return { items, count, totalInPaise, addItem, removeItem, setQuantity, syncStock, clear };
  }, [items, addItem, removeItem, setQuantity, syncStock, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
