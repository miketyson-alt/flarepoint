self.addEventListener('install', (e) => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).catch(() =>
      caches
        .open('fp-v4')
        .then((c) => c.match(e.request, { ignoreSearch: true }))
        .then((r) => r || Response.error()),
    ),
  );
});
