"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useCart } from "@/components/CartContext";
import { formatINR } from "@/lib/format";

export default function CheckoutPage() {
  const { items, totalInPaise, clear } = useCart();
  const [error, setError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const [orderId, setOrderId] = useState<number | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    description: string;
    discountInPaise: number;
  } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const discountInPaise = appliedCoupon?.discountInPaise ?? 0;
  const payableInPaise = totalInPaise - discountInPaise;

  async function applyCoupon() {
    const code = couponInput.trim();
    if (!code) return;
    setCouponError(null);
    setApplyingCoupon(true);
    try {
      const res = await fetch(
        `/api/coupons/validate?code=${encodeURIComponent(code)}&subtotal=${totalInPaise}`
      );
      const data = await res.json();
      if (!res.ok) {
        setCouponError(data.error ?? "Could not apply this coupon");
        return;
      }
      setAppliedCoupon({
        code: data.coupon.code,
        description: data.coupon.description,
        discountInPaise: data.discountInPaise,
      });
    } catch {
      setCouponError("Could not check the coupon. Please try again.");
    } finally {
      setApplyingCoupon(false);
    }
  }

  function removeCoupon() {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError(null);
  }

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (!data.user) window.location.href = "/signin?next=/checkout";
        else setCheckingAuth(false);
      })
      .catch(() => setCheckingAuth(false));
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPlacing(true);
    const form = new FormData(e.currentTarget);
    const payload = {
      items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      paymentMethod: String(form.get("paymentMethod")),
      couponCode: appliedCoupon?.code,
      shippingName: String(form.get("shippingName")),
      shippingAddress: String(form.get("shippingAddress")),
      shippingCity: String(form.get("shippingCity")),
      shippingPincode: String(form.get("shippingPincode")),
    };
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setPlacing(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not place your order. Please try again.");
      return;
    }
    const data = await res.json();
    setOrderId(data.order.id);
    clear();
  }

  if (checkingAuth) return <p className="py-16 text-center text-slate-500">Checking your session...</p>;

  if (orderId) {
    return (
      <div className="mx-auto max-w-xl py-12 text-center">
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-8">
          <h1 className="text-2xl font-bold text-emerald-800">Order placed successfully!</h1>
          <p className="mt-2 text-emerald-700">Your order number is <strong>#{orderId}</strong>.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={`/orders/${orderId}`} className="rounded-lg bg-emerald-600 px-5 py-2.5 font-medium text-white hover:bg-emerald-700">
              Track your order
            </Link>
            <Link href="/orders" className="rounded-lg border border-emerald-300 bg-white px-5 py-2.5 font-medium text-emerald-800 hover:bg-emerald-100">
              View my orders
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Nothing to check out</h1>
        <p className="mt-2 text-slate-500">Your cart is empty.</p>
        <Link href="/products" className="mt-6 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700">
          Browse products
        </Link>
      </div>
    );
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none";

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-6">
        <h1 className="text-2xl font-bold text-slate-900">Checkout</h1>
        {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <h2 className="mt-6 font-semibold text-slate-800">Shipping details</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <input name="shippingName" required placeholder="Full name" className={inputClass} />
          <input name="shippingPincode" required pattern="[0-9]{6}" placeholder="PIN code (6 digits)" className={inputClass} />
          <input name="shippingAddress" required placeholder="Address (house, street, area)" className={`${inputClass} sm:col-span-2`} />
          <input name="shippingCity" required placeholder="City" className={inputClass} />
        </div>

        <h2 className="mt-6 font-semibold text-slate-800">Payment method</h2>
        <div className="mt-3 space-y-2 text-sm">
          <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
            <input type="radio" name="paymentMethod" value="card" defaultChecked /> Card (simulated payment)
          </label>
          <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
            <input type="radio" name="paymentMethod" value="upi" /> UPI (simulated payment)
          </label>
          <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
            <input type="radio" name="paymentMethod" value="cod" /> Cash on delivery
          </label>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          Card/UPI payments run through the built-in simulated payment step for this demo project and are recorded as paid.
        </p>

        <button type="submit" disabled={placing} className="mt-6 w-full rounded-lg bg-indigo-600 py-3 font-medium text-white hover:bg-indigo-700 disabled:bg-slate-300">
          {placing ? "Placing order..." : `Place order · ${formatINR(payableInPaise)}`}
        </button>
      </form>

      <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold text-slate-900">Your items</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {items.map((i) => (
            <li key={i.productId} className="flex justify-between gap-3">
              <span className="text-slate-600">{i.name} × {i.quantity}</span>
              <span className="font-medium">{formatINR(i.priceInPaise * i.quantity)}</span>
            </li>
          ))}
        </ul>

        <div className="mt-5 border-t border-slate-200 pt-4">
          <h3 className="text-sm font-semibold text-slate-800">Coupon code</h3>
          {appliedCoupon ? (
            <div className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-emerald-800">{appliedCoupon.code}</span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-xs font-medium text-emerald-700 underline hover:text-emerald-900"
                >
                  Remove
                </button>
              </div>
              <p className="mt-0.5 text-xs text-emerald-700">{appliedCoupon.description}</p>
            </div>
          ) : (
            <>
              <div className="mt-2 flex gap-2">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      applyCoupon();
                    }
                  }}
                  placeholder="e.g. WELCOME10"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase placeholder:normal-case focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={applyCoupon}
                  disabled={applyingCoupon || !couponInput.trim()}
                  className="shrink-0 rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900 disabled:bg-slate-300"
                >
                  {applyingCoupon ? "Checking..." : "Apply"}
                </button>
              </div>
              {couponError && <p className="mt-2 text-xs text-red-600">{couponError}</p>}
              <p className="mt-2 text-xs text-slate-400">
                Try WELCOME10 for 10% off orders over ₹499, or FLAT100 for ₹100 off orders over ₹999.
              </p>
            </>
          )}
        </div>

        <div className="mt-4 space-y-1.5 border-t border-slate-200 pt-3 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span><span>{formatINR(totalInPaise)}</span>
          </div>
          {appliedCoupon && (
            <div className="flex justify-between text-emerald-700">
              <span>Coupon {appliedCoupon.code}</span>
              <span>− {formatINR(discountInPaise)}</span>
            </div>
          )}
        </div>
        <div className="mt-3 flex justify-between border-t border-slate-200 pt-3 font-bold text-slate-900">
          <span>Total</span><span>{formatINR(payableInPaise)}</span>
        </div>
      </aside>
    </div>
  );
}
