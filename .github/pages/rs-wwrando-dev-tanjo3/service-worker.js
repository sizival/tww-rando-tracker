// Replaces the service worker of the tracker that used to be deployed here. The old one serves the
// old tracker from its cache, so returning users would never reach the redirect in index.html.
// Open pages are deliberately not reloaded, since someone could be in the middle of a seed.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Caches are shared by every build on this domain. Workbox ends its cache names with the scope,
    // so this only deletes the caches for this path.
    const cacheNames = await caches.keys();
    await Promise.all(
      cacheNames
        .filter((cacheName) => cacheName.endsWith(self.registration.scope))
        .map((cacheName) => caches.delete(cacheName)),
    );

    await self.registration.unregister();
  })());
});
