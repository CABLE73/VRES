/**
 * VRES.life service worker
 * Caches the app shell so the app opens instantly and works offline
 * (demo listings + VA loan calculator). Live listing searches always go
 * to the network and are never cached.
 *
 * Bump CACHE_VERSION whenever you change any file in APP_SHELL so phones
 * pick up the new version.
 */
const CACHE_VERSION = 'vres-v1';
const APP_SHELL = [
  './',
  './index.html',
  './css/styles.css',
  './js/vaLoan.js',
  './js/api.js',
  './js/table.js',
  './js/app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_VERSION).then((c) => c.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Only handle same-origin GETs; API calls (RapidAPI/Zillow) pass straight through.
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Network first, fall back to cache: you always get the latest when online.
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE_VERSION).then((c) => c.put(event.request, copy));
        return res;
      })
      .catch(() => caches.match(event.request).then((r) => r || caches.match('./index.html')))
  );
});
