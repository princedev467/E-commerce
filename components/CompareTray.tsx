"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  COMPARE_EVENT,
  MAX_COMPARE,
  clearCompare,
  compareHref,
  readCompare,
  removeFromCompare,
  type CompareItem,
} from "@/lib/compare";
import { CompareIcon, XIcon } from "./icons";

/**
 * Floating compare tray: appears as soon as one product is picked for
 * comparison, shows the picks with remove buttons, and links to the
 * side-by-side /compare page once at least two are chosen. Hidden on
 * the compare page itself, where the table already shows everything.
 */
export default function CompareTray() {
  const pathname = usePathname();
  const [items, setItems] = useState<CompareItem[]>([]);

  const refresh = useCallback(() => setItems(readCompare()), []);

  useEffect(() => {
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener(COMPARE_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(COMPARE_EVENT, refresh);
    };
  }, [refresh]);

  if (items.length === 0 || pathname === "/compare") return null;

  return (
    <div
      role="region"
      aria-label="Products selected for comparison"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-2xl items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur sm:inset-x-6"
    >
      <span className="hidden shrink-0 items-center gap-1.5 text-sm font-semibold text-slate-900 sm:flex">
        <CompareIcon className="h-5 w-5 text-indigo-600" />
        Compare ({items.length}/{MAX_COMPARE})
      </span>
      <ul className="flex min-w-0 flex-1 items-center gap-2">
        {items.map((item) => (
          <li key={item.id} className="relative shrink-0">
            <Image
              src={item.imageUrl}
              alt={item.name}
              title={item.name}
              width={44}
              height={44}
              className="h-11 w-11 rounded-lg object-cover ring-1 ring-slate-200"
            />
            <button
              type="button"
              onClick={() => setItems(removeFromCompare(item.id))}
              aria-label={`Remove ${item.name} from comparison`}
              className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-white shadow transition hover:bg-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <XIcon className="h-3 w-3" />
            </button>
          </li>
        ))}
        {items.length < 2 && (
          <li className="min-w-0 truncate text-sm text-slate-500">
            Add one more product to compare
          </li>
        )}
      </ul>
      <button
        type="button"
        onClick={() => {
          clearCompare();
          setItems([]);
        }}
        className="shrink-0 text-sm font-medium text-slate-500 hover:text-red-600 hover:underline"
      >
        Clear
      </button>
      {items.length >= 2 ? (
        <Link
          href={compareHref(items.map((item) => item.id))}
          className="shrink-0 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1"
        >
          Compare now
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className="shrink-0 cursor-not-allowed rounded-lg bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-400"
        >
          Compare now
        </span>
      )}
    </div>
  );
}
