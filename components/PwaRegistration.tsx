"use client";

import { useEffect } from "react";

/**
 * Registers the service worker (public/sw.js) that powers the offline
 * fallback for the installed app. Production only — in development a
 * service worker would serve stale build assets and confuse hot reload.
 * Registration failure (old browser, private mode) is non-fatal: the
 * store simply behaves like a normal website.
 */
export default function PwaRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Offline support is a progressive enhancement, never a blocker.
    });
  }, []);

  return null;
}
