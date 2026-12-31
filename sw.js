/* vocabcards Service Worker — Offline-first app shell + lazy WebP media cache */
'use strict';

const CORE_CACHE = 'vocabcards-core-v12';
const MEDIA_CACHE = 'vocabcards-media-v3';
const AUDIO_CACHE = 'vocabcards-audio-v4';
const EXTRA_AUDIO_CACHE = 'vocabcards-audio-extra-v2';
const MAX_MEDIA_ENTRIES = 320;
const MAX_AUDIO_ENTRIES = 1300;
const MAX_EXTRA_AUDIO_ENTRIES = 600;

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
          .filter(
            k => k.startsWith('vocabcards-')
              && k !== CORE_CACHE
              && k !== MEDIA_CACHE
              && k !== AUDIO_CACHE
              && k !== EXTRA_AUDIO_CACHE
          )
          .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

async function trimCache(cache, maxEntries) {
  try {
    const keys = await cache.keys();
    if (keys.length > maxEntries) {
      const overflow = keys.length - maxEntries;
      for (let i = 0; i < overflow; i++) {
        await cache.delete(keys[i]);
      }
    }
  } catch (_err) {
    // Ignore cache trim errors under storage pressure
  }
}

async function buildRangeResponse(fullResp, rangeHeader) {
  const buf = await fullResp.arrayBuffer();
  const total = buf.byteLength;
  const match = /bytes=(\d*)-(\d*)/i.exec(rangeHeader || '');
  if (!match) {
    return new Response(buf, {
      status: 200,
      headers: {
        'Content-Type': fullResp.headers.get('Content-Type') || 'audio/mpeg',
        'Content-Length': String(total),
        'Accept-Ranges': 'bytes'
      }
    });
  }
  let start = match[1] ? Number(match[1]) : 0;
  let end = match[2] ? Number(match[2]) : total - 1;
  if (!match[1] && match[2]) {
    const suffixLen = Number(match[2]);
    start = Math.max(0, total - suffixLen);
    end = total - 1;
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= total || end < start) {
    return new Response('', {
      status: 416,
      headers: { 'Content-Range': `bytes */${total}` }
    });
  }
  end = Math.min(end, total - 1);
  const slice = buf.slice(start, end + 1);
  return new Response(slice, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': fullResp.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Content-Length': String(slice.byteLength),
      'Accept-Ranges': 'bytes'
    }
  });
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

  // 2. Pre-recorded audio (.mp3 under audio/): split headwords vs collocations/sentences so headwords never evict
  if (url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3')) {
    const isWordAudio = url.pathname.includes('/audio/words/');
    const targetCacheName = isWordAudio ? AUDIO_CACHE : EXTRA_AUDIO_CACHE;
    const maxEntries = isWordAudio ? MAX_AUDIO_ENTRIES : MAX_EXTRA_AUDIO_ENTRIES;
    const rangeHeader = req.headers.get('range');
    const cacheKey = new Request(url.href, { method: 'GET' });
    event.respondWith(
      caches.open(targetCacheName).then(async cache => {
        let fullResp = await cache.match(cacheKey);
        if (!fullResp) {
          try {
            const netResp = await fetch(cacheKey, { cache: 'no-cache' });
            if (netResp && netResp.status === 200) {
              cache.put(cacheKey, netResp.clone()).then(() => trimCache(cache, maxEntries)).catch(() => {});
              fullResp = netResp;
            } else {
              return netResp;
            }
          } catch (_err) {
            return new Response('', { status: 504, statusText: 'Offline' });
          }
        }
        return rangeHeader ? buildRangeResponse(fullResp, rangeHeader) : fullResp;
      })
    );
    return;
  }

  // 2B. Sentence word timings JSON: cache-first in EXTRA_AUDIO_CACHE (versioned by ?v=)
  if (url.pathname.endsWith('/audio/sentences/timings.json')) {
    const cacheKey = new Request(url.href, { method: 'GET' });
    event.respondWith(
      caches.open(EXTRA_AUDIO_CACHE).then(async cache => {
        const hit = await cache.match(cacheKey);
        if (hit) return hit;
        try {
          const resp = await fetch(cacheKey, { cache: 'no-cache' });
          if (resp && resp.ok) {
            cache.put(cacheKey, resp.clone()).then(() => trimCache(cache, MAX_EXTRA_AUDIO_ENTRIES)).catch(() => {});
          }
          return resp;
        } catch (_err) {
          return new Response('', { status: 504, statusText: 'Offline' });
        }
      })
    );
    return;
  }

  // 3. Illustrations (.webp under images/): cache-first with bounded lazy caching
  if (url.pathname.includes('/images/') && url.pathname.endsWith('.webp')) {
    const cacheKey = new Request(url.href, { method: 'GET' });
    event.respondWith(
      caches.open(MEDIA_CACHE).then(async cache => {
        const hit = await cache.match(cacheKey);
        if (hit) return hit;
        try {
          const resp = await fetch(cacheKey, { cache: 'no-cache' });
          if (resp && resp.ok) {
            cache.put(cacheKey, resp.clone()).then(() => trimCache(cache, MAX_MEDIA_ENTRIES)).catch(() => {});
          }
          return resp;
        } catch (_err) {
          return new Response('', { status: 504, statusText: 'Offline' });
        }
      })
    );
    return;
  }

  // 4. Core app shell (JS/CSS/manifest/icons): stale-while-revalidate for fast offline launch + fresh updates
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
