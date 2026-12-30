import { getCategories, getProductsPage, type ProductsPage } from "@/lib/data";
import { parsePageParam } from "@/lib/pagination";
import ProductGrid from "@/components/ProductGrid";
import ProductFilterBar, { parseSort } from "@/components/ProductFilterBar";
import Pagination from "@/components/Pagination";
import DbSetupNotice from "@/components/DbSetupNotice";
import { pageMetadata } from "@/lib/seo";
import { STORE } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "All Products",
  description: `Browse the full ${STORE.name} catalogue — filter by category and price, sort by rating or price, and add to cart in one tap.`,
  path: "/products",
});

interface SearchParams {
  search?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  inStock?: string;
  sort?: string;
  page?: string;
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const sort = parseSort(params.sort, params.search ? "relevance" : "newest");

  let result: ProductsPage | null = null;
  let categories: string[] = [];
  let dbError: string | null = null;
  try {
    [result, categories] = await Promise.all([
      getProductsPage(
        {
          search: params.search,
          category: params.category,
          minPrice: params.minPrice ? Number(params.minPrice) : undefined,
          maxPrice: params.maxPrice ? Number(params.maxPrice) : undefined,
          inStockOnly: params.inStock === "1",
          sort,
        },
        parsePageParam(params.page)
      ),
      getCategories(),
    ]);
  } catch (error) {
    dbError = error instanceof Error ? error.message : "Unknown error";
  }

  if (dbError || !result) return <DbSetupNotice message={dbError ?? "Unknown error"} />;

  const { products, total, page, pageSize, totalPages } = result;

  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">
        {params.search
          ? `Results for “${params.search}”`
          : (params.category ?? "All products")}
        <span className="ml-2 text-base font-normal text-slate-500">
          {total} result{total === 1 ? "" : "s"}
        </span>
      </h1>

      {/* Horizontal filter bar below the header — no left sidebar.
          Shared with the dedicated search page. Submitting it carries
          no page number, so changing filters starts again at page 1. */}
      <ProductFilterBar
        action="/products"
        searchParamName="search"
        values={{
          search: params.search,
          category: params.category,
          minPrice: params.minPrice,
          maxPrice: params.maxPrice,
          inStockOnly: params.inStock === "1",
          sort,
        }}
        categories={categories}
        clearHref="/products"
        showRelevance={Boolean(params.search)}
      />

      {total === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          No products match your filters. Try a different search or category.
        </p>
      ) : (
        <>
          <ProductGrid products={products} className="mt-6" />
          <Pagination
            basePath="/products"
            params={{
              search: params.search,
              category: params.category,
              minPrice: params.minPrice,
              maxPrice: params.maxPrice,
              inStock: params.inStock === "1" ? "1" : undefined,
              sort: params.sort,
            }}
            page={page}
            pageSize={pageSize}
            total={total}
            totalPages={totalPages}
          />
        </>
      )}
    </section>
  );
}
