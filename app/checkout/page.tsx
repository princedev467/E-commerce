"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useCart } from "@/components/CartContext";
import { useCartStock } from "@/components/useCartStock";
import { formatINR } from "@/lib/format";
import { cartStockIssueLabel } from "@/lib/stock";
import type { SavedAddress } from "@/db/schema";
import {
  GIFT_MESSAGE_MAX_LENGTH,
  giftWrapFeeInPaise,
} from "@/lib/gift";
import { GiftIcon } from "@/components/icons";

interface ShippingForm {
  shippingName: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPincode: string;
}

const emptyShipping: ShippingForm = {
  shippingName: "",
  shippingAddress: "",
  shippingCity: "",
  shippingPincode: "",
};

function shippingFromSaved(address: SavedAddress): ShippingForm {
  return {
    shippingName: address.fullName,
    shippingAddress: address.address,
    shippingCity: address.city,
    shippingPincode: address.pincode,
  };
}

export default function CheckoutPage() {
  const { items, totalInPaise, clear } = useCart();
  const { issues: stockIssues } = useCartStock();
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
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  // Saved address chosen for this order, or "new" for a typed address.
  const [selectedAddressId, setSelectedAddressId] = useState<
    number | "new"
  >("new");
  const [shipping, setShipping] = useState<ShippingForm>(emptyShipping);
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");
  const [saveAddress, setSaveAddress] = useState(false);
  const [saveLabel, setSaveLabel] = useState("");

  const discountInPaise = appliedCoupon?.discountInPaise ?? 0;
  const giftFeeInPaise = giftWrapFeeInPaise(giftWrap);
  const payableInPaise = totalInPaise - discountInPaise + giftFeeInPaise;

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
    // Pre-select the buyer's default saved address, if they have one.
    fetch("/api/addresses")
      .then((r) => (r.ok ? r.json() : { addresses: [] }))
      .then((data) => {
        const addresses: SavedAddress[] = data.addresses ?? [];
        setSavedAddresses(addresses);
        const preferred =
          addresses.find((a) => a.isDefault) ?? addresses[0];
        if (preferred) {
          setSelectedAddressId(preferred.id);
          setShipping(shippingFromSaved(preferred));
        }
      })
      .catch(() => {});
  }, []);

  function chooseSavedAddress(address: SavedAddress) {
    setSelectedAddressId(address.id);
    setShipping(shippingFromSaved(address));
    setSaveAddress(false);
  }

  function chooseNewAddress() {
    setSelectedAddressId("new");
    setShipping(emptyShipping);
  }

  // Offer "save for next time" for a typed address, or when the buyer
  // edited the fields away from the saved address they picked.
  const selectedSaved = savedAddresses.find(
    (a) => a.id === selectedAddressId
  );
  const shippingDiffersFromSaved =
    !selectedSaved ||
    JSON.stringify(shipping) !==
      JSON.stringify(shippingFromSaved(selectedSaved));

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPlacing(true);
    const form = new FormData(e.currentTarget);
    const payload = {
      items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      paymentMethod: String(form.get("paymentMethod")),
      couponCode: appliedCoupon?.code,
      giftWrap,
      giftMessage: giftMessage.trim() || undefined,
      ...shipping,
      saveAddressLabel:
        saveAddress && shippingDiffersFromSaved
          ? saveLabel.trim() || "Home"
          : undefined,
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
        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {stockIssues.length > 0 && (
          <div role="alert" className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <p className="font-semibold">Stock has changed — this order cannot be placed as-is:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {stockIssues.map((issue) => (
                <li key={issue.productId}>{cartStockIssueLabel(issue)}</li>
              ))}
            </ul>
            <Link href="/cart" className="mt-1 inline-block font-medium text-indigo-700 hover:underline">
              Go to your cart to adjust quantities
            </Link>
          </div>
        )}

        <h2 className="mt-6 font-semibold text-slate-800">Shipping details</h2>
        {savedAddresses.length > 0 && (
          <div className="mt-3 space-y-2 text-sm">
            {savedAddresses.map((address) => (
              <label
                key={address.id}
                className={`flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 ${
                  selectedAddressId === address.id
                    ? "border-indigo-400 bg-indigo-50"
                    : "border-slate-200"
                }`}
              >
                <input
                  type="radio"
                  name="savedAddress"
                  checked={selectedAddressId === address.id}
                  onChange={() => chooseSavedAddress(address)}
                  className="mt-0.5"
                />
                <span>
                  <span className="font-medium text-slate-800">
                    {address.label}
                  </span>
                  {address.isDefault && (
                    <span className="ml-2 rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700">
                      Default
                    </span>
                  )}
                  <span className="block text-slate-500">
                    {address.fullName}, {address.address}, {address.city} —{" "}
                    {address.pincode}
                  </span>
                </span>
              </label>
            ))}
            <label
              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 ${
                selectedAddressId === "new"
                  ? "border-indigo-400 bg-indigo-50"
                  : "border-slate-200"
              }`}
            >
              <input
                type="radio"
                name="savedAddress"
                checked={selectedAddressId === "new"}
                onChange={chooseNewAddress}
              />
              <span className="font-medium text-slate-800">
                Use a new address
              </span>
            </label>
            <Link
              href="/account/addresses"
              className="inline-block text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              Manage saved addresses
            </Link>
          </div>
        )}
        {/* Visible labels (not placeholder-only) + autocomplete tokens so
            browsers/password managers can fill the address and screen
            readers announce each field by name. */}
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="shippingName" className="text-sm font-medium text-slate-700">
              Full name
            </label>
            <input
              id="shippingName"
              name="shippingName"
              autoComplete="name"
              value={shipping.shippingName}
              onChange={(e) =>
                setShipping({ ...shipping, shippingName: e.target.value })
              }
              required
              placeholder="Full name"
              className={`${inputClass} mt-1`}
            />
          </div>
          <div>
            <label htmlFor="shippingPincode" className="text-sm font-medium text-slate-700">
              PIN code
            </label>
            <input
              id="shippingPincode"
              name="shippingPincode"
              autoComplete="postal-code"
              value={shipping.shippingPincode}
              onChange={(e) =>
                setShipping({ ...shipping, shippingPincode: e.target.value })
              }
              required
              pattern="[0-9]{6}"
              inputMode="numeric"
              placeholder="PIN code (6 digits)"
              className={`${inputClass} mt-1`}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="shippingAddress" className="text-sm font-medium text-slate-700">
              Address
            </label>
            <input
              id="shippingAddress"
              name="shippingAddress"
              autoComplete="street-address"
              value={shipping.shippingAddress}
              onChange={(e) =>
                setShipping({ ...shipping, shippingAddress: e.target.value })
              }
              required
              placeholder="Address (house, street, area)"
              className={`${inputClass} mt-1`}
            />
          </div>
          <div>
            <label htmlFor="shippingCity" className="text-sm font-medium text-slate-700">
              City
            </label>
            <input
              id="shippingCity"
              name="shippingCity"
              autoComplete="address-level2"
              value={shipping.shippingCity}
              onChange={(e) =>
                setShipping({ ...shipping, shippingCity: e.target.value })
              }
              required
              placeholder="City"
              className={`${inputClass} mt-1`}
            />
          </div>
        </div>
        {shippingDiffersFromSaved && (
          <div className="mt-3 text-sm">
            <label className="flex items-center gap-2 text-slate-700">
              <input
                type="checkbox"
                checked={saveAddress}
                onChange={(e) => setSaveAddress(e.target.checked)}
              />
              Save this address for next time
            </label>
            {saveAddress && (
              <input
                aria-label="Label for this saved address"
                value={saveLabel}
                onChange={(e) => setSaveLabel(e.target.value)}
                maxLength={40}
                placeholder="Label (e.g. Home, Office)"
                className={`${inputClass} mt-2 sm:max-w-xs`}
              />
            )}
          </div>
        )}

        <h2 className="mt-6 flex items-center gap-2 font-semibold text-slate-800">
          <GiftIcon className="h-5 w-5 text-pink-600" /> Gift options
        </h2>
        <div className="mt-3 space-y-3 text-sm">
          <label
            className={`flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 ${
              giftWrap ? "border-pink-300 bg-pink-50" : "border-slate-200"
            }`}
          >
            <input
              type="checkbox"
              checked={giftWrap}
              onChange={(e) => setGiftWrap(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              <span className="font-medium text-slate-800">
                Gift wrap this order · {formatINR(giftWrapFeeInPaise(true))}
              </span>
              <span className="block text-slate-500">
                One flat fee for the whole order, added after any coupon
                discount.
              </span>
            </span>
          </label>
          <div>
            <label
              htmlFor="giftMessage"
              className="font-medium text-slate-700"
            >
              Gift message (free, optional)
            </label>
            <textarea
              id="giftMessage"
              value={giftMessage}
              onChange={(e) => setGiftMessage(e.target.value)}
              maxLength={GIFT_MESSAGE_MAX_LENGTH}
              rows={3}
              placeholder="Write a short message for the gift card…"
              aria-describedby="giftMessageCount"
              className={`${inputClass} mt-1.5 resize-none`}
            />
            <p id="giftMessageCount" className="mt-1 text-right text-xs text-slate-500">
              {giftMessage.length}/{GIFT_MESSAGE_MAX_LENGTH}
            </p>
          </div>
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
        <p className="mt-2 text-xs text-slate-500">
          Card/UPI payments run through the built-in simulated payment step for this demo project and are recorded as paid.
        </p>

        <button type="submit" disabled={placing || stockIssues.length > 0} className="mt-6 w-full rounded-lg bg-indigo-600 py-3 font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300">
          {placing
            ? "Placing order..."
            : stockIssues.length > 0
              ? "Fix stock issues in your cart first"
              : `Place order · ${formatINR(payableInPaise)}`}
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
                <label htmlFor="couponCode" className="sr-only">
                  Coupon code
                </label>
                <input
                  id="couponCode"
                  name="couponCode"
                  autoComplete="off"
                  aria-invalid={couponError ? true : undefined}
                  aria-describedby={couponError ? "couponError" : undefined}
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
              {couponError && (
                <p id="couponError" role="alert" className="mt-2 text-xs text-red-700">
                  {couponError}
                </p>
              )}
              <p className="mt-2 text-xs text-slate-500">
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
          {giftWrap && (
            <div className="flex justify-between text-slate-600">
              <span>Gift wrapping</span>
              <span>{formatINR(giftFeeInPaise)}</span>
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
