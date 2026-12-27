/** Écrit dist/sw.js : l'application et tous les prompts restent disponibles sans connexion. */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const racine = path.resolve('dist');
const lister = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? lister(path.join(d, e.name)) : [path.join(d, e.name)]));
const fichiers = lister(racine).map((f) => path.relative(racine, f).split(path.sep).join('/')).filter((f) => f !== 'sw.js').sort();
const empreinte = createHash('sha256');
for (const f of fichiers) empreinte.update(f).update(readFileSync(path.join(racine, f)));
const version = empreinte.digest('hex').slice(0, 12);
const base = ['./', ...fichiers.filter((f) => f !== 'index.html' && !f.startsWith('donnees/t/'))];
const lots = fichiers.filter((f) => f.startsWith('donnees/t/'));

writeFileSync(path.join(racine, 'sw.js'), `/* Généré par faire-sw.mjs */
const CACHE = 'bibliotheque-prompts-${version}', COMMUN = 'bibliotheque-prompts-commun';
const BASE = ${JSON.stringify(base)}, LOTS = ${JSON.stringify(lots)};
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
  if (/(^|\\.)(alphabette|lidarsol)\\.(fr|eu)$/.test(u.hostname) && /^\\/(assets|shared|labo|l|m|r)\\/.*\\.(js|css|webp|json|woff2|bin)$/.test(u.pathname)) {
    e.respondWith(caches.open(COMMUN).then((c) => c.match(r, { ignoreSearch: true }).then((m) => {
      const neuf = fetch(r).then((p) => { if (p.ok || p.type === 'opaque') c.put(r, p.clone()); return p; });
      if (m) { neuf.catch(() => {}); return m; }
      return neuf;
    })));
  }
});
`);
console.log(`sw.js : ${fichiers.length} fichiers, version ${version}`);
