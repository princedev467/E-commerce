"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  COMPARE_EVENT,
  MAX_COMPARE,
  readCompare,
  toggleCompare,
  type CompareItem,
} from "@/lib/compare";
import { CheckIcon, CompareIcon } from "./icons";

/**
 * "Add to compare" toggle, shared by product cards (icon) and the
 * product page (labelled). State comes from the device compare list
 * and stays in sync across cards, tabs and the compare tray.
 */
export default function CompareButton({
  product,
  showLabel = false,
}: {
  product: CompareItem;
  showLabel?: boolean;
}) {
  const [inCompare, setInCompare] = useState(false);
  const [fullNotice, setFullNotice] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refresh = useCallback(() => {
    setInCompare(readCompare().some((item) => item.id === product.id));
  }, [product.id]);

  useEffect(() => {
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener(COMPARE_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(COMPARE_EVENT, refresh);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [refresh]);

  function toggle() {
    const result = toggleCompare(product);
    setInCompare(result.items.some((item) => item.id === product.id));
    if (result.full) {
      setFullNotice(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setFullNotice(false), 2500);
    } else {
      setFullNotice(false);
    }
  }

  const label = inCompare
    ? `Remove ${product.name} from comparison`
    : `Add ${product.name} to comparison`;

  if (showLabel) {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={inCompare}
        aria-label={label}
        className={
          "inline-flex items-center gap-2 rounded-lg border px-5 py-2.5 font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 " +
          (inCompare
            ? "border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
            : "border-slate-300 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-600")
        }
      >
        {inCompare ? (
          <CheckIcon className="h-5 w-5" />
        ) : (
          <CompareIcon className="h-5 w-5" />
        )}
        <span className="text-sm" aria-live="polite">
          {fullNotice
            ? `Compare is full (${MAX_COMPARE} max)`
            : inCompare
              ? "In comparison"
              : "Compare"}
        </span>
      </button>
    );
  }

  return (
    <span className="relative flex flex-col items-end">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={inCompare}
        aria-label={label}
        title={inCompare ? "Remove from comparison" : "Add to comparison"}
        className={
          "flex h-10 w-10 items-center justify-center rounded-full shadow-sm ring-1 transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 " +
          (inCompare
            ? "bg-indigo-600 text-white ring-indigo-600"
            : "bg-white/90 text-slate-500 ring-slate-200 hover:text-indigo-600")
        }
      >
        {inCompare ? (
          <CheckIcon className="h-4.5 w-4.5" />
        ) : (
          <CompareIcon className="h-4.5 w-4.5" />
        )}
      </button>
      {fullNotice && (
        <span
          role="status"
          className="absolute right-0 top-full z-20 mt-1 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] font-medium text-white shadow"
        >
          Compare full ({MAX_COMPARE} max)
        </span>
      )}
    </span>
  );
}
