/*
 * Service worker d'Alphabette (alphabette.fr et alphabette.eu, chacun le sien : même fichier, portée « / »).
 * Volontairement minimal et sûr : jamais de copie d'une page, d'une API ni d'une application (elles sont
 * mises à jour sans cesse). Seule la page « Hors connexion » et les icônes sont gardées, pour que l'application
 * installée affiche un message clair au lieu de l'erreur du navigateur quand le réseau manque.
 * Les anciennes applications qui ont leur propre service worker (portée plus étroite) ne sont pas touchées.
 */
const VERSION = 'alphabette-pwa-v2';
const HORS_LIGNE = '/hors-ligne.html';
const GARDES = [HORS_LIGNE, '/icons/icon-192.png?v=2', '/icons/icon-512.png?v=2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(GARDES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((noms) => Promise.all(noms.filter((n) => n.startsWith('alphabette-pwa-') && n !== VERSION).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || r.mode !== 'navigate') return;      // tout le reste passe directement par le réseau
  const u = new URL(r.url);
  if (u.origin !== self.location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/sso/')) return;
  e.respondWith(fetch(r).catch(() => caches.match(HORS_LIGNE)));
});
