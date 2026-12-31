"use client";

import type { ColourVariant } from "@/db/schema";

/**
 * Small round colour swatches for a product's colour variants.
 * Display-only by default (seller/admin tables); pass `onSelect` to make
 * them buttons (product cards), where choosing a colour swaps the card
 * image to that colour's image. Clicking the selected colour again
 * clears the selection back to the main image.
 */
export default function ColourSwatches({
  variants,
  max = 5,
  selectedName = null,
  onSelect,
}: {
  variants: ColourVariant[];
  max?: number;
  selectedName?: string | null;
  onSelect?: (variant: ColourVariant | null) => void;
}) {
  if (!variants || variants.length === 0) return null;
  const shown = variants.slice(0, max);
  const extra = variants.length - shown.length;
  return (
    <span
      className="inline-flex items-center gap-1.5"
      aria-label={`Colours: ${variants.map((v) => v.name).join(", ")}`}
    >
      {shown.map((variant) =>
        onSelect ? (
          <button
            key={variant.name}
            type="button"
            title={variant.name}
            aria-label={`Show ${variant.name}`}
            aria-pressed={selectedName === variant.name}
            onClick={() =>
              onSelect(selectedName === variant.name ? null : variant)
            }
            className={`relative h-4 w-4 shrink-0 rounded-full border border-slate-300 transition after:absolute after:-inset-2.5 after:content-[''] hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 ${
              selectedName === variant.name
                ? "ring-2 ring-indigo-600 ring-offset-1"
                : ""
            }`}
            style={{ backgroundColor: variant.hex }}
          />
        ) : (
          <span
            key={variant.name}
            title={variant.name}
            className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300"
            style={{ backgroundColor: variant.hex }}
          />
        )
      )}
      {extra > 0 && (
        <span className="text-[11px] font-medium text-slate-500">+{extra}</span>
      )}
      {onSelect && selectedName && (
        <span className="truncate text-[11px] font-medium text-slate-500">
          {selectedName}
        </span>
      )}
    </span>
  );
}
