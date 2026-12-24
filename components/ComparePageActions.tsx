"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  clearCompare,
  compareHref,
  readCompare,
  removeFromCompare,
  setCompare,
  type CompareItem,
} from "@/lib/compare";
import { XIcon } from "./icons";

/**
 * Keeps the device compare list in step with the products the
 * /compare page is showing, so opening a shared comparison link
 * makes it your list (and dead product ids drop out of the tray).
 */
export function CompareSync({ items }: { items: CompareItem[] }) {
  useEffect(() => {
    setCompare(items);
    // Items come from the server render for this URL; sync once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

/** Remove one product from the comparison table and the URL. */
export function CompareRemoveButton({
  productId,
  productName,
  remainingIds,
}: {
  productId: number;
  productName: string;
  remainingIds: number[];
}) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        removeFromCompare(productId);
        router.replace(compareHref(remainingIds));
      }}
      aria-label={`Remove ${productName} from comparison`}
      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition hover:text-red-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
    >
      <XIcon className="h-3.5 w-3.5" /> Remove
    </button>
  );
}

/** Clear the whole comparison and return to the empty state. */
export function CompareClearButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        clearCompare();
        router.replace("/compare");
      }}
      className="text-sm font-medium text-slate-500 hover:text-red-600 hover:underline"
    >
      Clear comparison
    </button>
  );
}

/**
 * /compare with no ids in the URL: if this device already has picks,
 * go to their shareable URL; otherwise explain how to start.
 */
export function CompareFromStorage() {
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const items = readCompare();
    if (items.length > 0) {
      router.replace(compareHref(items.map((item) => item.id)));
    } else {
      setChecked(true);
    }
  }, [router]);

  if (!checked) {
    return <p className="text-slate-500">Loading your comparison…</p>;
  }

  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <h2 className="text-lg font-semibold text-slate-900">
        Nothing to compare yet
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
        Tap the compare icon on any product card (or the Compare button on a
        product page) to pick up to four products, then see them side by
        side here — price, rating, stock and colours.
      </p>
      <Link
        href="/products"
        className="mt-5 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
      >
        Browse products
      </Link>
    </div>
  );
}
