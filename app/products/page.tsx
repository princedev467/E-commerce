import Link from "next/link";
import { getCategories, getProducts } from "@/lib/data";
import ProductCard from "@/components/ProductCard";
import DbSetupNotice from "@/components/DbSetupNotice";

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
    products = await getProducts({
      search: params.search,
      category: params.category,
      minPrice: params.minPrice ? Number(params.minPrice) : undefined,
      maxPrice: params.maxPrice ? Number(params.maxPrice) : undefined,
      sort,
    });
    categories = await getCategories();
  } catch (error) {
    dbError = error instanceof Error ? error.message : "Unknown error";
  }

  if (dbError) return <DbSetupNotice message={dbError} />;

  return (
    <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
      <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
        <form method="get" className="space-y-5">
          <div>
            <label htmlFor="search" className="text-sm font-semibold text-slate-800">Search</label>
            <input
              id="search"
              name="search"
              defaultValue={params.search ?? ""}
              placeholder="Search products..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <span className="text-sm font-semibold text-slate-800">Category</span>
            <div className="mt-2 space-y-1.5 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" name="category" value="" defaultChecked={!params.category} />
                All categories
              </label>
              {categories.map((category) => (
                <label key={category} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="category"
                    value={category}
                    defaultChecked={params.category === category}
                  />
                  {category}
                </label>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="minPrice" className="text-sm font-semibold text-slate-800">Min ₹</label>
              <input
                id="minPrice"
                name="minPrice"
                type="number"
                min={0}
                defaultValue={params.minPrice ?? ""}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-2 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="maxPrice" className="text-sm font-semibold text-slate-800">Max ₹</label>
              <input
                id="maxPrice"
                name="maxPrice"
                type="number"
                min={0}
                defaultValue={params.maxPrice ?? ""}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-2 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label htmlFor="sort" className="text-sm font-semibold text-slate-800">Sort by</label>
            <select
              id="sort"
              name="sort"
              defaultValue={sort}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-2 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700">
            Apply filters
          </button>
          <Link href="/products" className="block text-center text-sm text-slate-500 hover:text-indigo-600">
            Clear all filters
          </Link>
        </form>
      </aside>

      <section>
        <h1 className="text-2xl font-bold text-slate-900">
          {params.category ?? "All products"}
          <span className="ml-2 text-base font-normal text-slate-500">
            {products.length} result{products.length === 1 ? "" : "s"}
          </span>
        </h1>
        {products.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
            No products match your filters. Try a different search or category.
          </p>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
