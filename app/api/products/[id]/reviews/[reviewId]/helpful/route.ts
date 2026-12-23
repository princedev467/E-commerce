import { NextResponse } from "next/server";
import { withBuyer } from "@/lib/buyer-api";
import { toggleReviewHelpfulVote } from "@/lib/reviews";

/**
 * Toggle the signed-in buyer's "helpful" vote on one review.
 * Buyers only (like writing reviews); a buyer cannot vote for
 * their own review, and voting twice removes the vote.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; reviewId: string }> }
) {
  const { id, reviewId: reviewIdParam } = await params;
  const productId = Number(id);
  const reviewId = Number(reviewIdParam);
  if (
    !Number.isInteger(productId) ||
    productId <= 0 ||
    !Number.isInteger(reviewId) ||
    reviewId <= 0
  ) {
    return NextResponse.json({ error: "Invalid review" }, { status: 400 });
  }

  return withBuyer(async (buyer) => {
    const result = await toggleReviewHelpfulVote(productId, reviewId, buyer.id);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }
    return NextResponse.json({
      helpfulCount: result.helpfulCount,
      voted: result.voted,
    });
  });
}
