import { getCategories, getProducts } from "@/lib/data";
import ProductGrid from "@/components/ProductGrid";
import ProductFilterBar, { parseSort } from "@/components/ProductFilterBar";
import DbSetupNotice from "@/components/DbSetupNotice";

export const dynamic = "force-dynamic";

interface SearchParams {
  search?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  inStock?: string;
  sort?: string;
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const sort = parseSort(params.sort, params.search ? "relevance" : "newest");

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
        inStockOnly: params.inStock === "1",
        sort,
      }),
      getCategories(),
    ]);
  } catch (error) {
    dbError = error instanceof Error ? error.message : "Unknown error";
  }

  if (dbError) return <DbSetupNotice message={dbError} />;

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

      {/* Horizontal filter bar below the header — no left sidebar.
          Shared with the dedicated search page. */}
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
