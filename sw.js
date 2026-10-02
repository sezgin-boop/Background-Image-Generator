// Hueloop's service worker. It makes the site installable as an app, and shows a page of its own
// when the app is opened without a connection. It never keeps the app's code: pages, scripts and
// styles always come from the network (so an update shows on the next load); only the offline page
// and its icon are stored.

const CACHE = 'hueloop-offline-v1';
const OFFLINE = '/offline';
const ICON = '/icons/icon-192.png';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([OFFLINE, ICON])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    // Pages are fetched while the worker starts, so having one doesn't slow them down.
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return; // everything else: straight to the network
  e.respondWith((async () => {
    try {
      const pre = await e.preloadResponse;
      if (pre) return pre;
      return await fetch(e.request);
    } catch {
      const page = await caches.match(OFFLINE);
      // A copy, so a stored redirect can never be handed to a page load.
      return page ? new Response(await page.blob(), { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }) : Response.error();
    }
  })());
});
