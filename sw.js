// Offline support. Pages and puzzles: network first (new puzzles arrive), cache as fallback.
const CACHE = "arbaat-1.5.0";
const FILES = ["./", "index.html", "puzzles.js", "hub.js", "manifest.json", "icon.svg", "icon-192.png", "icon-512.png",
               "talmih/", "talmih/index.html", "talmih/data.js", "rattib/", "rattib/index.html", "rattib/data.js", "404.html"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("arbaat-") && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// A signal that is there but answers nothing: after three seconds the saved copy opens, if there is one.
let slow = 0;                             // the last time that happened: the page's other files then wait less
const soon = (req, net) => Promise.race([net, new Promise(ok => setTimeout(ok, Date.now() - slow < 3e4 ? 400 : 3000)).then(() => caches.match(req, {ignoreSearch: true})).then(c => { if (c) slow = Date.now(); return c || net; })]);
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    soon(e.request, fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(url.origin + url.pathname, copy)); } return r; }))
      .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r ||
        (e.request.mode === "navigate" ? caches.match(url.pathname.replace(/[^/]*$/, ""), {ignoreSearch: true}) : Promise.resolve())
          .then(r2 => r2 || caches.match("index.html"))))
  );
});
