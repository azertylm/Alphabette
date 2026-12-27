// Hors ligne : le réseau d'abord (toujours la version à jour), la copie gardée si la connexion manque.
const CACHE = 'recreer-v1';
const FICHIERS = ['./', './index.html', './favicon.svg', './manifest.webmanifest', './icone-192.png', './octet-longue-vue.webp', './octet-engrenage.webp', './octet-bravo.webp', './octet-perplexe.webp'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(FICHIERS);
    // Les fichiers construits ont un nom changeant : on les lit dans la page d'accueil.
    const page = await (await c.match('./index.html')).text();
    await c.addAll([...page.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((m) => m[1]));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((cles) => Promise.all(cles.filter((k) => k.startsWith('recreer-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(fetch(req)
    .then((rep) => {
      if (rep.ok) { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(req, copie)); }
      return rep;
    })
    .catch(async () => (await caches.match(req, { ignoreSearch: true }))
      || (req.mode === 'navigate' && (await caches.match('./index.html')))
      || new Response('', { status: 503 })));
});
