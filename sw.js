// Offline cache for the web build. Network first for everything, so an update is never mixed with old files; the cache is only the offline fallback.
const CACHE = 'fossil-safari-v2';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(r => { if (r.ok) { const cl = r.clone(); caches.open(CACHE).then(c => c.put(req, cl)); } return r; }).catch(() => caches.match(req)));
});
