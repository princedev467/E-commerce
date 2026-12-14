"use client";

import { useState } from "react";
import type { ColourVariant } from "@/db/schema";
import ProductImageGallery from "./ProductImageGallery";

/**
 * Product-page showcase: the image gallery plus the colour-variant
 * picker. Choosing a colour that has its own image puts that image
 * first in the gallery; colours without an image keep the gallery as
 * the seller arranged it. Products with no variants show the plain
 * gallery.
 */
export default function ProductShowcase({
  images,
  name,
  variants,
}: {
  images: string[];
  name: string;
  variants: ColourVariant[];
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const variant = selected === null ? null : variants[selected];
  const galleryImages =
    variant?.imageUrl && !images.includes(variant.imageUrl)
      ? [variant.imageUrl, ...images]
      : variant?.imageUrl
        ? [variant.imageUrl, ...images.filter((u) => u !== variant.imageUrl)]
        : images;

  return (
    <div>
      <ProductImageGallery
        // Remount on colour change so the gallery starts on that
        // colour's image instead of keeping the previous position.
        key={variant ? `${variant.name}-${variant.imageUrl ?? ""}` : "default"}
        images={galleryImages}
        name={variant ? `${name} — ${variant.name}` : name}
      />
      {variants.length > 0 && (
        <div className="mt-5">
          <p className="text-sm font-medium text-slate-700">
            Colour:{" "}
            <span className="font-semibold text-slate-900">
              {variant ? variant.name : "Choose a colour"}
            </span>
          </p>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Colour variants">
            {variants.map((v, i) => (
              <button
                key={v.name}
                type="button"
                onClick={() => setSelected(selected === i ? null : i)}
                aria-pressed={selected === i}
                title={v.name}
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  selected === i
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600"
                    : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"
                }`}
              >
                <span
                  className="h-4 w-4 rounded-full border border-slate-300"
                  style={{ backgroundColor: v.hex }}
                />
                {v.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
