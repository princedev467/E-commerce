import { ProductGridSkeleton } from "@/components/LoadingSkeletons";

/** Search loading state: filter-bar placeholder + 5-per-row grid skeletons. */
export default function SearchLoading() {
  return (
    <div role="status" aria-label="Searching products">
      <div aria-hidden className="h-8 w-64 animate-pulse rounded bg-slate-200" />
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
        <ProductGridSkeleton variant="search" count={15} />
      </div>
    </div>
  );
}
