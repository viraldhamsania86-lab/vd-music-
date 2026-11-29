const CACHE_NAME = 'vmusic-offline-v3.6.6-white-ribbon';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './css/variables.css',
  './css/reset.css',
  './css/layout.css',
  './css/sidebar.css',
  './css/topbar.css',
  './css/player.css',
  './css/results.css',
  './css/queue.css',
  './css/animations.css',
  './css/auth.css',
  './css/trending.css',
  './css/responsive.css',
  './css/download-animation.css',
  './css/splash.css',
  './css/lyrics.css',
  './css/guide.css',
  './js/song-filter.js',
  './js/lyrics-service.js',
  './js/config.js',
  './js/state.js',
  './js/firebase-init.js',
  './js/db.js',
  './js/auth.js',
  './js/api.js',
  './js/player.js',
  './js/queue.js',
  './js/search.js',
  './js/ui.js',
  './js/trending.js',
  './js/liked.js',
  './js/lyrics.js',
  './js/guide.js',
  './js/vibe.js',
  './js/offline.js',
  './js/main.js',
  './js/autoupdate.js',
  './assets/logo.png',
  './assets/icon-192.png',
  './assets/icon.svg',
  './assets/icon.png',
  './assets/icon.jpg'
];

// Message listener for skipWaiting and client communication
self.addEventListener('message', (event) => {
  if (event.data) {
    if (event.data.type === 'SKIP_WAITING' || event.data === 'SKIP_WAITING') {
      console.log('[Service Worker] SKIP_WAITING received, calling self.skipWaiting()');
      self.skipWaiting();
    }
  }
});

// Install Event - Cache Core Assets & Notify Clients
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Caching App Shell and Assets (v3.6.6)');
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(async () => {
      // Notify active clients that new cache is installed
      try {
        const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const client of clients) {
          client.postMessage({
            type: 'SW_INSTALLED',
            version: '3.6.6',
            cacheName: CACHE_NAME
          });
        }
      } catch (err) {
        console.warn('[Service Worker] Error notifying clients on install:', err);
      }
    })
  );
});

// Activate Event - Clean Up Old Caches & Notify Active Clients
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keyList) => {
      return Promise.all(keyList.map((key) => {
        if (key !== CACHE_NAME) {
          console.log('[Service Worker] Removing old cache', key);
          return caches.delete(key);
        }
      }));
    }).then(async () => {
      await self.clients.claim();
      try {
        const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const client of clients) {
          client.postMessage({
            type: 'SW_ACTIVATED',
            version: '3.6.6',
            cacheName: CACHE_NAME
          });
        }
      } catch (err) {
        console.warn('[Service Worker] Error notifying clients on activate:', err);
      }
    })
  );
});

// Fetch Event - Serve Cached Assets When Offline, Network-First for version.json & dynamic APIs
self.addEventListener('fetch', (event) => {
  // Ignore non-GET requests
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // version.json should never be cached stale so update checks remain accurate
  if (url.pathname.endsWith('version.json')) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' }).catch(() => caches.match(event.request))
    );
    return;
  }

  // For API endpoints or external requests, prioritize network first
  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Return cached version, and revalidate in background
        fetch(event.request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, networkResponse);
            });
          }
        }).catch(() => {/* Offline fallback */});
        return cachedResponse;
      }

      return fetch(event.request).catch(() => {
        // Fallback for HTML pages when completely offline
        if (event.request.headers.get('accept')?.includes('text/html')) {
          return caches.match('./index.html');
        }
      });
    })
  );
});
