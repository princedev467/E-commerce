import { NextResponse } from "next/server";
import { authErrorResponse, requireRole } from "@/lib/auth";
import { isCloudinaryConfigured, uploadImageBuffer } from "@/lib/cloudinary";

/**
 * Product image upload (seller or admin).
 * With Cloudinary configured the file is uploaded and its secure URL is
 * returned. Fallback: when the CLOUDINARY_* env vars are absent the route
 * returns 503 with guidance, and the admin form falls back to accepting a
 * manually pasted image URL instead.
 */
export async function POST(request: Request) {
  try {
    await requireRole("seller", "admin");
  } catch (error) {
    const res = authErrorResponse(error, ["seller", "admin"]);
    if (res) return res;
    throw error;
  }

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      {
        error:
          "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET, or paste an image URL in the product form instead.",
        fallback: "manual-url",
      },
      { status: 503 }
    );
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "Only image files are allowed" }, { status: 400 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const url = await uploadImageBuffer(buffer);
    if (!url) {
      return NextResponse.json({ error: "Upload failed" }, { status: 500 });
    }
    return NextResponse.json({ url });
  } catch (error) {
    console.error("Upload failed:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
