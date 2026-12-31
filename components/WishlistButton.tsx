"use client";

import { useEffect, useState } from "react";
import { HeartIcon } from "./icons";
import { WISHLIST_CHANGED_EVENT } from "@/lib/store";

export default function WishlistButton({
  productId,
  showLabel = false,
  onRemoved,
}: {
  productId: number;
  showLabel?: boolean;
  onRemoved?: (productId: number) => void;
}) {
  const [wishlisted, setWishlisted] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/wishlist?productId=${productId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) setWishlisted(Boolean(data.wishlisted));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [productId]);

  async function toggle() {
    if (busy) return;
    setBusy(true);
    try {
      if (wishlisted) {
        const res = await fetch(`/api/wishlist?productId=${productId}`, {
          method: "DELETE",
        });
        if (res.status === 401) {
          window.location.href = `/signin?next=${encodeURIComponent(window.location.pathname)}`;
          return;
        }
        if (res.ok) {
          setWishlisted(false);
          window.dispatchEvent(new CustomEvent(WISHLIST_CHANGED_EVENT, { detail: -1 }));
          onRemoved?.(productId);
        }
      } else {
        const res = await fetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        });
        if (res.status === 401) {
          window.location.href = `/signin?next=${encodeURIComponent(window.location.pathname)}`;
          return;
        }
        if (res.ok || res.status === 409) {
          setWishlisted(true);
          if (res.ok) {
            window.dispatchEvent(new CustomEvent(WISHLIST_CHANGED_EVENT, { detail: 1 }));
          }
        }
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={wishlisted}
      aria-label={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
      title={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
      className={
        showLabel
          ? "rounded-lg border px-5 py-2.5 font-medium transition disabled:opacity-60 " +
            (wishlisted
              ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
              : "border-slate-300 bg-white text-slate-700 hover:border-rose-300 hover:text-rose-600")
          : "flex h-10 w-10 items-center justify-center rounded-full bg-white/90 shadow-sm ring-1 ring-slate-200 transition hover:scale-110 disabled:opacity-60 " +
            (wishlisted ? "text-rose-600" : "text-slate-500 hover:text-rose-500")
      }
    >
      <HeartIcon filled={wishlisted} className={showLabel ? "inline h-5 w-5 align-[-3px]" : "h-5 w-5"} />
      {showLabel && <span className="ml-2 text-sm">{wishlisted ? "Saved" : "Save for later"}</span>}
    </button>
  );
}
