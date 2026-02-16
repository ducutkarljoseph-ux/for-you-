// sw.js – simple cache for offline use

const CACHE_NAME = 'bloom-love-v1';  // Change version to update cache (v2, v3...)

const urlsToCache = [
  '/',                    // the main page (index.html)
  '/index.html',          // in case accessed directly
  'romantic.mp3'          // your music file – make sure it's in the same folder!
  // add more if you later extract CSS/JS to files
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Caching files');
        return cache.addAll(urlsToCache);
      })
      .catch(err => console.error('Cache addAll failed:', err))
  );
  // Skip waiting so new SW activates immediately
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.filter(name => name !== CACHE_NAME)
          .map(name => caches.delete(name))
      );
    })
  );
  // Take control of the page immediately
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Cache hit – return cached version
        if (response) {
          return response;
        }
        // Not in cache → try network, then cache the response if successful
        return fetch(event.request).then(networkResponse => {
          // Check if valid response
          if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
            return networkResponse;
          }
          // Clone and cache for future offline use
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME)
            .then(cache => {
              cache.put(event.request, responseToCache);
            });
          return networkResponse;
        }).catch(() => {
          // Network failed → fallback to cache (for offline)
          return caches.match(event.request);
        });
      })
  );
});