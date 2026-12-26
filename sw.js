/* vocabcards Service Worker — Offline-first app shell + lazy WebP media cache */
'use strict';

const CORE_CACHE = 'vocabcards-core-v1';
const MEDIA_CACHE = 'vocabcards-media-v1';
const MAX_MEDIA_ENTRIES = 320;

const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './definitions.js',
  './sentences.js',
  './enrichments.js',
  './theme_packs.js',
  './wordlists.js',
  './manifest.webmanifest',
  './icons/apple-touch-icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CORE_CACHE)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(k => k.startsWith('vocabcards-') && k !== CORE_CACHE && k !== MEDIA_CACHE)
          .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

async function trimMediaCache(cache) {
  try {
    const keys = await cache.keys();
    if (keys.length > MAX_MEDIA_ENTRIES) {
      const overflow = keys.length - MAX_MEDIA_ENTRIES;
      for (let i = 0; i < overflow; i++) {
        await cache.delete(keys[i]);
      }
    }
  } catch (_err) {
    // Ignore cache trim errors under storage pressure
  }
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 1. HTML navigations: network-first with cached index.html fallback for offline launches
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(resp => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CORE_CACHE).then(c => c.put('./index.html', copy)).catch(() => {});
          }
          return resp;
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true }))
    );
    return;
  }

  // 2. Illustrations (.webp under images/): cache-first with bounded lazy caching
  if (url.pathname.includes('/images/') && url.pathname.endsWith('.webp')) {
    event.respondWith(
      caches.open(MEDIA_CACHE).then(async cache => {
        const hit = await cache.match(req);
        if (hit) return hit;
        try {
          const resp = await fetch(req);
          if (resp && resp.ok) {
            cache.put(req, resp.clone()).then(() => trimMediaCache(cache)).catch(() => {});
          }
          return resp;
        } catch (_err) {
          return new Response('', { status: 504, statusText: 'Offline' });
        }
      })
    );
    return;
  }

  // 3. Core app shell (JS/CSS/manifest/icons): stale-while-revalidate for fast offline launch + fresh updates
  event.respondWith(
    caches.open(CORE_CACHE).then(async cache => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const networkFetch = fetch(req)
        .then(resp => {
          if (resp && resp.ok) {
            cache.put(req, resp.clone()).catch(() => {});
          }
          return resp;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(networkFetch);
        return cached;
      }
      const net = await networkFetch;
      return net || new Response('', { status: 504, statusText: 'Offline' });
    })
  );
});
