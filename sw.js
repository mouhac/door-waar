/**
 * Door Waar — Service Worker (PWA Offline-First / Stale-While-Revalidate)
 * Compatible localhost & GitHub Pages subpath (/door-waar/).
 * Ne bloque jamais les appels réseau externes (Remotive, Jobicy, Arbeitnow).
 */

const CACHE_VERSION = 'doorwaar-v3';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const DATA_CACHE = `${CACHE_VERSION}-data`;

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './css/lot1-branding-links.css',
  './css/lot3-intelligence-crm.css',
  './css/v3-universal.css',
  './js/app.js',
  './js/scoring.js',
  './js/profiles.js',
  './js/crm.js',
  './js/social-radar.js',
  './js/icons.js',
  './js/link-preview.js',
  './assets/door-waar-logo.svg',
  './assets/favicon.svg',
  './assets/icons-sprite.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './data/jobs.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) =>
      Promise.allSettled(
        CORE_ASSETS.map((relPath) => {
          const url = new URL(relPath, self.registration.scope).href;
          return cache.add(new Request(url, { cache: 'reload' })).catch(() => null);
        })
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE && key !== DATA_CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Never intercept cross-origin requests (live job APIs, Google Fonts, external links)
  if (url.origin !== self.location.origin) return;

  // 1. Data feed (data/jobs.json): Network-first with cache fallback
  if (url.pathname.endsWith('/data/jobs.json')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const clone = response.clone();
            caches.open(DATA_CACHE).then((cache) => cache.put(request, clone)).catch(() => {});
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || caches.match(new URL('./data/jobs.json', self.registration.scope).href))
        )
    );
    return;
  }

  // 2. HTML navigations: Network-first with fallback to cached shell
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const clone = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone)).catch(() => {});
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then(
            (cached) => cached || caches.match(new URL('./index.html', self.registration.scope).href)
          )
        )
    );
    return;
  }

  // 3. Static same-origin assets: Stale-while-revalidate
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const clone = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone)).catch(() => {});
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
