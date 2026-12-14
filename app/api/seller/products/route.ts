import { authErrorResponse, requireSeller } from "@/lib/auth";
import {
  createProductResponse,
  deleteProductResponse,
  updateProductResponse,
  type ProductScope,
} from "@/lib/product-management";

/**
 * Seller product management: a signed-in seller creates, edits and
 * deletes only their own products (ownership is enforced in
 * lib/product-management via the seller scope). Products created here are
 * owned by the seller and appear in the storefront immediately.
 */
async function sellerScope(): Promise<ProductScope> {
  const seller = await requireSeller();
  return { sellerId: seller.id, allowFeatured: false };
}

export async function POST(request: Request) {
  try {
    return await createProductResponse(request, await sellerScope());
  } catch (error) {
    const res = authErrorResponse(error, ["seller"]);
    if (res) return res;
    throw error;
  }
}

export async function PUT(request: Request) {
  try {
    return await updateProductResponse(request, await sellerScope());
  } catch (error) {
    const res = authErrorResponse(error, ["seller"]);
    if (res) return res;
    throw error;
  }
}

export async function DELETE(request: Request) {
  try {
    return await deleteProductResponse(request, await sellerScope());
  } catch (error) {
    const res = authErrorResponse(error, ["seller"]);
    if (res) return res;
    throw error;
  }
}
