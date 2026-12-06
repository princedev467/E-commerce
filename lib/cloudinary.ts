import { v2 as cloudinary } from "cloudinary";

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

/**
 * Uploads an image buffer to Cloudinary.
 * Fallback: when Cloudinary env vars are not configured this returns null
 * and callers should fall back to a manually supplied image URL instead of
 * failing the whole request.
 */
export async function uploadImageBuffer(
  buffer: Buffer,
  folder = "ecommerce/products"
): Promise<string | null> {
  if (!isCloudinaryConfigured()) return null;

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image" },
      (error, result) => {
        if (error) return reject(error);
        resolve(result?.secure_url ?? null);
      }
    );
    stream.end(buffer);
  });
}
