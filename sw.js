// Everything the app needs is kept on the phone. A new version downloads quietly and takes over the next time the app is opened.
const NAME = 'subledger-572092d110', FILES = ["./","load.js","manifest.webmanifest","font.woff2","icon-180.png","icon-192.png","icon-512.png","app.b88afe34c3.bin","pics.ed55d9cb51.bin"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then(async (c) => {
  for (const f of FILES) { const old = /\.bin$/.test(f) && await caches.match(f); if (old) await c.put(f, old); else await c.add(new Request(f, { cache: 'reload' })); }
})));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('subledger-') && n !== NAME).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then((c) => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
