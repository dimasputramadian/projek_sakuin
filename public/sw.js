const CACHE_NAME = "sakuin-shell-v3";
const CACHE_PREFIX = "sakuin-";
// Fallback offline: HTML standalone tanpa dependency Next.js (inline CSS + SVG).
const OFFLINE_URL = "/offline.html";

const PRECACHE_ASSETS = [
  OFFLINE_URL,
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/icon-maskable-192x192.png",
  "/icons/icon-maskable-512x512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            // Hanya hapus cache lama milik Sakuin; jangan sentuh cache aplikasi lain.
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Never intercept non-GET requests (mutations, auth, RPCs)
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  // Never cache cross-origin requests (e.g. Supabase Auth / REST / RPC)
  if (url.origin !== self.location.origin) {
    return;
  }

  // Never cache Next.js build assets/chunks: hindari ChunkLoadError akibat chunk lama.
  if (url.pathname.startsWith("/_next/static/")) {
    return;
  }

  // Never cache auth callbacks, API routes, or RSC data payloads
  if (
    url.pathname.startsWith("/auth") ||
    url.pathname.startsWith("/api") ||
    url.searchParams.has("_rsc") ||
    request.headers.has("RSC")
  ) {
    return;
  }

  // Navigation requests: network-first, fallback to /offline.html (never cache private HTML)
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cachedOffline =
          (await caches.match(OFFLINE_URL)) ||
          (await caches.open(CACHE_NAME).then((cache) => cache.match(OFFLINE_URL)));
        return (
          cachedOffline ||
          new Response("Kamu sedang offline.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          })
        );
      })
    );
    return;
  }

  // Only cache static immutable assets & PWA icons
  const isStaticAsset = url.pathname.startsWith("/icons/");

  if (!isStaticAsset) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.status === 200 && response.type === "basic") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      });
    })
  );
});
