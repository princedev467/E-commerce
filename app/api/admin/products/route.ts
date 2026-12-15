import { withAdmin } from "@/lib/admin-api";
import {
  createProductResponse,
  deleteProductResponse,
  updateProductResponse,
  type ProductScope,
} from "@/lib/product-management";

/**
 * Admin product management: the admin may create, edit and delete any
 * product and set the featured flag. The CRUD itself is shared with the
 * seller panel in lib/product-management.
 */
const ADMIN_SCOPE: ProductScope = { sellerId: null, allowFeatured: true };

export async function POST(request: Request) {
  return withAdmin(() => createProductResponse(request, ADMIN_SCOPE));
}

export async function PUT(request: Request) {
  return withAdmin(() => updateProductResponse(request, ADMIN_SCOPE));
}

export async function DELETE(request: Request) {
  return withAdmin(() => deleteProductResponse(request, ADMIN_SCOPE));
}
