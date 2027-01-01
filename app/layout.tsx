import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CartProvider } from "@/components/CartContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CompareTray from "@/components/CompareTray";
import PwaRegistration from "@/components/PwaRegistration";
import { STORE } from "@/lib/store";
import { getSiteUrl } from "@/lib/seo";

/**
 * Site-wide SEO/share defaults. metadataBase comes from configuration
 * (lib/seo.ts), so canonical/Open Graph URLs use the real production
 * origin once NEXT_PUBLIC_SITE_URL is set — no domain is hardcoded.
 * Pages override title/description via pageMetadata (lib/seo.ts);
 * the share image defaults to app/opengraph-image.tsx.
 */
export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: `${STORE.name} — ${STORE.tagline}`,
    template: `%s · ${STORE.name}`,
  },
  description: STORE.description,
  applicationName: STORE.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: STORE.name,
    title: `${STORE.name} — ${STORE.tagline}`,
    description: STORE.description,
    url: "/",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: `${STORE.name} — ${STORE.tagline}`,
    description: STORE.description,
  },
  robots: { index: true, follow: true },
  // Installable-app (PWA) basics: manifest from app/manifest.ts, icons
  // generated from the shared logo mark (app/icons/), theme colour from
  // lib/store.ts so the installed app matches the store branding.
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
    apple: "/icons/apple-180",
  },
  appleWebApp: {
    capable: true,
    title: STORE.name,
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: STORE.themeColor,
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN">
      <body className="flex min-h-screen flex-col antialiased">
        <CartProvider>
          {/* First tab stop on every page: keyboard and screen-reader
              shoppers can jump past the header straight to the content. */}
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-4 focus:py-2 focus:font-medium focus:text-white"
          >
            Skip to main content
          </a>
          <Header />
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6"
          >
            {children}
          </main>
          <Footer />
          <CompareTray />
          <PwaRegistration />
        </CartProvider>
      </body>
    </html>
  );
}
