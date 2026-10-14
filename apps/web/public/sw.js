const version = 'v1';
const staticCacheName = `static-${version}`;
const pageCacheName = `pages-${version}`;
const currentCaches = [staticCacheName, pageCacheName];
const locales = ['en', 'tr'];
const listPaths = ['', '/courses', '/schedule', '/start-lists', '/results'];
const precachedPages = locales.flatMap((locale) => listPaths.map((path) => `/${locale}${path}`));
const staticPrefixes = ['/_next/static/', '/_next/image', '/images/', '/icons/'];
const localePath = new RegExp(`^/(?:${locales.join('|')})(?:/|$)`);
const networkTimeoutMs = 3000;

const offlineNotice =
  '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width, initial-scale=1">' +
  '<title>Offline | Çevrimdışı</title></head><body>' +
  '<h1>You are offline</h1><p>This page was not saved. Open it once while online to read it offline.</p>' +
  '<h1 lang="tr">Çevrimdışısınız</h1><p lang="tr">Bu sayfa kaydedilmedi. Çevrimdışı okumak için bir kez çevrimiçi açın.</p>' +
  '</body></html>';

function kindOf(request) {
  if (request.method !== 'GET' || request.headers.has('range')) return null;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return null;
  if (staticPrefixes.some((prefix) => url.pathname.startsWith(prefix))) return 'static';
  if (request.mode === 'navigate' && localePath.test(url.pathname)) return 'page';
  return null;
}

function store(event, cacheName, request, response) {
  if (response.status === 200 && !response.redirected) {
    const copy = response.clone();
    event.waitUntil(
      caches
        .open(cacheName)
        .then((cache) => cache.put(request.url, copy))
        .catch(() => undefined),
    );
  }
  return response;
}

async function cacheFirst(event) {
  const { request } = event;
  const cache = await caches.open(staticCacheName);
  const saved = await cache.match(request.url);
  if (saved) return saved;
  return store(event, staticCacheName, request, await fetch(request));
}

async function networkFirst(event) {
  const { request } = event;
  const cache = await caches.open(pageCacheName);
  const network = fetch(request).then((response) => store(event, pageCacheName, request, response));
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(null), networkTimeoutMs);
  });
  try {
    const first = await Promise.race([network, timeout]);
    if (first) return first;
    return (await cache.match(request.url)) ?? (await network);
  } catch {
    return (
      (await cache.match(request.url)) ??
      new Response(offlineNotice, {
        status: 503,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      })
    );
  } finally {
    clearTimeout(timer);
  }
}

async function precache() {
  const cache = await caches.open(pageCacheName);
  await Promise.allSettled(
    precachedPages.map(async (path) => {
      const response = await fetch(path);
      if (response.status === 200 && !response.redirected)
        await cache.put(new URL(path, self.location.origin).href, response);
    }),
  );
}

async function removeOldCaches() {
  const names = await caches.keys();
  await Promise.all(
    names.filter((name) => !currentCaches.includes(name)).map((name) => caches.delete(name)),
  );
  await self.clients.claim();
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(precache());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(removeOldCaches());
});

self.addEventListener('fetch', (event) => {
  const kind = kindOf(event.request);
  if (kind === 'static') event.respondWith(cacheFirst(event));
  if (kind === 'page') event.respondWith(networkFirst(event));
});
