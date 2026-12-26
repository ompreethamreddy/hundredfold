/* Offline support. Always tries for the newest version; falls back to the saved copy. */
var CACHE = 'hundredfold-v1';
var FILES = ['./', 'install.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'no-cache' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  // Other apps share this github.io address, so only touch our own caches.
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('hundredfold-') === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url), scope = new URL(self.registration.scope);
  if (req.method !== 'GET' || url.origin !== scope.origin || url.pathname.indexOf(scope.pathname) !== 0) return;
  if (req.headers.has('range')) return;
  var key = req.mode === 'navigate' ? scope.href : url.origin + url.pathname;
  var net = fetch(req.mode === 'navigate' ? scope.href : url.href, { cache: 'no-cache' }).then(function (res) {
    if (!res.ok) return res;
    var copy = res.clone();
    return caches.open(CACHE).then(function (c) { e.waitUntil(c.put(key, copy).catch(function () {})); return res; });
  });
  e.waitUntil(net.catch(function () {}));
  e.respondWith(caches.open(CACHE).then(function (c) { return c.match(key); }).then(function (saved) {
    if (!saved) return net;
    // Slow connection: open the saved copy after 3 seconds; the new one is ready next time.
    var slow = new Promise(function (r) { setTimeout(function () { r(saved); }, 3000); });
    return Promise.race([net.then(function (r) { return r.ok ? r : saved; }, function () { return saved; }), slow]);
  }));
});
