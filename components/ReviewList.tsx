"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Stars } from "@/components/ProductCard";
import { ThumbsUpIcon } from "@/components/icons";
import { REVIEW_SORT_OPTIONS, type ReviewSort } from "@/lib/validation";

export interface ReviewListItem {
  id: number;
  rating: number;
  comment: string;
  createdAt: string;
  userName: string;
  helpfulCount: number;
  votedByViewer: boolean;
  isOwn: boolean;
}

/**
 * Reviews on the product page: sort picker (kept in the URL so the
 * server returns the reviews already ordered) plus a "Helpful"
 * button per review. Buyers can vote once per review and click again
 * to remove the vote; nobody can vote for their own review.
 */
export default function ReviewList({
  productId,
  reviews: initialReviews,
  sort,
  viewer,
}: {
  productId: number;
  reviews: ReviewListItem[];
  sort: ReviewSort;
  viewer: { signedIn: boolean; canVote: boolean };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [reviews, setReviews] = useState(initialReviews);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  function changeSort(next: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "helpful") params.delete("reviewSort");
    else params.set("reviewSort", next);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }

  async function toggleHelpful(review: ReviewListItem) {
    if (busyId !== null) return;
    setBusyId(review.id);
    setError(null);
    try {
      const res = await fetch(
        `/api/products/${productId}/reviews/${review.id}/helpful`,
        { method: "POST" }
      );
      if (res.status === 401) {
        window.location.href = `/signin?next=${encodeURIComponent(pathname)}`;
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Could not save your vote. Please try again.");
        return;
      }
      setReviews((current) =>
        current.map((r) =>
          r.id === review.id
            ? {
                ...r,
                helpfulCount: data.helpfulCount,
                votedByViewer: data.voted,
              }
            : r
        )
      );
    } catch {
      setError("Could not save your vote. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {reviews.length} review{reviews.length === 1 ? "" : "s"}
        </p>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          Sort by
          <select
            value={sort}
            onChange={(e) => changeSort(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            {REVIEW_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-red-600">
          {error}
        </p>
      )}

      <ul className="mt-4 space-y-4">
        {reviews.map((review) => (
          <li
            key={review.id}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-slate-800">
                {review.userName}
                {review.isOwn && (
                  <span className="ml-2 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                    Your review
                  </span>
                )}
              </span>
              <span className="text-xs text-slate-400">
                {new Date(review.createdAt).toLocaleDateString("en-IN")}
              </span>
            </div>
            <div className="mt-1">
              <Stars rating={review.rating} />
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {review.comment}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {review.isOwn ? (
                <span className="text-xs text-slate-400">
                  {review.helpfulCount}{" "}
                  {review.helpfulCount === 1 ? "person" : "people"} found
                  this helpful
                </span>
              ) : viewer.canVote ? (
                <button
                  type="button"
                  onClick={() => toggleHelpful(review)}
                  disabled={busyId === review.id}
                  aria-pressed={review.votedByViewer}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:opacity-60 ${
                    review.votedByViewer
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:border-indigo-400 hover:text-indigo-700"
                  }`}
                >
                  <ThumbsUpIcon
                    filled={review.votedByViewer}
                    className="h-3.5 w-3.5"
                  />
                  Helpful ({review.helpfulCount})
                </button>
              ) : viewer.signedIn ? (
                <span className="text-xs text-slate-400">
                  {review.helpfulCount} found this helpful · buyer accounts
                  can vote
                </span>
              ) : (
                <Link
                  href={`/signin?next=${encodeURIComponent(pathname)}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-400 hover:text-indigo-700"
                >
                  <ThumbsUpIcon className="h-3.5 w-3.5" />
                  Helpful ({review.helpfulCount}) · sign in to vote
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
