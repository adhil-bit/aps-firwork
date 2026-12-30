/* PopperzIn web app: opens without internet after the first visit.
   Change V whenever a file under fonts/, media/ or icons/ is replaced. */
var V = 'popperzin-3';
var SHELL = ['./', 'manifest.webmanifest', 'fonts/goldman-bold.woff', 'fonts/poppins-400.woff', 'fonts/poppins-500.woff', 'fonts/poppins-600.woff',
  'icons/logo-192.png', 'media/brand/cart.webp', 'media/film/first-p.webp', 'media/film/end-p.webp', 'media/film/first-l.webp', 'media/film/end-l.webp',
  'media/rockets.webp', 'media/flowerpot.jpg', 'media/chakkar.webp', 'media/sparkler.jpg', 'media/cake.webp', 'data/catalogue.json'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) {
    return Promise.all(k.map(function (n) { return n !== V && n.indexOf('popperzin-') === 0 ? caches.delete(n) : null; }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || /\.apk$/.test(u.pathname) || r.headers.has('range')) return;
  var here = u.pathname.slice(new URL(self.registration.scope).pathname.length);
  if (/^(api|admin|theme|download|data)/.test(here) && here !== 'data/catalogue.json') return; /* the dashboard and the server's answers are never kept */
  if (r.mode === 'navigate' && here !== '' && here !== 'index.html') return;
  if (r.mode === 'navigate') { /* newest page when online, saved page when not */
    e.respondWith(fetch(r).then(function (x) {
      if (x.ok) { var y = x.clone(); e.waitUntil(caches.open(V).then(function (c) { return c.put('./', y); })); }
      return x;
    }).catch(function () { return caches.match('./'); }));
    return;
  }
  e.respondWith(caches.open(V).then(function (c) {
    return c.match(r).then(function (hit) {
      return hit || fetch(r).then(function (x) { if (x.status === 200) c.put(r, x.clone()); return x; });
    });
  }));
});
