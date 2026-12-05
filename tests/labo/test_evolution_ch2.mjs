// Chantier 2 : modes d'évolution, copie d'origine figée, version d'origine publiée, lien discret et bandeau (320 px, 280 px, zoom BIG).
//   CHROME_PATH=/usr/bin/google-chrome node tests/labo/test_evolution_ch2.mjs
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const tmp = mkdtempSync(path.join(os.tmpdir(), 'evo2-'));
process.env.EVOLUTION_DONNEES = path.join(tmp, 'data');
const E = await import('../../scripts/labo/evolution.mjs');
const B = await import('../../scripts/labo/bac-a-sable.mjs');
let n = 0; const ok = (nom) => { n++; console.log('✔', nom); };
const ecrire = (f, v) => { mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(v)); };
const REF_A = 'a'.repeat(40), REF_B = 'b'.repeat(40);

// 1. Lecture des 3 modes dans le registre, avec défauts prudents.
const communaute = { apps: [
  { id: 'c-libre', name: 'Libre', createur: 'Léa', mode_evolution: 'communautaire', limites_createur: 'Ne pas changer les règles du jeu. Garder les couleurs.' },
  { id: 'c-accord', mode_evolution: 'avec_accord' }, { id: 'c-defaut', name: 'Défaut' }] };
const evolution = { defaut_alphabette: 'communautaire', apps: { 'mon-outil': { mode_evolution: 'avec_accord', limites_createur: 'Ne pas toucher au calcul.' } } };
const registre = { apps: [{ id: 'mon-outil' }, { id: 'autre-appli' }, { id: 'lidarsol' }, { id: 'wikicom', vitrine: true }] };
const ctx = { communaute, evolution, registre };
assert.equal(E.modeDe('c-libre', ctx).mode, 'communautaire'); assert.match(E.modeDe('c-libre', ctx).limites_createur, /règles du jeu/);
assert.equal(E.modeDe('c-accord', ctx).mode, 'avec_accord');
assert.equal(E.modeDe('c-defaut', ctx).mode, 'intouchable', 'défaut prudent du collectif');
assert.equal(E.modeDe('autre-appli', ctx).mode, 'communautaire', "défaut des applis d'Alphabette");
assert.equal(E.modeDe('mon-outil', ctx).mode, 'avec_accord');
assert.equal(E.modeDe('lidarsol', { ...ctx, evolution: { apps: { lidarsol: { mode_evolution: 'communautaire' } } } }).mode, 'intouchable', 'sanctuaire : toujours intouchable');
assert.equal(E.modeDe('wikicom', { ...ctx, evolution: { apps: { wikicom: { mode_evolution: 'communautaire' } } } }).mode, 'intouchable', 'vitrine .fr : toujours intouchable');
assert.deepEqual(E.verifierRegistre(communaute, evolution), []);
assert.ok(E.verifierRegistre({ apps: [{ id: 'c-x', mode_evolution: 'libre_service' }] }, {}).length);
assert.ok(E.verifierRegistre({ apps: [{ id: 'c-x', mode_evolution: 'intouchable', limites_createur: 'inutile' }] }, {}).length);
ok('lecture des 3 modes dans le registre ; défauts prudents ; sanctuaires et vitrine toujours intouchables');

// 2. Copie d'origine : on ajoute, on ne modifie jamais.
const fiches = { apps: [{ id: 'c-test-origine', name: 'Appli de test', createur: 'Léa', createdAt: '2026-12-01T10:00:00Z', description: 'Test', heberge: { depot: 'lea/appli-test', ref: REF_A } }, { id: 'c-test-sans-evolution', name: 'Autre', createur: 'Max', createdAt: '2026-12-02T10:00:00Z', heberge: { depot: 'max/autre', ref: REF_A } }] };
let orig = E.enregistrerOrigine('c-test-origine', fiches, { origines: {} });
orig = E.enregistrerOrigine('c-test-sans-evolution', fiches, orig);
assert.deepEqual(orig.origines['c-test-origine'], { createur: 'Léa', depose_le: '2026-12-01', depot: 'lea/appli-test', ref: REF_A });
assert.throws(() => E.enregistrerOrigine('c-test-origine', fiches, orig), /déjà figée/);
assert.deepEqual(E.origineIntacte(orig, orig), []);
assert.match(E.origineIntacte(orig, { origines: { ...orig.origines, 'c-test-origine': { ...orig.origines['c-test-origine'], ref: REF_B } } })[0], /modifiée/);
assert.match(E.origineIntacte(orig, { origines: { 'c-test-sans-evolution': orig.origines['c-test-sans-evolution'] } })[0], /retirée/);
assert.equal(E.origineIntacte({ origines: {} }, orig).length, 0, 'ajouter une origine est permis');
assert.deepEqual(E.verifierOrigines(fiches, orig), []);
assert.ok(E.verifierOrigines(fiches, { origines: {} }).length === 2);
ok("copie d'origine : figée une seule fois ; toute modification ou suppression est détectée ; ajout permis");

// 3. Publication : version évoluée (ref B) + version d'origine (ref A), l'appli sans évolution n'a pas de lien.
ecrire(path.join(process.env.EVOLUTION_DONNEES, 'labo/origines.json'), orig);
const site = path.join(tmp, 'site');
const local = path.join(tmp, 'src'); cpSync(path.join(aqui, 'fixtures/origine'), local, { recursive: true });
const evoluee = { ...fiches.apps[0], heberge: { depot: 'lea/appli-test', ref: REF_B } };
const sans = { ...fiches.apps[1] };
const base = await new Promise((ok2) => { const s = http.createServer((q, r) => { const f = path.join(site, decodeURIComponent(q.url.split('?')[0])); const p = existsSync(f) && !f.endsWith('/') && !/\.\w+$/.test(f) ? path.join(f, 'index.html') : f.endsWith('/') ? path.join(f, 'index.html') : f; if (!existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': p.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/plain' }); r.end(readFileSync(p)); }); s.listen(0, '127.0.0.1', () => ok2(s)); });
const url = `http://127.0.0.1:${base.address().port}`;
const r1 = await B.preparerApp(evoluee, site, { origine: url, local: path.join(local, 'c-test-origine') });
assert.equal(r1.ok, true); assert.equal(r1.origine_publiee, true);
const lire = (...p) => readFileSync(path.join(site, 'createurs', ...p), 'utf8');
assert.match(lire('c-test-origine', 'app/index.html'), /version évoluée/);
assert.match(lire('c-test-origine', 'origine/app/index.html'), /version d'origine/);
assert.equal(lire('c-test-origine', 'origine/app/index.html').includes('Telle que déposée par la créatrice.'), true);
assert.match(lire('c-test-origine', 'index.html'), /<footer class="pied-origine"><a href="origine\/">Voir la version d’origine de Léa<\/a><\/footer>/);
assert.match(lire('c-test-origine', 'origine/index.html'), /Version d’origine de « Appli de test », conservée intacte telle que Léa l’a déposée le 1 décembre 2026/);
assert.match(lire('c-test-origine', 'origine/index.html'), /<a href="\.\.\/">Revenir à la version évoluée par la communauté<\/a>/);
assert.match(lire('c-test-origine', 'origine/index.html'), /name="robots" content="noindex"/);
assert.match(lire('c-test-origine', 'origine/index.html'), /frame-src [^;]*\/createurs\/c-test-origine\/origine\/app\//);
assert.match(lire('c-test-origine', 'origine/app/.htaccess'), /sandbox/);
assert.doesNotMatch(lire('c-test-origine', 'index.html'), /Revenir à la version évoluée/);
const r2 = await B.preparerApp(sans, site, { origine: url, local: path.join(local, 'c-test-sans-evolution') });
assert.equal(r2.ok, true); assert.ok(!existsSync(path.join(site, 'createurs/c-test-sans-evolution/origine')));
assert.doesNotMatch(lire('c-test-sans-evolution', 'index.html'), /pied-origine"/);
// Une seconde publication ne touche pas la copie d'origine (octet pour octet).
const avant = lire('c-test-origine', 'origine/app/index.html');
await B.preparerApp(evoluee, site, { origine: url, local: path.join(local, 'c-test-origine') });
assert.equal(lire('c-test-origine', 'origine/app/index.html'), avant);
ok("publication : arrivée sur la version évoluée, version d'origine à /origine/ (octet pour octet), pas de lien si rien n'a évolué");

// 4. Lisibilité : 320 px, 280 px et zoom BIG ; un seul lien discret, pas de bouton de choix ; retour fonctionnel.
const { chromium } = createRequire(import.meta.url)('playwright');
const nav = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
for (const [l, h] of [[320, 568], [280, 653]]) {
  for (const zoom of [1, 1.5]) {
    const ctx2 = await nav.newContext({ viewport: { width: l, height: h }, isMobile: true, hasTouch: true });
    const page = await ctx2.newPage();
    await page.route('**/api/pilotage.php*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    await page.goto(`${url}/createurs/c-test-origine/`, { waitUntil: 'load' });
    await page.evaluate((z) => document.documentElement.style.setProperty('--ab-zoom', String(z)), zoom);
    const lien = page.locator('.pied-origine a');
    assert.equal(await lien.count(), 1, 'un seul lien vers la version d\'origine');
    await lien.scrollIntoViewIfNeeded();
    const box = await lien.boundingBox();
    assert.ok(box.height >= 44, `zone tactile ${box.height}px`); assert.ok(box.x >= 0 && box.x + box.width <= l + 1, `lien dans l'écran à ${l}px (zoom ${zoom})`);
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, `pas de défilement horizontal à ${l}px zoom ${zoom}`);
    assert.equal(await page.locator('text=/version d.origine/i').count(), 1, 'aucun autre bouton ou choix de version');
    await lien.click(); await page.waitForURL('**/origine/');
    const bandeau = page.locator('.origine-bandeau');
    assert.ok(await bandeau.isVisible());
    const bb = await bandeau.boundingBox(); assert.ok(bb.width <= l + 1);
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0);
    const retour = bandeau.locator('a'); assert.ok((await retour.boundingBox()).height >= 44);
    await retour.click(); await page.waitForURL(/\/createurs\/c-test-origine\/$/);
    await ctx2.close();
  }
}
await nav.close(); base.close();
ok('lecture à 320 px et 280 px, zoom BIG (×1,5) : lien discret de 44 px au moins, sans débordement ; bandeau honnête et retour à la version évoluée');

// 5. Dépôt réel : origines et registre conformes.
delete process.env.EVOLUTION_DONNEES;
console.log(`\n${n} vérifications réussies (chantier 2)`);
process.exit(0);
