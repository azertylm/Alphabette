/* Généré par faire-sw.mjs */
const PREFIXE = 'marketing-simple-', CACHE = PREFIXE + '899765b3867d', COMMUN = PREFIXE + 'commun';
const BASE = ["./","assets/index-DiSiLzZW.css","assets/index-WkRN85qq.js","icone-192.png","icone-512.png","manifest.webmanifest","octet/applause.webp","octet/cogwheel.webp","octet/present.webp","octet/proud_hips.webp","octet/puzzled.webp","octet/read_book.webp","octet/shy.webp","octet/spyglass.webp","octet/think.webp","octet/thumbs_up.webp","octet/victory_jump.webp","octet/wave.webp","octet/write_quill.webp"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((k) => Promise.all(k.filter((n) => n.startsWith(PREFIXE) && n !== CACHE && n !== COMMUN).map((n) => caches.delete(n))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  const ici = u.href.startsWith(self.registration.scope);
  if (r.mode === 'navigate' && ici) { // page : réseau d'abord, sinon la copie
    e.respondWith(fetch(r).then((p) => { if (p.ok) { const k = p.clone(); caches.open(CACHE).then((c) => c.put('./', k)); } return p; }).catch(() => caches.match('./')));
    return;
  }
  if (ici) { e.respondWith(caches.open(CACHE).then((c) => c.match(r, { ignoreSearch: true }).then((m) => m || fetch(r)))); return; }
  // Barre commune d'Alphabette (scripts et styles seulement) : copie immédiate, mise à jour en arrière-plan.
  if (/(^|\.)(alphabette|lidarsol)\.(fr|eu)$/.test(u.hostname) && /^\/(assets|shared|labo|l|m|r)\/.*\.(js|css|webp|json|woff2|bin)$/.test(u.pathname)) {
    e.respondWith(caches.open(COMMUN).then((c) => c.match(r, { ignoreSearch: true }).then((m) => {
      const neuf = fetch(r).then((p) => { if (p.ok || p.type === 'opaque') c.put(r, p.clone()); return p; });
      if (m) { neuf.catch(() => {}); return m; }
      return neuf;
    })));
  }
});
