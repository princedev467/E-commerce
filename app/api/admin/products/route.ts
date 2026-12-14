import { authErrorResponse, requireAdmin } from "@/lib/auth";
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

async function withAdmin<T>(run: () => Promise<T>): Promise<T> {
  await requireAdmin();
  return run();
}

export async function POST(request: Request) {
  try {
    return await withAdmin(() => createProductResponse(request, ADMIN_SCOPE));
  } catch (error) {
    const res = authErrorResponse(error, ["admin"]);
    if (res) return res;
    throw error;
  }
}

export async function PUT(request: Request) {
  try {
    return await withAdmin(() => updateProductResponse(request, ADMIN_SCOPE));
  } catch (error) {
    const res = authErrorResponse(error, ["admin"]);
    if (res) return res;
    throw error;
  }
}

export async function DELETE(request: Request) {
  try {
    return await withAdmin(() => deleteProductResponse(request, ADMIN_SCOPE));
  } catch (error) {
    const res = authErrorResponse(error, ["admin"]);
    if (res) return res;
    throw error;
  }
}
