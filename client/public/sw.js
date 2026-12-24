const CACHE_VERSION = 'v1';
const SHELL_CACHE = `wydajnik-shell-${CACHE_VERSION}`;
const STATIC_CACHE = `wydajnik-static-${CACHE_VERSION}`;
const OFFLINE_URL = '/offline.html';
const STATIC_PREFIXES = ['/_next/static/', '/icon-', '/videos/'];
const IS_LOCAL_DEVELOPMENT = self.location.hostname === 'localhost';

function isStaticAsset(url) {
  if (IS_LOCAL_DEVELOPMENT && url.pathname.startsWith('/_next/')) return false;
  return STATIC_PREFIXES.some((prefix) => url.pathname.startsWith(prefix));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.add(OFFLINE_URL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name !== SHELL_CACHE && name !== STATIC_CACHE)
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

function staleWhileRevalidate(request) {
  return caches.open(STATIC_CACHE).then((cache) =>
    cache.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.status === 200) cache.put(request, response.clone());
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
}

function networkFirstNavigation(request) {
  return fetch(request).catch(() => caches.match(OFFLINE_URL));
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (request.headers.has('range')) return;

  if (isStaticAsset(url)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});
