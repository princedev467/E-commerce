"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { SearchIcon, XIcon } from "./icons";
import { formatINR } from "@/lib/format";

interface Suggestion {
  id: number;
  name: string;
  category: string;
  priceInPaise: number;
  imageUrl: string;
  averageRating: number;
  reviewCount: number;
}

interface SuggestionsResponse {
  suggestions: Suggestion[];
  categories: string[];
  total: number;
}

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 200;

export default function SearchAutocomplete({ className = "" }: { className?: string }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  // Index into the suggestion list; suggestions.length means the
  // "See all results" footer row is highlighted.
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < MIN_QUERY_LENGTH) {
      abortRef.current?.abort();
      setSuggestions([]);
      setCategories([]);
      setTotal(0);
      setLoading(false);
      setActiveIndex(-1);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const res = await fetch(
          `/api/search/suggestions?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Suggestions request failed");
        const data = (await res.json()) as SuggestionsResponse;
        setSuggestions(data.suggestions);
        setCategories(data.categories);
        setTotal(data.total);
        setActiveIndex(-1);
        setOpen(true);
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setSuggestions([]);
          setCategories([]);
          setTotal(0);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const hasResults = suggestions.length > 0 || categories.length > 0;
  const showEmpty =
    open &&
    !loading &&
    query.trim().length >= MIN_QUERY_LENGTH &&
    !hasResults;

  function goToSearch() {
    const trimmed = query.trim();
    if (trimmed.length === 0) return;
    window.location.href = `/search?q=${encodeURIComponent(trimmed)}`;
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      setActiveIndex((prev) =>
        prev < suggestions.length ? prev + 1 : prev
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (event.key === "Enter") {
      if (activeIndex >= 0 && activeIndex < suggestions.length) {
        event.preventDefault();
        window.location.href = `/products/${suggestions[activeIndex].id}`;
      } else if (activeIndex === suggestions.length && hasResults) {
        event.preventDefault();
        goToSearch();
      } else {
        goToSearch();
      }
    } else if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const listboxId = `search-suggestions-${uid}`;

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <div className="relative">
<SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            if (query.trim().length >= MIN_QUERY_LENGTH) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search products…"
          aria-label="Search products"
          aria-expanded={open && (hasResults || showEmpty)}
          aria-controls={listboxId}
          aria-activedescendant={
            activeIndex >= 0 && activeIndex < suggestions.length
              ? `suggestion-${uid}-${suggestions[activeIndex].id}`
              : undefined
          }
          role="combobox"
          autoComplete="off"
          className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-10 pr-8 text-sm text-slate-900 placeholder:text-slate-500 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              setOpen(false);
            }}
            className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            <XIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && (hasResults || showEmpty) && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
        >
          {loading && suggestions.length === 0 && (
            <p className="px-4 py-3 text-sm text-slate-500">Searching…</p>
          )}

          {categories.length > 0 && (
            <div className="border-b border-slate-100 px-4 pb-2 pt-3">
              <p className="pb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Categories
              </p>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((category) => (
                  <Link
                    key={category}
                    href={`/products?category=${encodeURIComponent(category)}`}
                    onClick={() => setOpen(false)}
                    className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                  >
                    {category}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {suggestions.map((suggestion, index) => (
            <Link
              key={suggestion.id}
              id={`suggestion-${uid}-${suggestion.id}`}
              href={`/products/${suggestion.id}`}
              role="option"
              aria-selected={index === activeIndex}
              onClick={() => setOpen(false)}
              onMouseEnter={() => setActiveIndex(index)}
              className={`flex items-center gap-3 px-4 py-2.5 ${
                index === activeIndex ? "bg-indigo-50" : ""
              }`}
            >
              <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                <Image
                  src={suggestion.imageUrl}
                  alt=""
                  fill
                  sizes="40px"
                  className="object-cover"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-slate-900">
                  {suggestion.name}
                </span>
                <span className="block text-xs text-slate-500">
                  {suggestion.category}
                  {suggestion.averageRating > 0 &&
                    ` · ★ ${suggestion.averageRating.toFixed(1)} (${suggestion.reviewCount})`}
                </span>
              </span>
              <span className="shrink-0 text-sm font-semibold text-slate-900">
                {formatINR(suggestion.priceInPaise)}
              </span>
            </Link>
          ))}

          {showEmpty && (
            <p className="px-4 py-3 text-sm text-slate-500">
              No products match “{query.trim()}”. Try a different search.
            </p>
          )}

          {hasResults && (
            <Link
              href={`/search?q=${encodeURIComponent(query.trim())}`}
              role="option"
              aria-selected={activeIndex === suggestions.length}
              onClick={() => setOpen(false)}
              onMouseEnter={() => setActiveIndex(suggestions.length)}
              className={`block border-t border-slate-100 px-4 py-2.5 text-center text-sm font-medium text-indigo-600 hover:bg-indigo-50 ${
                activeIndex === suggestions.length ? "bg-indigo-50" : ""
              }`}
            >
              See all {total} result{total === 1 ? "" : "s"} for “{query.trim()}”
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
