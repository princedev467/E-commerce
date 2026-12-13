import { ProductGridSkeleton } from "@/components/LoadingSkeletons";

/** Catalogue loading state: filter-bar placeholder + product grid skeletons. */
export default function ProductsLoading() {
  return (
    <div role="status" aria-label="Loading products">
      <div aria-hidden className="h-8 w-56 animate-pulse rounded bg-slate-200" />
      <div
        aria-hidden
        className="mt-5 flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-4"
      >
        <div className="h-10 min-w-52 flex-1 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-10 w-40 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-10 w-28 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-10 w-28 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-10 w-40 animate-pulse rounded-lg bg-slate-200" />
      </div>
      <div className="mt-6">
        <ProductGridSkeleton />
      </div>
    </div>
  );
}
