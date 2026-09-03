const CACHE_NAME = 'vmusic-offline-v3.4.1';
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
  './assets/icon.svg'
];

// Install Event - Cache Core Assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Caching App Shell and Assets');
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

// Activate Event - Clean Up Old Caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keyList) => {
      return Promise.all(keyList.map((key) => {
        if (key !== CACHE_NAME) {
          console.log('[Service Worker] Removing old cache', key);
          return caches.delete(key);
        }
      }));
    }).then(() => self.clients.claim())
  );
});

// Fetch Event - Serve Cached Assets When Offline
self.addEventListener('fetch', (event) => {
  // Ignore non-GET requests and external API stream proxies that might require direct network
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // For API endpoints or YouTube requests, prioritize network first, fallback to offline response
  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Return cached version, and update cache in background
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
