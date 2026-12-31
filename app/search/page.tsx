import type { Metadata } from "next";
import Link from "next/link";
import {
  getCategories,
  getProductCategoryCounts,
  getProducts,
  getProductsPage,
  type ProductsPage,
} from "@/lib/data";
import { parsePageParam } from "@/lib/pagination";
import { STORE } from "@/lib/store";
import ProductGrid from "@/components/ProductGrid";
import ProductFilterBar, { parseSort } from "@/components/ProductFilterBar";
import Pagination from "@/components/Pagination";
import RecentSearches from "@/components/RecentSearches";
import DbSetupNotice from "@/components/DbSetupNotice";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

/**
 * The search landing page is indexable; individual ?q= result pages
 * are not (they duplicate catalogue pages), so they are noindex
 * while still letting crawlers follow product links from them.
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const params = await searchParams;
  const query = (params.q ?? params.search)?.trim();
  const metadata = pageMetadata({
    title: query ? `Search results for "${query}"` : "Search",
    description: query
      ? `Products matching "${query}" at ${STORE.name}.`
      : `Search the ${STORE.name} catalogue by name, category or keyword.`,
    path: "/search",
  });
  return query ? { ...metadata, robots: { index: false, follow: true } } : metadata;
}

interface SearchParams {
  q?: string;
  /** Older links used ?search= — accept it as the same query. */
  search?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  inStock?: string;
  sort?: string;
  page?: string;
}

/**
 * Dedicated search page (Prince's queue): full results for a query with
 * the fixed product cards at 5 per row on desktop (responsive below),
 * relevance ranking by default, the shared horizontal filter bar, result
 * categories with counts, recent searches, and a helpful empty state.
 * Results are paginated like All Products (shared Pagination bar, page
 * in the URL, filters preserved). With no query it acts as a search
 * landing: browse categories from the database plus featured products,
 * all dynamic.
 */
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const query = (params.q ?? params.search ?? "").trim();
  const sort = parseSort(params.sort, query ? "relevance" : "newest");
  const hasFilters = Boolean(
    params.category ||
      params.minPrice ||
      params.maxPrice ||
      params.inStock === "1"
  );

  const isLanding = !query && !hasFilters;
  const filters = {
    search: query || undefined,
    category: params.category,
    minPrice: params.minPrice ? Number(params.minPrice) : undefined,
    maxPrice: params.maxPrice ? Number(params.maxPrice) : undefined,
    inStockOnly: params.inStock === "1",
    sort,
  };

  let products: Awaited<ReturnType<typeof getProducts>> = [];
  let result: ProductsPage | null = null;
  let categories: string[] = [];
  // Categories present in the full result set (every page), with counts.
  let resultCategories: { category: string; count: number }[] = [];
  let dbError: string | null = null;
  try {
    if (isLanding) {
      [products, categories] = await Promise.all([
        getProducts({ featuredOnly: true, sort: "rating" }),
        getCategories(),
      ]);
      // Landing page with no featured products yet: show the newest
      // instead of an empty grid.
      if (products.length === 0) {
        products = await getProducts({ sort: "newest" });
      }
    } else {
      [result, categories, resultCategories] = await Promise.all([
        getProductsPage(filters, parsePageParam(params.page)),
        getCategories(),
        getProductCategoryCounts(filters),
      ]);
      products = result.products;
    }
  } catch (error) {
    dbError = error instanceof Error ? error.message : "Unknown error";
  }

  if (dbError) return <DbSetupNotice message={dbError} />;

  const total = result?.total ?? products.length;

  const categoryHref = (category: string) => {
    const next = new URLSearchParams();
    if (query) next.set("q", query);
    next.set("category", category);
    return `/search?${next.toString()}`;
  };

  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">
        {query ? (
          <>
            Results for “{query}”
            <span className="ml-2 text-base font-normal text-slate-500">
              {total} result{total === 1 ? "" : "s"}
              {params.category ? ` in ${params.category}` : ""}
            </span>
          </>
        ) : isLanding ? (
          "Search products"
        ) : (
          <>
            {params.category ?? "All products"}
            <span className="ml-2 text-base font-normal text-slate-500">
              {total} result{total === 1 ? "" : "s"}
            </span>
          </>
        )}
      </h1>

      <RecentSearches currentQuery={query || undefined} />

      <ProductFilterBar
        action="/search"
        searchParamName="q"
        values={{
          search: query,
          category: params.category,
          minPrice: params.minPrice,
          maxPrice: params.maxPrice,
          inStockOnly: params.inStock === "1",
          sort,
        }}
        categories={categories}
        clearHref="/search"
        showRelevance={Boolean(query)}
        submitLabel="Search"
      />

      {isLanding && categories.length > 0 && (
        <div className="mt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Browse categories
          </h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {categories.map((category) => (
              <Link
                key={category}
                href={categoryHref(category)}
                className="rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
              >
                {category}
              </Link>
            ))}
          </div>
        </div>
      )}

      {!isLanding && products.length > 0 && resultCategories.length > 1 && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            In these results
          </span>
          {resultCategories.map(({ category, count }) => (
            <Link
              key={category}
              href={categoryHref(category)}
              aria-current={params.category === category ? "true" : undefined}
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                params.category === category
                  ? "bg-indigo-600 text-white"
                  : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
              }`}
            >
              {category} ({count})
            </Link>
          ))}
          {params.category && (
            <Link
              href={query ? `/search?q=${encodeURIComponent(query)}` : "/search"}
              className="text-xs font-medium text-slate-500 hover:text-indigo-600"
            >
              All categories
            </Link>
          )}
        </div>
      )}

      {isLanding && products.length > 0 && (
        <h2 className="mt-8 text-lg font-semibold text-slate-900">
          Featured products
        </h2>
      )}

      {products.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-slate-600">
            {query
              ? `No products match “${query}”${hasFilters ? " with these filters" : ""}.`
              : "No products match these filters."}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Check the spelling, try a shorter or more general word, or browse
            a category below.
          </p>
          {categories.length > 0 && (
            <div className="mt-4 flex flex-wrap justify-center gap-1.5">
              {categories.map((category) => (
                <Link
                  key={category}
                  href={`/products?category=${encodeURIComponent(category)}`}
                  className="rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
                >
                  {category}
                </Link>
              ))}
            </div>
          )}
          <Link
            href="/products"
            className="mt-5 inline-block rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Browse all products
          </Link>
        </div>
      ) : (
        <>
          <ProductGrid products={products} variant="search" className="mt-6" />
          {result && (
            <Pagination
              basePath="/search"
              params={{
                q: query || undefined,
                category: params.category,
                minPrice: params.minPrice,
                maxPrice: params.maxPrice,
                inStock: params.inStock === "1" ? "1" : undefined,
                sort: params.sort,
              }}
              page={result.page}
              pageSize={result.pageSize}
              total={result.total}
              totalPages={result.totalPages}
            />
          )}
        </>
      )}
    </section>
  );
}
