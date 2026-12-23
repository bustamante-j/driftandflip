// App shell for the owner app. Network first, so updates arrive straight away;
// the saved copy is only used offline. Product data and photos are never stored.
const CACHE = 'df-admin-v4';
const SHELL = [
  '/admin/', '/admin/admin.css', '/admin/admin.js', '/admin/auth.js', '/admin/app.js', '/catalog.js',
  '/admin/manifest.webmanifest', '/admin/icons/icon-192.png', '/assets/logo/favicon.png',
];
const LIBRARY = 'https://cdn.jsdelivr.net/npm/@supabase/';

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('df-admin-') && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const isShell = url.origin === location.origin && SHELL.includes(url.pathname);
  if (!isShell && !request.url.startsWith(LIBRARY)) return;
  const key = isShell ? url.pathname : request;
  event.respondWith(fetch(request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then(cache => cache.put(key, copy)));
    }
    return response;
  }).catch(async error => {
    const saved = await caches.match(key);
    if (saved) return saved;
    throw error;
  }));
});
