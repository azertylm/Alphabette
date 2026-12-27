/* Généré par faire-sw.mjs */
const CACHE = 'bibliotheque-prompts-7bb4df56045d', COMMUN = 'bibliotheque-prompts-commun';
const BASE = ["./","assets/index-BqsvpjFn.css","assets/index-DFVKnHyH.js","donnees/index.json","icone-192.png","icone-512.png","manifest.webmanifest","octet/octet-arrosoir.webp","octet/octet-cle.webp","octet/octet-fiole.webp","octet/octet-icone.webp","octet/octet-loupe.webp"], LOTS = ["donnees/t/0.json","donnees/t/1.json","donnees/t/10.json","donnees/t/11.json","donnees/t/12.json","donnees/t/13.json","donnees/t/14.json","donnees/t/15.json","donnees/t/16.json","donnees/t/17.json","donnees/t/18.json","donnees/t/19.json","donnees/t/2.json","donnees/t/20.json","donnees/t/21.json","donnees/t/22.json","donnees/t/23.json","donnees/t/24.json","donnees/t/25.json","donnees/t/3.json","donnees/t/4.json","donnees/t/5.json","donnees/t/6.json","donnees/t/7.json","donnees/t/8.json","donnees/t/9.json"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((k) => Promise.all(k.filter((n) => n.startsWith('bibliotheque-prompts-') && n !== CACHE && n !== COMMUN).map((n) => caches.delete(n))))
  .then(() => self.clients.claim())));
// Les textes des prompts sont rangés en arrière-plan, une fois la page affichée.
self.addEventListener('message', (e) => {
  if (e.data !== 'tout-garder') return;
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    for (const f of LOTS) if (!(await c.match(f))) await c.add(f);
    e.source && e.source.postMessage('tout-garde');
  }).catch(() => {}));
});
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  const ici = u.href.startsWith(self.registration.scope);
  if (r.mode === 'navigate' && ici) { // page : réseau d'abord, sinon la copie
    e.respondWith(fetch(r).then((p) => { if (p.ok) { const k = p.clone(); caches.open(CACHE).then((c) => c.put('./', k)); } return p; }).catch(() => caches.match('./')));
    return;
  }
  if (ici) { e.respondWith(caches.open(CACHE).then((c) => c.match(r, { ignoreSearch: true }).then((m) => m || fetch(r).then((p) => { if (p.ok) c.put(r, p.clone()); return p; })))); return; }
  // Barre commune d'Alphabette (scripts et styles seulement) : copie immédiate, mise à jour en arrière-plan.
  if (/(^|\.)(alphabette|lidarsol)\.(fr|eu)$/.test(u.hostname) && /^\/(assets|shared|labo|l|m|r)\/.*\.(js|css|webp|json|woff2|bin)$/.test(u.pathname)) {
    e.respondWith(caches.open(COMMUN).then((c) => c.match(r, { ignoreSearch: true }).then((m) => {
      const neuf = fetch(r).then((p) => { if (p.ok || p.type === 'opaque') c.put(r, p.clone()); return p; });
      if (m) { neuf.catch(() => {}); return m; }
      return neuf;
    })));
  }
});
