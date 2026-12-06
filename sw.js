// Service worker ringan: menyimpan cangkang aplikasi agar bisa dibuka saat offline.
// Audio offline disimpan terpisah di IndexedDB oleh index.html.
const CACHE = "aethersound-shell-v2";
const SHELL = ["./", "index.html", "songs.json"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || req.headers.has("range")) return; // biarkan audio streaming ditangani browser
  const url = new URL(req.url);
  if (url.origin !== location.origin || /\.(mp3|m4a|ogg|wav|flac|aac)$/i.test(url.pathname)) return;

  // Network-first: pembaruan kode/katalog langsung terlihat, cache dipakai saat offline.
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req).then(hit => hit || caches.match("index.html")))
  );
});
