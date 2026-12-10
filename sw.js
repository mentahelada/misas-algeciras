// Service worker: permite abrir la app sin conexión.
// Si cambias index.html, sube el número de VERSION para que los móviles descarguen lo nuevo.
const VERSION = "misas-v1";
const BASE = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-180.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // La página: primero internet (para tener siempre los horarios al día) y si no hay, la copia guardada.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(r => { const copia = r.clone(); caches.open(VERSION).then(c => c.put("./index.html", copia)); return r; })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  // Iconos, manifiesto y tipografías de Google: de la caché si están; si no, se descargan y se guardan.
  const esFuente = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (url.origin === location.origin || esFuente) {
    e.respondWith(
      caches.match(req).then(enCache => enCache || fetch(req).then(r => {
        if (r.ok || r.type === "opaque") { const copia = r.clone(); caches.open(VERSION).then(c => c.put(req, copia)); }
        return r;
      }))
    );
  }
});
