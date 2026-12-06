"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/CartContext";
import { formatINR } from "@/lib/format";

export default function CartPage() {
  const { items, totalInPaise, setQuantity, removeItem, clear } = useCart();

  if (items.length === 0) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Your cart is empty</h1>
        <p className="mt-2 text-slate-500">Browse the catalogue and add something you like.</p>
        <Link href="/products" className="mt-6 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700">
          Browse products
        </Link>
      </div>
    );
  }

  const shipping = totalInPaise >= 49900 ? 0 : 4900; // free above ₹499, else ₹49

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <section>
        <h1 className="text-2xl font-bold text-slate-900">Shopping cart</h1>
        <ul className="mt-6 space-y-4">
          {items.map((item) => (
            <li key={item.productId} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                <Image src={item.imageUrl} alt={item.name} fill sizes="80px" className="object-cover" />
              </div>
              <div className="flex flex-1 flex-col">
                <Link href={`/products/${item.productId}`} className="font-semibold text-slate-900 hover:text-indigo-700">
                  {item.name}
                </Link>
                <span className="text-sm text-slate-500">{formatINR(item.priceInPaise)} each</span>
                <div className="mt-auto flex items-center gap-3 pt-2">
                  <div className="flex items-center rounded-lg border border-slate-300">
                    <button onClick={() => setQuantity(item.productId, item.quantity - 1)} className="px-2.5 py-1" aria-label="Decrease quantity">−</button>
                    <span className="min-w-8 text-center text-sm font-medium">{item.quantity}</span>
                    <button onClick={() => setQuantity(item.productId, item.quantity + 1)} className="px-2.5 py-1" aria-label="Increase quantity">+</button>
                  </div>
                  <button onClick={() => removeItem(item.productId)} className="text-sm text-red-600 hover:underline">
                    Remove
                  </button>
                </div>
              </div>
              <span className="font-bold text-slate-900">{formatINR(item.priceInPaise * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <button onClick={clear} className="mt-4 text-sm text-slate-500 hover:text-red-600">
          Clear cart
        </button>
      </section>

      <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold text-slate-900">Order summary</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{formatINR(totalInPaise)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Shipping</dt><dd>{shipping === 0 ? "Free" : formatINR(shipping)}</dd></div>
          <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900">
            <dt>Total</dt><dd>{formatINR(totalInPaise + shipping)}</dd>
          </div>
        </dl>
        <p className="mt-2 text-xs text-slate-400">Shipping is calculated again on the server at checkout. Free shipping on orders above ₹499.</p>
        <Link href="/checkout" className="mt-5 block rounded-lg bg-indigo-600 py-2.5 text-center font-medium text-white hover:bg-indigo-700">
          Proceed to checkout
        </Link>
      </aside>
    </div>
  );
}
