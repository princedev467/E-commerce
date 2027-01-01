import { ImageResponse } from "next/og";
import { STORE } from "@/lib/store";

/**
 * Generated PWA/app icons: the same shopping-bag-in-a-sphere mark as
 * components/Logo.tsx and app/icon.svg, rendered to PNG at request time
 * (next/og) so the repo carries no binary icon files and the branding
 * in lib/store.ts stays the single source of truth.
 *
 * `maskable` icons are full-bleed with the mark inside the safe zone,
 * so Android can crop them into any shape without cutting the logo.
 */
export function pwaIcon(size: number, maskable = false) {
  const mark = Math.round(size * (maskable ? 0.62 : 0.92));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: maskable
            ? `linear-gradient(135deg, ${STORE.themeColor} 0%, ${STORE.themeColorAccent} 100%)`
            : STORE.backgroundColor,
        }}
      >
        <svg width={mark} height={mark} viewBox="0 0 48 48">
          <defs>
            <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={STORE.themeColor} />
              <stop offset="100%" stopColor={STORE.themeColorAccent} />
            </linearGradient>
          </defs>
          <circle cx="24" cy="24" r="22" fill="url(#g)" />
          <ellipse
            cx="24"
            cy="24"
            rx="21"
            ry="8.5"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.45"
            strokeWidth="1.6"
            transform="rotate(-18 24 24)"
          />
          <path
            d="M17.5 20.5h13l-1.1 12a2 2 0 0 1-2 1.8h-6.8a2 2 0 0 1-2-1.8Z"
            fill="#ffffff"
          />
          <path
            d="M20.5 20.5v-2a3.5 3.5 0 0 1 7 0v2"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </div>
    ),
    {
      width: size,
      height: size,
      headers: {
        // Icons only change when branding changes; let browsers/CDNs
        // keep them instead of regenerating on every install check.
        "Cache-Control": "public, max-age=86400, immutable",
      },
    }
  );
}
