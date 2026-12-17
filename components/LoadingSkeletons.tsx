import { LogoMark } from "./Logo";
import { PRODUCT_GRID_CLASS, SEARCH_GRID_CLASS } from "./ProductGrid";
import { STORE } from "@/lib/store";

/**
 * Lightweight branded loading UI (CSS pulse only, no animation library):
 * the store logo plus skeleton placeholders shaped like the real content,
 * so page changes never look blank or broken.
 */
export function BrandLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className="flex flex-col items-center justify-center gap-3 py-24"
    >
      <span className="relative flex h-16 w-16 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-indigo-200/60" />
        <LogoMark className="relative h-14 w-14 animate-pulse" />
      </span>
      <p className="text-sm font-medium text-slate-500">
        {label} <span className="sr-only">{STORE.name}</span>
      </p>
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div aria-hidden className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="aspect-[4/3] animate-pulse bg-slate-200" />
      <div className="space-y-2 p-3">
        <div className="h-3 w-1/3 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
        <div className="h-3.5 w-1/2 animate-pulse rounded bg-slate-200" />
        <div className="flex items-center justify-between pt-1">
          <div className="h-5 w-16 animate-pulse rounded bg-slate-200" />
          <div className="h-8 w-16 animate-pulse rounded-lg bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({
  count = 10,
  variant = "default",
}: {
  count?: number;
  variant?: "default" | "search";
}) {
  return (
    <div
      role="status"
      aria-label="Loading products"
      className={variant === "search" ? SEARCH_GRID_CLASS : PRODUCT_GRID_CLASS}
    >
      {Array.from({ length: count }, (_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
}
