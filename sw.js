const V = "v9";
const SHELL = "sakina-shell-" + V, DATA = "quran-data-v1";
const CORE = ["./", "index.html", "style.css", "addons.css", "app.js", "app2.js", "app3.js", "app4.js", "app5.js", "app6.js", "native.js", "addons2.css", "privacy.html", "terms.html", "manifest.webmanifest", "fonts/AmiriQuran.ttf", "fonts/Plex-Regular.ttf", "fonts/Plex-Bold.ttf", "fonts/Sakina.ttf", "fonts/Amiri-Regular.ttf", "fonts/Amiri-Bold.ttf", "icons/icon-192.png", "icons/icon-512.png", "data/meta.json", "data/azkar.json", "audio/adhan.mp3"];
self.addEventListener("install", e => { e.waitUntil(caches.open(SHELL).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("sakina-shell-") && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.includes("/data/") && !u.pathname.endsWith("meta.json")) {
    e.respondWith(caches.open(DATA).then(async c => { const hit = await c.match(r); if (hit) return hit; const res = await fetch(r); if (res.ok) c.put(r, res.clone()); return res; }));
    return;
  }
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(SHELL).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match("index.html"))));
});
