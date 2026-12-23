// APP COMERCIAL · funciona sin conexión y se actualiza sola
const CACHE = "appcomercial-v53";
const DOCS = "appcomercial-docs"; // PDF del catálogo: se guarda la primera vez que se abre y no se borra al actualizar la app
const FILES = ["./", "index.html", "manifest.webmanifest", "logo.png", "icon-192.png", "icon-512.png", "apple-touch-icon.png",
  "lib/jspdf.umd.min.js", "lib/jsQR.min.js", "fuentes/atkinson-400.woff2", "fuentes/atkinson-700.woff2", "fuentes/bricolage.woff2"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("appcomercial-") && k !== CACHE && k !== DOCS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return; // la hoja de Google va directa a la red
  if (/\.pdf$/i.test(url.pathname) || /\/catalogo\//.test(url.pathname)) { // catálogo: se abre del móvil al instante y se actualiza por detrás
    e.respondWith(caches.open(DOCS).then(async c => {
      const hit = await c.match(url.pathname);
      const net = fetch(url.pathname, { cache: "no-cache" }).then(r => { if (r.ok) c.put(url.pathname, r.clone()); return r; }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      return (await net) || new Response("Aún no está guardado en el móvil. Ábrelo una vez con conexión.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }));
    return;
  }
  const key = req.mode === "navigate" ? "index.html" : req;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(key, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r.ok) c.put(key, r.clone()); return r; }).catch(() => null);
    return hit || (await net) || new Response("Sin conexión", { status: 503 });
  }));
});
// al tocar una notificación de aviso, abrir la app
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(ws => ws.length ? ws[0].focus() : self.clients.openWindow("./")));
});
