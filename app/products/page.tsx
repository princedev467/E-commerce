import Link from "next/link";
import { getCategories, getProducts } from "@/lib/data";
import ProductGrid from "@/components/ProductGrid";
import DbSetupNotice from "@/components/DbSetupNotice";
import { SearchIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

interface SearchParams {
  search?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: string;
}

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "rating", label: "Highest rated" },
  { value: "name", label: "Name A-Z" },
] as const;

const fieldClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100";
const labelClass = "text-xs font-semibold uppercase tracking-wide text-slate-500";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const sort = (SORT_OPTIONS.some((o) => o.value === params.sort)
    ? params.sort
    : "newest") as (typeof SORT_OPTIONS)[number]["value"];

  let products: Awaited<ReturnType<typeof getProducts>> = [];
  let categories: string[] = [];
  let dbError: string | null = null;
  try {
    [products, categories] = await Promise.all([
      getProducts({
        search: params.search,
        category: params.category,
        minPrice: params.minPrice ? Number(params.minPrice) : undefined,
        maxPrice: params.maxPrice ? Number(params.maxPrice) : undefined,
        sort,
      }),
      getCategories(),
    ]);
  } catch (error) {
    dbError = error instanceof Error ? error.message : "Unknown error";
  }

  if (dbError) return <DbSetupNotice message={dbError} />;

  const hasFilters = Boolean(
    params.search || params.category || params.minPrice || params.maxPrice || params.sort
  );

  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">
        {params.search
          ? `Results for “${params.search}”`
          : (params.category ?? "All products")}
        <span className="ml-2 text-base font-normal text-slate-500">
          {products.length} result{products.length === 1 ? "" : "s"}
        </span>
      </h1>

      {/* Horizontal filter bar below the header — no left sidebar. */}
      <form
        method="get"
        aria-label="Filter products"
        className="mt-5 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4"
      >
        <div className="min-w-52 flex-1">
          <label htmlFor="search" className={labelClass}>Search</label>
          <div className="relative mt-1">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              id="search"
              name="search"
              type="search"
              defaultValue={params.search ?? ""}
              placeholder="Search products…"
              className={`${fieldClass} pl-10`}
            />
          </div>
        </div>
        <div className="w-44">
          <label htmlFor="category" className={labelClass}>Category</label>
          <select
            id="category"
            name="category"
            defaultValue={params.category ?? ""}
            className={`${fieldClass} mt-1`}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
        <div className="w-28">
          <label htmlFor="minPrice" className={labelClass}>Min ₹</label>
          <input
            id="minPrice"
            name="minPrice"
            type="number"
            min={0}
            defaultValue={params.minPrice ?? ""}
            placeholder="0"
            className={`${fieldClass} mt-1`}
          />
        </div>
        <div className="w-28">
          <label htmlFor="maxPrice" className={labelClass}>Max ₹</label>
          <input
            id="maxPrice"
            name="maxPrice"
            type="number"
            min={0}
            defaultValue={params.maxPrice ?? ""}
            placeholder="Any"
            className={`${fieldClass} mt-1`}
          />
        </div>
        <div className="w-44">
          <label htmlFor="sort" className={labelClass}>Sort by</label>
          <select id="sort" name="sort" defaultValue={sort} className={`${fieldClass} mt-1`}>
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Apply filters
        </button>
        {hasFilters && (
          <Link
            href="/products"
            className="pb-2 text-sm font-medium text-slate-500 hover:text-indigo-600"
          >
            Clear all
          </Link>
        )}
      </form>

      {products.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          No products match your filters. Try a different search or category.
        </p>
      ) : (
        <ProductGrid products={products} className="mt-6" />
      )}
    </section>
  );
}
