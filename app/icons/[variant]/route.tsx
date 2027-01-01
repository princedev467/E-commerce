import { pwaIcon } from "@/lib/pwa-icon";

/**
 * PNG app icons referenced by app/manifest.ts (and the Apple touch
 * icon). Only these fixed variants exist — anything else is a 404, so
 * the route cannot be used to generate arbitrary image sizes.
 */
const VARIANTS: Record<string, { size: number; maskable?: boolean }> = {
  "192": { size: 192 },
  "512": { size: 512 },
  "maskable-512": { size: 512, maskable: true },
  "apple-180": { size: 180 },
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ variant: string }> }
) {
  const { variant } = await params;
  const icon = VARIANTS[variant];
  if (!icon) return new Response("Not found", { status: 404 });
  return pwaIcon(icon.size, icon.maskable);
}
