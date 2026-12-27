/**
 * Essai de bout en bout de « Recréer un site » sur le site fictif : les 11 étapes, la marque, le blocage, l'archive.
 *   (cd applis/recreer-un-site && bun install && bun run build:static) && node tests/recreer-un-site/test_appli.mjs
 * Playwright : PLAYWRIGHT=<dossier du paquet> ; navigateur : CHROME_PATH.
 */
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const racine = path.resolve(import.meta.dirname, '..', '..');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const captures = process.env.CAPTURES || mkdtempSync(path.join(os.tmpdir(), 'recreer-'));
mkdirSync(captures, { recursive: true });
const serveur = (port, extra = {}) => spawn('php', ['-S', `127.0.0.1:${port}`, path.join(racine, 'tests/recreer-un-site/routeur.php')], {
  stdio: 'ignore', env: { ...process.env, HOME: mkdtempSync(path.join(os.tmpdir(), 'rec-')), ALPHABETTE_AUDIT_LOCAL: '1', PHP_CLI_SERVER_WORKERS: '4', ...extra },
});
const serveurs = [serveur(8210), serveur(8211, { RECREER_CAS: 'interdit' })];
await new Promise((r) => setTimeout(r, 1200));
const nav = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const erreurs = [];
try {
  const ctx = await nav.newContext({ viewport: { width: 360, height: 780 }, /* densité 1 : l'émulation d'une densité 2 divise à tort la largeur des cadres isolés */ serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => {
    const u = new URL(r.request().url());
    if (u.pathname.startsWith('/assets/')) return r.fulfill({ path: path.join(racine, 'public', u.pathname) }).catch(() => r.abort());
    return r.abort();
  });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => erreurs.push(e.message));
  const tient = async (ou) => { const d = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(d <= 0, `${ou} déborde de ${d} px`); };
  const photo = (n, plein = false) => (plein && !process.env.CAPTURES_ENTIERES ? null : p.screenshot({ path: path.join(captures, `${n}.png`), fullPage: plein }));

  await p.goto('http://127.0.0.1:8210/apps/recreer-un-site/');
  await p.waitForSelector('#ab-lire', { timeout: 8000 });
  await tient('accueil'); await photo('1-accueil');

  // Barre officielle : l'offre affichée est la bonne (contrôle « Abonnement »).
  await p.getByRole('button', { name: /abonne/i }).first().click(); await p.waitForTimeout(500);
  const offre = await p.evaluate(() => document.body.innerText);
  assert.match(offre, /15\s?€/); assert.doesNotMatch(offre, /40\s?€/);
  await p.reload(); await p.waitForSelector('#ab-lire');

  // Un site qui refuse les robots : arrêt net, expliqué.
  await p.fill('#adresse', 'http://127.0.0.1:8211/');
  assert.ok(await p.locator('button.principal').isDisabled(), 'rien ne part sans la case cochée');
  await p.locator('form .coche input').check();
  await p.click('button.principal');
  await p.waitForSelector('.refus');
  assert.match(await p.textContent('.refus'), /robots/);
  await tient('refus'); await photo('2-refus');

  // Le site fictif, analysé pour de vrai par le service.
  const [rep] = await Promise.all([p.waitForResponse(/recreer-recon/), p.getByRole('button', { name: 'Essayer avec un site fictif' }).click()]);
  assert.equal(rep.status(), 200, 'le service a vraiment lu le site fictif');
  await p.waitForSelector('#etape-6[data-etat=finie]', { timeout: 40000 });
  assert.equal(await p.locator('.etape').count(), 11);
  assert.match(await p.textContent('#etape-6'), /ouvertes en 360 px, aucune ne déborde/);
  assert.ok(await p.getByRole('button', { name: 'Télécharger mon site' }).isDisabled(), 'pas de livraison sans marque');
  await tient('atelier'); await photo('3-atelier'); await photo('3-atelier-entier', true);

  // Garder le nom d'origine bloque la livraison.
  await p.fill('#nom', 'La Mie Fictive'); await p.getByRole('button', { name: 'C’est ma marque' }).click();
  await p.waitForSelector('#etape-9[data-etat=bloquee]');
  assert.ok(await p.getByRole('button', { name: 'Télécharger mon site' }).isDisabled(), 'nom d’origine bloqué');
  // Recopier une phrase d'origine aussi.
  await p.fill('#nom', 'Le Fournil des Dunes');
  await p.fill('#phrase', "Chaque matin, notre fournil inventé pétrit des miches de papier et des croissants de rêve.");
  await p.waitForSelector('#etape-9[data-etat=bloquee]');
  assert.match(await p.textContent('#etape-9 .refus'), /phrase d'origine/);
  await photo('4-blocage');

  // Une vraie marque : tout se débloque.
  await p.fill('#phrase', 'Du pain au levain et des brioches, façonnés sur place pour le quartier.');
  await p.fill('#activite', 'boulangerie artisanale'); await p.fill('#ville', 'La Grande-Motte');
  await p.fill('#telephone', '00 00 00 00 00'); await p.fill('#email', 'bonjour@exemple.fr');
  for (const n of ['Bouton « Appeler » dès l’accueil', 'Lien « Remonter en haut »']) await p.getByText(n).click();
  await p.waitForSelector('#etape-9[data-etat=finie]');
  await p.waitForSelector('#etape-11[data-etat=vous]', { timeout: 40000 });
  await photo('5-pret-entier', true);
  await p.evaluate(() => document.querySelector('.vitrine').scrollIntoView()); await p.waitForTimeout(600); await photo('6-apercu');
  await p.frameLocator('iframe').getByRole('link', { name: 'Contact', exact: true }).click();
  await p.waitForFunction(() => document.querySelector('#page').value === 'contact.html');
  await photo('7-contact');

  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Télécharger mon site' }).click()]);
  assert.equal(dl.suggestedFilename(), 'le-fournil-des-dunes.zip');
  const zip = path.join(captures, 'site.zip'), sortie = path.join(captures, 'site');
  await dl.saveAs(zip);
  execFileSync('python3', ['-c', 'import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;z.extractall(sys.argv[2])', zip, sortie]);
  const accueil = readFileSync(path.join(sortie, 'index.html'), 'utf8');
  assert.match(accueil, /Le Fournil des Dunes/); assert.doesNotMatch(accueil, /Mie Fictive|127\.0\.0\.1|b3541e/i);
  const [rap] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Télécharger le rapport' }).click()]);
  await rap.saveAs(path.join(captures, 'rapport.md'));

  // Le site téléchargé, ouvert seul, à 360 px et sur ordinateur.
  const s = await ctx.newPage(); s.on('pageerror', (e) => erreurs.push(`site : ${e.message}`));
  for (const f of ['index.html', 'produits.html', 'a-propos.html', 'contact.html', 'mentions-legales.html', 'presentation.html']) {
    await s.goto(`file://${sortie}/${f}`);
    assert.ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${f} déborde`);
  }
  await s.setViewportSize({ width: 1280, height: 900 }); await s.goto(`file://${sortie}/index.html`); await s.screenshot({ path: path.join(captures, '8-site-ordinateur.png'), fullPage: true });

  // BIG au plus grand, nuit, puis retour : la liste est gardée sur l'appareil.
  await p.evaluate(() => { document.documentElement.scrollTop = 0; });
  await p.click('#ab-theme').catch(() => p.evaluate(() => { document.documentElement.dataset.abTheme = 'nuit'; }));
  await p.waitForTimeout(400); await photo('9-nuit-entier', true);
  const big = p.locator('#ab-big, [aria-label^="BIG"]').first();
  for (let i = 0; i < 4; i++) { await big.click({ force: true }); await p.waitForTimeout(250); await tient(`BIG cran ${i + 1}`); if (i === 1) await photo('10-big'); }
  await p.reload(); await p.waitForSelector('.projets');
  assert.match(await p.textContent('.projets'), /Le Fournil des Dunes/);
  await tient('accueil avec liste'); await photo('11-liste');
  // Aucun bouton de l'appli sous 48 px.
  const petits = await p.evaluate(() => [...document.querySelectorAll('main button,main input:not([type=checkbox]):not([type=radio]),main select')].filter((b) => b.offsetHeight && b.offsetHeight < 47).map((b) => b.textContent));
  assert.deepEqual(petits, []);
  assert.deepEqual(erreurs, []);
  console.log(`appli : essai de bout en bout réussi, captures dans ${captures}`);
} finally { await nav.close(); serveurs.forEach((s) => s.kill()); }
