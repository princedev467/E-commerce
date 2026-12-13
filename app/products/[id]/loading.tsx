/** Product page loading state: gallery + details skeletons. */
export default function ProductLoading() {
  return (
    <div role="status" aria-label="Loading product" className="grid gap-10 md:grid-cols-2">
      <div aria-hidden>
        <div className="aspect-[4/3] animate-pulse rounded-2xl bg-slate-200" />
        <div className="mt-3 flex gap-3">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-16 w-20 animate-pulse rounded-lg bg-slate-200" />
          ))}
        </div>
      </div>
      <div aria-hidden className="space-y-4">
        <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
        <div className="h-9 w-full animate-pulse rounded bg-slate-200" />
        <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
        <div className="h-8 w-32 animate-pulse rounded bg-slate-200" />
        <div className="h-24 w-full animate-pulse rounded bg-slate-200" />
        <div className="flex gap-3">
          <div className="h-11 w-36 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-11 w-36 animate-pulse rounded-lg bg-slate-200" />
        </div>
      </div>
    </div>
  );
}
