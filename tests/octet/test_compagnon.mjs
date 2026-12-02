// Tests d'Octet « guide contextuel » (packages/shell/src/octet). Lancé avec bun.
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prochainMessage, retourSurSuggestion, suggererApp, DELAI_ORIENTATION_MS } from '../../packages/shell/src/octet/moteur.ts';
import { SUJETS, BIENVENUE } from '../../packages/shell/src/octet/contenu.ts';
import { nettoyerPasseport, VERSION_PASSEPORT } from '../../packages/shell/src/passeport.ts';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
let ok = 0;
const test = (nom, fn) => { try { fn(); ok += 1; console.log(`  ✓ ${nom}`); } catch (e) { console.error(`  ✗ ${nom}\n    ${e.message}`); process.exitCode = 1; } };

const NOW = Date.parse('2026-12-01T10:00:00Z');
const vide = () => ({ v: 1, vus: [], annonces: [], mesAvis: [], visites: [] });
const ctx = (o = {}) => ({ mode: 'actif', calme: false, evenement: 'ouverture', maintenant: NOW, memoire: vide(), ...o });
const apps = [
  { key: 'a', name: 'Alpha', url: 'https://alphabette.fr/a', description: 'Première appli', status: 'actif' },
  { key: 'b', name: 'Bravo', url: 'https://alphabette.fr/b', status: 'actif' },
  { key: 'c', name: 'Charlie', url: 'https://alphabette.fr/c', status: 'bientot' },
];

test('silence total en pause, masqué ou Mode Calme', () => {
  for (const o of [{ mode: 'pause' }, { mode: 'masque' }, { calme: true }]) {
    assert.equal(prochainMessage(ctx(o)), null);
    assert.equal(prochainMessage(ctx({ ...o, evenement: 'tache-terminee', apps })), null);
  }
});

test('accueil une seule fois, un seul message par visite', () => {
  assert.equal(prochainMessage(ctx()).type, 'bienvenue');
  assert.equal(prochainMessage(ctx({ memoire: { ...vide(), bienvenue: '2026-11-01' } })), null);
  assert.equal(prochainMessage(ctx({ dejaParle: true })), null);
});

test('retour : seulement pour SON avis, une amélioration postérieure, jamais deux fois', () => {
  const memoire = { ...vide(), bienvenue: 'x', mesAvis: [{ id: 'avis-123', app: 'a', date: '2026-11-10' }] };
  const log = { apps: { a: { passage: '2026-11-20', changements: [{ amelioration: 'Le texte est plus gros.', avis: ['avis-123'] }] } } };
  const m = prochainMessage(ctx({ memoire, changelog: log }));
  assert.equal(m.type, 'retour'); assert.match(m.texte, /plus gros/);
  assert.equal(retourSurSuggestion({ ...memoire, annonces: ['avis-123'] }, log), null, 'déjà annoncé');
  assert.equal(retourSurSuggestion({ ...memoire, mesAvis: [{ id: 'avis-999', app: 'a', date: '2026-11-10' }] }, log), null, "avis d'un autre");
  const ancien = { apps: { a: { passage: '2026-11-01', changements: [{ amelioration: 'x', avis: ['avis-123'] }] } } };
  assert.equal(retourSurSuggestion(memoire, ancien), null, 'amélioration antérieure à l’avis');
  assert.equal(prochainMessage(ctx({ memoire: { ...memoire, bienvenue: undefined }, changelog: log })).type, 'retour', 'priorité au retour');
});

test('orientation : fin de tâche, délai de 3 jours, app active et non visitée seulement', () => {
  const m = prochainMessage(ctx({ evenement: 'tache-terminee', apps, appCourante: 'a' }));
  assert.equal(m.type, 'orientation'); assert.equal(m.lien.url, 'https://alphabette.fr/b');
  const recent = { ...vide(), orientation: NOW - DELAI_ORIENTATION_MS + 1000 };
  assert.equal(prochainMessage(ctx({ evenement: 'tache-terminee', apps, memoire: recent })), null, 'cooldown');
  const passe = { ...vide(), orientation: NOW - DELAI_ORIENTATION_MS - 1000 };
  assert.ok(prochainMessage(ctx({ evenement: 'tache-terminee', apps, memoire: passe })));
  assert.equal(suggererApp(apps, ['a', 'b'], undefined, NOW), null, 'bientôt disponible exclue');
  assert.equal(suggererApp(apps, [], 'a', NOW).key, 'b', 'jamais l’appli courante');
});

test('contenu : sujets complets, en français simple, jamais de promesse trompeuse', () => {
  assert.ok(SUJETS.length >= 8);
  for (const s of SUJETS) { assert.ok(s.cle && s.titre && s.simple && s.detail, s.cle); assert.ok(s.simple.split(/[.!?]/).filter(Boolean).length <= 3, `${s.cle} : trop long`); }
  const tout = JSON.stringify([SUJETS, BIENVENUE]);
  assert.doesNotMatch(tout, /bouquet|vous surveille|Dernière chance/i);
  assert.match(SUJETS.find((s) => s.cle === 'octet').simple, /Pause/); assert.match(SUJETS.find((s) => s.cle === 'octet').simple, /Masquer/);
});

test('dock : commandes Pause / Masquer en un clic, rôles et clavier', () => {
  const d = lire('packages/shell/src/octet/dock.ts');
  assert.match(d, /Pause/); assert.match(d, /Masquer/); assert.match(d, /ecrireMode\(/);
  assert.match(d, /aria-live|role/); assert.match(d, /Escape/);
  assert.match(d, /prefers-reduced-motion/);
});

test('voix unique : aucun speechSynthesis dans octet/, alphabetteAudio injecté', () => {
  for (const f of readdirSync(path.join(racine, 'packages/shell/src/octet'))) {
    const code = lire(`packages/shell/src/octet/${f}`).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.doesNotMatch(code, /speechSynthesis|SpeechSynthesisUtterance/, f);
  }
  assert.match(lire('packages/shell/src/octet/OctetGuide.tsx'), /voix: alphabetteAudio/);
});

test('Passeport : le choix d’Octet voyage, une valeur invalide est rejetée', () => {
  assert.equal(nettoyerPasseport({ v: VERSION_PASSEPORT, prefs: { octet: 'masque' } }).prefs.octet, 'masque');
  assert.equal(nettoyerPasseport({ v: VERSION_PASSEPORT, prefs: { octet: '<script>' } }).prefs.octet, undefined);
});

test('pas de popup au démarrage : bulle non modale, différée, sans prise de focus', () => {
  const d = lire('packages/shell/src/octet/dock.ts');
  assert.doesNotMatch(d, /aria-modal.{0,10}true/);
  assert.match(d, /setTimeout/);
});

test('bundle et intégration présents', () => {
  assert.ok(existsSync(path.join(racine, 'public/assets/alphabette-octet.js')));
  assert.match(lire('public/assets/alphabette-barre.js'), /alphabette-octet\.js/);
  assert.match(lire('packages/shell/src/AppShell.tsx'), /OctetGuide/);
});

console.log(`\n${ok} tests Octet (guide) réussis`);
