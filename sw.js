// Offline-first service worker. Same-origin only; nothing is ever sent anywhere else.
const VERSION = 'sous-v3';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'manifest.en.webmanifest', 'src/app.js', 'src/logic.js', 'src/i18n.js', 'src/vault.js', 'src/demo.js', 'src/style.css', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
    if (hit) {
      if (!url.pathname.includes('/vendor/')) fetch(req).then((r) => { if (r.ok) cache.put(req, r); }).catch(() => {});
      return hit;
    }
    try { const r = await fetch(req); if (r.ok) cache.put(req, r.clone()); return r; }
    catch { if (req.mode === 'navigate') return (await cache.match('index.html')) || Response.error(); return Response.error(); }
  })());
});
