/*
 * ShopSphere service worker — PWA basics only, deliberately conservative:
 *
 * - Navigations are network-first, so shoppers always see live prices,
 *   stock and order status; the precached /offline page is shown only
 *   when the network is unreachable.
 * - Only immutable build assets (/_next/static/) and the generated app
 *   icons are cached, cache-first.
 * - API calls, account/checkout/order/panel pages and anything
 *   non-GET are never cached or intercepted, so private data can never
 *   be served stale (or to the next user of a shared device).
 *
 * Bump CACHE_VERSION whenever this file's caching rules change; old
 * caches are deleted on activation.
 */
const CACHE_VERSION = "shopsphere-v1";
const OFFLINE_URL = "/offline";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.add(OFFLINE_URL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_VERSION)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Page navigations: network-first, offline page as the fallback.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_VERSION);
        const offline = await cache.match(OFFLINE_URL);
        return offline || Response.error();
      })
    );
    return;
  }

  // Immutable build assets and app icons: cache-first.
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/")
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches
                .open(CACHE_VERSION)
                .then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
  }
  // Everything else (API, images, RSC payloads) goes straight to the
  // network untouched.
});
