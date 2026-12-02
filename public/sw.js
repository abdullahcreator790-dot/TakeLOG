const CACHE_NAME = 'takelog-offline-v5';
const PRECACHE_URLS = [
  '/',
  '/workspace',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/images/hero-production-suite.jpg',
  '/images/sample-project-cover.jpg',
  '/images/sample-character-elena.jpg',
  '/images/sample-location-observatory.jpg',
  '/images/sample-shot-coastal-road.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith('/_next/') ||
    url.searchParams.has('_rsc')
  ) {
    return;
  }

  // Navigation requests: Network first with cached shell fallback when offline
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        const workspaceCached = await caches.match('/workspace');
        if (workspaceCached) return workspaceCached;
        const rootCached = await caches.match('/');
        return (
          rootCached ||
          new Response('Offline — TAKELOG cached shell unavailable.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain' },
          })
        );
      })
    );
    return;
  }

  // Static images & icons: Cache first, fallback to network and store
  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        })
        .catch(() => cached);

      return cached || fetchPromise;
    })
  );
});
