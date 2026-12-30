import { ImageResponse } from "next/og";
import { STORE } from "@/lib/store";

/**
 * Generated share image (Open Graph / Twitter) for pages without a
 * product photo of their own — rendered from the store branding in
 * lib/store.ts, so renaming the store updates every shared link.
 * No image file or external asset is needed.
 */
export const alt = `${STORE.name} — ${STORE.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #312e81 0%, #4f46e5 55%, #0ea5e9 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 140,
            height: 140,
            borderRadius: 36,
            background: "rgba(255,255,255,0.16)",
            fontSize: 76,
            fontWeight: 800,
          }}
        >
          S
        </div>
        <div style={{ display: "flex", marginTop: 36, fontSize: 92, fontWeight: 800 }}>
          <span>{STORE.nameLead}</span>
          <span style={{ color: "#bae6fd" }}>{STORE.nameAccent}</span>
        </div>
        <div style={{ marginTop: 18, fontSize: 38, color: "#e0e7ff" }}>
          {STORE.tagline}
        </div>
      </div>
    ),
    { ...size }
  );
}
