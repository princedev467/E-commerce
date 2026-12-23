import { and, count, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { reviewHelpfulVotes, reviews } from "@/db/schema";

export type ToggleHelpfulResult =
  | { ok: true; helpfulCount: number; voted: boolean }
  | { ok: false; status: 404 | 422; error: string };

/**
 * Toggle one buyer's "helpful" vote on a review: voting again removes
 * the vote. The review must belong to the product in the URL, and a
 * buyer can never vote for their own review. The unique index on
 * (review_id, user_id) keeps one vote per buyer even if two clicks
 * race each other.
 */
export async function toggleReviewHelpfulVote(
  productId: number,
  reviewId: number,
  userId: number
): Promise<ToggleHelpfulResult> {
  const db = getDb();
  const [review] = await db
    .select({ id: reviews.id, userId: reviews.userId })
    .from(reviews)
    .where(and(eq(reviews.id, reviewId), eq(reviews.productId, productId)))
    .limit(1);
  if (!review) {
    return { ok: false, status: 404, error: "Review not found" };
  }
  if (review.userId === userId) {
    return {
      ok: false,
      status: 422,
      error: "You cannot mark your own review as helpful",
    };
  }

  const [existing] = await db
    .select({ id: reviewHelpfulVotes.id })
    .from(reviewHelpfulVotes)
    .where(
      and(
        eq(reviewHelpfulVotes.reviewId, reviewId),
        eq(reviewHelpfulVotes.userId, userId)
      )
    )
    .limit(1);

  let voted: boolean;
  if (existing) {
    await db
      .delete(reviewHelpfulVotes)
      .where(eq(reviewHelpfulVotes.id, existing.id));
    voted = false;
  } else {
    const inserted = await db
      .insert(reviewHelpfulVotes)
      .values({ reviewId, userId })
      .onConflictDoNothing()
      .returning({ id: reviewHelpfulVotes.id });
    // A racing duplicate insert leaves the vote in place either way.
    voted = true;
    void inserted;
  }

  const [total] = await db
    .select({ value: count(reviewHelpfulVotes.id) })
    .from(reviewHelpfulVotes)
    .where(eq(reviewHelpfulVotes.reviewId, reviewId));
  return { ok: true, helpfulCount: total?.value ?? 0, voted };
}
