import Link from "next/link";
import { SearchIcon } from "./icons";

/**
 * The one horizontal catalogue filter bar, shared by All Products
 * (/products) and the dedicated search page (/search) so the two pages
 * never duplicate filter markup or sort options. Plain GET form: filters
 * live in the URL, so results are shareable and work without JavaScript.
 */
export const SORT_OPTIONS = [
  { value: "relevance", label: "Most relevant" },
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "rating", label: "Highest rated" },
  { value: "name", label: "Name A-Z" },
] as const;

export type CatalogueSort = (typeof SORT_OPTIONS)[number]["value"];

/** Validate a ?sort= value, falling back to the page's default sort. */
export function parseSort(
  value: string | undefined,
  fallback: CatalogueSort
): CatalogueSort {
  return SORT_OPTIONS.some((o) => o.value === value)
    ? (value as CatalogueSort)
    : fallback;
}

export interface CatalogueFilterValues {
  search?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  /** Hide out-of-stock products. */
  inStockOnly?: boolean;
  sort: CatalogueSort;
}

const fieldClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100";
const labelClass = "text-xs font-semibold uppercase tracking-wide text-slate-500";

export default function ProductFilterBar({
  action,
  searchParamName,
  values,
  categories,
  clearHref,
  showRelevance = false,
  submitLabel = "Apply filters",
}: {
  /** Page the GET form submits to, e.g. "/products" or "/search". */
  action: string;
  /** Query-string name for the search box on that page ("search" or "q"). */
  searchParamName: string;
  values: CatalogueFilterValues;
  /** Category names from the database — never hardcoded. */
  categories: string[];
  clearHref: string;
  /** Relevance only makes sense when there is a search term. */
  showRelevance?: boolean;
  submitLabel?: string;
}) {
  const sortOptions = showRelevance
    ? SORT_OPTIONS
    : SORT_OPTIONS.filter((o) => o.value !== "relevance");
  const hasFilters = Boolean(
    values.search ||
      values.category ||
      values.minPrice ||
      values.maxPrice ||
      values.inStockOnly
  );

  return (
    <form
      method="get"
      action={action}
      aria-label="Filter products"
      className="mt-5 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4"
    >
      <div className="min-w-52 flex-1">
        <label htmlFor="filter-search" className={labelClass}>Search</label>
        <div className="relative mt-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            id="filter-search"
            name={searchParamName}
            type="search"
            defaultValue={values.search ?? ""}
            placeholder="Search products…"
            className={`${fieldClass} pl-10`}
          />
        </div>
      </div>
      <div className="w-44">
        <label htmlFor="filter-category" className={labelClass}>Category</label>
        <select
          id="filter-category"
          name="category"
          defaultValue={values.category ?? ""}
          className={`${fieldClass} mt-1`}
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
      </div>
      <div className="w-28">
        <label htmlFor="filter-min-price" className={labelClass}>Min ₹</label>
        <input
          id="filter-min-price"
          name="minPrice"
          type="number"
          min={0}
          defaultValue={values.minPrice ?? ""}
          placeholder="0"
          className={`${fieldClass} mt-1`}
        />
      </div>
      <div className="w-28">
        <label htmlFor="filter-max-price" className={labelClass}>Max ₹</label>
        <input
          id="filter-max-price"
          name="maxPrice"
          type="number"
          min={0}
          defaultValue={values.maxPrice ?? ""}
          placeholder="Any"
          className={`${fieldClass} mt-1`}
        />
      </div>
      <div className="w-44">
        <label htmlFor="filter-sort" className={labelClass}>Sort by</label>
        <select
          id="filter-sort"
          name="sort"
          defaultValue={values.sort}
          className={`${fieldClass} mt-1`}
        >
          {sortOptions.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>
      <label className="flex cursor-pointer items-center gap-2 pb-2 text-sm font-medium text-slate-700">
        <input
          type="checkbox"
          name="inStock"
          value="1"
          defaultChecked={values.inStockOnly}
          className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
        />
        In stock only
      </label>
      <button
        type="submit"
        className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
      >
        {submitLabel}
      </button>
      {hasFilters && (
        <Link
          href={clearHref}
          className="pb-2 text-sm font-medium text-slate-500 hover:text-indigo-600"
        >
          Clear all
        </Link>
      )}
    </form>
  );
}
