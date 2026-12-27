import Link from "next/link";
import {
  buildPageHref,
  pageRange,
  pageWindow,
} from "@/lib/pagination";

const linkClass =
  "min-w-9 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-center text-sm font-medium text-slate-700 hover:border-indigo-400 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-200";
const disabledClass =
  "min-w-9 cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-center text-sm font-medium text-slate-400";

/**
 * The one catalogue pagination bar, shared by All Products (/products)
 * and the dedicated search page (/search). Plain links, so paging
 * works without JavaScript and every page URL is shareable; the active
 * filters/sort ride along in the query string via buildPageHref.
 * Renders nothing for an empty result set, and just the
 * "Showing X–Y of Z" summary when everything fits on one page.
 */
export default function Pagination({
  basePath,
  params,
  page,
  pageSize,
  total,
  totalPages,
  itemLabel = "products",
}: {
  /** Page the links point at, e.g. "/products" or "/search". */
  basePath: string;
  /** Active filter/sort query values to preserve across pages. */
  params: Record<string, string | undefined>;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  itemLabel?: string;
}) {
  if (total <= 0) return null;
  const { from, to } = pageRange(page, pageSize, total);

  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-slate-500" aria-live="polite">
        Showing{" "}
        <span className="font-medium text-slate-700">
          {from}–{to}
        </span>{" "}
        of <span className="font-medium text-slate-700">{total}</span>{" "}
        {itemLabel}
        {totalPages > 1 && (
          <>
            {" "}
            · Page {page} of {totalPages}
          </>
        )}
      </p>

      {totalPages > 1 && (
        <nav aria-label="Catalogue pages" className="flex flex-wrap items-center gap-1.5">
          {page > 1 ? (
            <Link
              href={buildPageHref(basePath, params, page - 1)}
              rel="prev"
              aria-label="Previous page"
              className={linkClass}
            >
              ← Prev
            </Link>
          ) : (
            <span aria-disabled="true" className={disabledClass}>
              ← Prev
            </span>
          )}

          {pageWindow(page, totalPages).map((item, index) =>
            item === "ellipsis" ? (
              <span
                key={`ellipsis-${index}`}
                aria-hidden="true"
                className="px-1 text-sm text-slate-400"
              >
                …
              </span>
            ) : item === page ? (
              <span
                key={item}
                aria-current="page"
                aria-label={`Page ${item}, current page`}
                className="min-w-9 rounded-lg bg-indigo-600 px-3 py-1.5 text-center text-sm font-semibold text-white"
              >
                {item}
              </span>
            ) : (
              <Link
                key={item}
                href={buildPageHref(basePath, params, item)}
                aria-label={`Page ${item}`}
                className={linkClass}
              >
                {item}
              </Link>
            )
          )}

          {page < totalPages ? (
            <Link
              href={buildPageHref(basePath, params, page + 1)}
              rel="next"
              aria-label="Next page"
              className={linkClass}
            >
              Next →
            </Link>
          ) : (
            <span aria-disabled="true" className={disabledClass}>
              Next →
            </span>
          )}
        </nav>
      )}
    </div>
  );
}
