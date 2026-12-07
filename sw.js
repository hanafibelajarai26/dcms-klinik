/**
 * sw.js — Service Worker PWA (gas-pwa-github + gas-scale-turbo2 §4.7)
 * Aturan wajib: cache aset statis saja; API script.google.com TIDAK PERNAH di-cache SW.
 */
const CACHE_NAME = 'dcms-pwa-v1.0.0';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './css/style.css',
  './js/config.js',
  './js/icons.js',
  './js/core.js',
  './js/demo.js',
  './js/pages-core.js',
  './js/pages-finance.js',
  './js/pages-admin.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : null))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Jangan pernah cache panggilan ke backend Google Apps Script
  if (url.origin.includes('script.google.com') || url.origin.includes('script.googleusercontent.com')) {
    return;
  }

  // Navigasi: jaringan dulu, cadangan cache jika offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Aset statis: cache-dulu + segarkan di latar (SWR aset)
  event.respondWith(
    caches.match(req).then((cached) => {
      const fresh = fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone));
        }
        return res;
      }).catch(() => cached);
      return cached || fresh;
    })
  );
});
