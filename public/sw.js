const CACHE_NAME = "sakuin-v1.1-shell";
const OFFLINE_URL = "/offline";

const PRECACHE_ASSETS = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/favicon.ico",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/icon-maskable-192x192.png",
  "/icons/icon-maskable-512x512.png",
  "/icons/apple-touch-icon.png",
];

// Track which cache belongs to Sakuin
const SHELL_CACHE = CACHE_NAME;

// Never cache cross-origin requests (e.g. Supabase Auth / REST / RPC)
const isCrossOrigin = (url) => url.origin !== self.location.origin;

// Never cache auth callbacks, API routes, or RSC data payloads
const isProtectedPathname = (pathname) => {
  return (
    pathname.startsWith("/auth") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/functions") ||
    pathname.searchParams.has("_rsc") ||
    (pathname.headers && pathname.headers.has("RSC"))
  );
};

// Never cache navigation requests that are POST, PUT, DELETE, or PATCH
const isMutationMethod = (method) => {
  return method !== "GET" && method !== "HEAD" && method !== "OPTIONS";
};

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          // Only delete caches that are NOT the Sakuin shell cache
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
      .then(() => self.clients.claim())
    )
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // 1. Never intercept non-GET requests (mutations, auth, RPCs)
  if (isMutationMethod(request.method)) {
    return;
  }

  // 2. Never cache cross-origin requests (e.g. Supabase Auth / REST / RPC)
  if (isCrossOrigin(url)) {
    return;
  }

  // 3. Never cache auth callbacks, API routes, or RSC data payloads
  if (isProtectedPathname(url.pathname)) {
    return;
  }

  // 4. Navigation requests: network-first, fallback to /offline
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const cachedOffline = await cache.match(OFFLINE_URL);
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

  // 5. Only cache static immutable assets & PWA icons
  const isStaticAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/images/") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".jpg") ||
    url.pathname.endsWith(".jpeg") ||
    url.pathname.endsWith(".svg") ||
    url.pathname.endsWith(".webp");

  if (!isStaticAsset) {
    return;
  }

  // Cache static assets with size check
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        // Only cache successful responses from same origin
        if (response && response.status === 200 && response.type === "basic") {
          const clone = response.clone();
          try {
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          } catch (e) {
            // Silently fail if quota exceeded etc.
          }
        }
        return response;
      });
    })
  );
});

// Optional: Message listener for version check
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SK_CHECK_UPDATE") {
    // Force waiting service worker to become active
    event.waitUntil(self.clients.clients.matchAll({ type: "window" }).then((clients) => {
      clients.forEach((client) => {
        client.postMessage({ type: "SK_VERSION_CHECK", version: "v1.1" });
      });
    }));
  }
});