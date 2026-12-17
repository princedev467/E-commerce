"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Recent searches for the dedicated search page, kept in localStorage
 * (no sign-in needed, like recently viewed products). Records the current
 * query and shows the previous ones as chips; renders nothing when there
 * is no history yet.
 */
const STORAGE_KEY = "shopsphere:recent-searches";
const MAX_RECENT = 8;

function readRecent(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === "string")
      : [];
  } catch {
    return [];
  }
}

export default function RecentSearches({ currentQuery }: { currentQuery?: string }) {
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    const previous = readRecent();
    const query = currentQuery?.trim();
    if (query) {
      const next = [
        query,
        ...previous.filter((q) => q.toLowerCase() !== query.toLowerCase()),
      ].slice(0, MAX_RECENT);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage unavailable (private mode etc.) — history is optional.
      }
      setRecent(next.filter((q) => q.toLowerCase() !== query.toLowerCase()));
    } else {
      setRecent(previous);
    }
  }, [currentQuery]);

  if (recent.length === 0) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center gap-1.5">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        Recent searches
      </span>
      {recent.map((query) => (
        <Link
          key={query}
          href={`/search?q=${encodeURIComponent(query)}`}
          className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
        >
          {query}
        </Link>
      ))}
      <button
        type="button"
        onClick={() => {
          try {
            window.localStorage.removeItem(STORAGE_KEY);
          } catch {
            // Nothing to clear if storage is unavailable.
          }
          setRecent([]);
        }}
        className="text-xs font-medium text-slate-400 hover:text-indigo-600"
      >
        Clear
      </button>
    </div>
  );
}
