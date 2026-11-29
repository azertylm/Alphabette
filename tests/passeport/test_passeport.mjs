// Tests du Passeport Alphabette (coffre chiffré de bout en bout) : cryptographie, fusion, service PHP, deux appareils.
// Lancé avec bun (le module importe prefs.ts sans extension) : `bun tests/passeport/test_passeport.mjs`.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let ok = 0;
const test = async (nom, fn) => { try { await fn(); ok += 1; console.log(`  ✓ ${nom}`); } catch (e) { console.error(`  ✗ ${nom}\n    ${e.stack?.split('\n').slice(0, 3).join('\n    ') ?? e.message}`); process.exitCode = 1; } };

// « Navigateur » minimal : un appareil = un jeu de stockage (localStorage, cookies, attributs <html>).
function appareil(hote = 'alphabette.eu') {
  const stock = new Map(); const attrs = {};
  globalThis.localStorage = { getItem: (k) => (stock.has(k) ? stock.get(k) : null), setItem: (k, v) => stock.set(k, String(v)), removeItem: (k) => stock.delete(k) };
  globalThis.location = { hostname: hote, protocol: 'https:' };
  globalThis.document = { cookie: '', documentElement: { setAttribute: (k, v) => { attrs[k] = v; } } };
  return { stock, attrs };
}
const coffre = await import(path.join(racine, 'packages/shell/src/coffre.ts'));
const CLE_SECRETE = 'sk-secret-mistral-0123456789';

// ---------- code Passeport ----------
await test('Code : 28 signes de l’alphabet sans 0/O/1/I, tirage différent à chaque fois', () => {
  const vus = new Set();
  for (let i = 0; i < 50; i++) { const c = coffre.genererCode(); assert.match(c, /^[A-HJ-NP-Z2-9]{28}$/); vus.add(c); }
  assert.equal(vus.size, 50);
});
await test('Code : saisie tolérante (minuscules, tirets, espaces), refus des codes faux', () => {
  const c = coffre.genererCode();
  assert.equal(coffre.normaliserCode(coffre.formaterCode(c).toLowerCase().replace(/-/g, ' ')), c);
  assert.equal(coffre.normaliserCode(c.slice(1)), null);
  assert.equal(coffre.normaliserCode('0'.repeat(28)), null);
  assert.equal(coffre.normaliserCode(`<script>${c}`), null);
});

// ---------- dérivation et chiffrement ----------
const code = coffre.genererCode();
const cles = await coffre.deriverCles(code);
await test('Dérivation : déterministe ; identifiant, jeton et clé sont indépendants', async () => {
  const bis = await coffre.deriverCles(code);
  assert.equal(bis.id, cles.id); assert.equal(bis.jeton, cles.jeton);
  assert.notEqual(cles.id, cles.jeton);
  assert.match(cles.id, /^[A-Za-z0-9_-]{24}$/); assert.match(cles.jeton, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(cles.cle.extractable, false, 'la clé de chiffrement ne peut pas être exportée');
  assert.notEqual((await coffre.deriverCles(coffre.genererCode())).id, cles.id);
});
await test('Chiffrement : aller-retour, et le bloc ne contient aucun réglage en clair', async () => {
  const contenu = coffre.versContenu({ theme: 'nuit', density: 'xlarge', contraste: 'eleve', ia: [{ fournisseur: 'mistral', cle: CLE_SECRETE }] }, 1000);
  const bloc = await coffre.chiffrerContenu(contenu, cles);
  const brut = Buffer.from(bloc, 'base64url').toString('latin1');
  for (const mot of [CLE_SECRETE, 'mistral', 'nuit', 'xlarge', 'theme']) assert.ok(!bloc.includes(mot) && !brut.includes(mot), `fuite : ${mot}`);
  assert.deepEqual(coffre.depuisContenu(await coffre.dechiffrerContenu(bloc, cles)).ia, [{ fournisseur: 'mistral', cle: CLE_SECRETE }]);
  assert.notEqual(bloc, await coffre.chiffrerContenu(contenu, cles), 'IV aléatoire : deux chiffrements diffèrent');
});
await test('Chiffrement : mauvais code, bloc altéré ou bloc d’un autre coffre = refus net', async () => {
  const bloc = await coffre.chiffrerContenu(coffre.versContenu({ theme: 'jour' }), cles);
  const autre = await coffre.deriverCles(coffre.genererCode());
  await assert.rejects(coffre.dechiffrerContenu(bloc, autre), /Impossible de déchiffrer/);
  const o = Buffer.from(bloc, 'base64url'); o[o.length - 3] ^= 1;
  await assert.rejects(coffre.dechiffrerContenu(o.toString('base64url'), cles), /Impossible de déchiffrer/);
  // Même clé mais autre adresse de coffre : la donnée associée (AAD) fait échouer le rejeu d'un bloc ailleurs.
  await assert.rejects(coffre.dechiffrerContenu(bloc, { ...cles, id: 'A'.repeat(24) }), /Impossible de déchiffrer/);
});
await test('Contenu reçu : seules les valeurs attendues passent (jamais de code ni de valeurs hors limites)', async () => {
  const sale = { v: 1, champs: { theme: { v: '<img onerror=x>', t: 5 }, density: { v: 'enorme', t: 5 }, voix: { v: { vitesse: 99 }, t: 5 }, favoris: { v: ['ok-app', '../etc', 'a'.repeat(99)], t: 5 }, inconnu: { v: 1, t: 5 }, ia: { v: [{ fournisseur: 'x y', cle: 'court' }], t: 5 } } };
  const bloc = await coffre.chiffrerContenu(sale, cles);
  const r = coffre.depuisContenu(await coffre.dechiffrerContenu(bloc, cles));
  assert.equal(r.theme, undefined); assert.equal(r.density, undefined); assert.equal(r.ia, undefined);
  assert.deepEqual(r.favoris, ['ok-app']);
  assert.equal(r.voix?.vitesse, undefined);
});

// ---------- fusion ----------
await test('Fusion : réglage par réglage, le plus récent gagne ; commutative et idempotente', () => {
  const a = coffre.versContenu({ theme: 'nuit', density: 'large' }, 1000);
  const b = { v: 1, champs: { theme: { v: 'jour', t: 2000 }, calme: { v: true, t: 1500 } } };
  const f = coffre.fusionner(a, b);
  assert.deepEqual(coffre.depuisContenu(f), { theme: 'jour', density: 'large', calme: true });
  assert.deepEqual(coffre.fusionner(b, a).champs, f.champs);
  assert.deepEqual(coffre.fusionner(f, f).champs, f.champs);
});
await test('Contenu : un réglage inchangé garde sa date (pas de faux « plus récent »)', () => {
  const a = coffre.versContenu({ theme: 'nuit' }, 1000);
  assert.equal(coffre.versContenu({ theme: 'nuit' }, 9999, a).champs.theme.t, 1000);
  assert.equal(coffre.versContenu({ theme: 'jour' }, 9999, a).champs.theme.t, 9999);
});

// ---------- réglages sur l'appareil ----------
await test('Appareil : appliquer pose thème/taille/contraste sur <html> et garde de quoi annuler', () => {
  const { attrs } = appareil();
  const avant = coffre.appliquerReglages({ theme: 'nuit', density: 'xlarge', contraste: 'eleve', calme: true, dictee: { langue: 'fr-FR', auto: true }, voix: { vitesse: 0.8 }, ia: [{ fournisseur: 'mistral', cle: CLE_SECRETE }] });
  assert.equal(attrs['data-ab-theme'], 'nuit'); assert.equal(attrs['data-ab-density'], 'xlarge'); assert.equal(attrs['data-ab-contraste'], 'eleve');
  const maintenant = coffre.collecterReglages();
  assert.equal(maintenant.contraste, 'eleve'); assert.deepEqual(maintenant.voix, { vitesse: 0.8 }); assert.equal(maintenant.ia[0].cle, CLE_SECRETE);
  assert.equal(avant.ia, undefined);
});

// ---------- service PHP ----------
const php = spawnSync('php', ['-v']);
if (php.status !== 0) { console.log('  (php absent : tests serveur ignorés)'); }
else {
  const prive = mkdtempSync(path.join(tmpdir(), 'coffre-'));
  const web = mkdtempSync(path.join(tmpdir(), 'coffre-web-'));
  mkdirSync(path.join(web, 'api'));
  for (const n of ['lot6-commun.php', 'coffre.php']) cpSync(path.join(racine, 'serveur/php', n), path.join(web, 'api', n));
  const port = 19300 + Math.floor(Math.random() * 500);
  const srv = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', web], { env: { ...process.env, ALPHABETTE_PRIVATE_DIR: prive }, stdio: process.env.DEBUG_PHP ? 'inherit' : 'ignore' });
  await new Promise((r) => setTimeout(r, 900));
  const origine = `http://127.0.0.1:${port}`;
  const post = (corps, ent = {}) => fetch(`${origine}/api/coffre.php`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...ent }, body: JSON.stringify(corps) });
  try {
    const c1 = await coffre.deriverCles(coffre.genererCode());
    const bloc1 = await coffre.chiffrerContenu(coffre.versContenu({ theme: 'nuit', ia: [{ fournisseur: 'mistral', cle: CLE_SECRETE }] }), c1);
    await test('Service : création (201), lecture, jeton faux refusé (403), coffre inconnu (404)', async () => {
      const e = await post({ action: 'ecrire', id: c1.id, jeton: c1.jeton, si_version: 0, bloc: bloc1 });
      assert.equal(e.status, 201, JSON.stringify(await e.clone().json()));
      const l = await post({ action: 'lire', id: c1.id, jeton: c1.jeton });
      assert.deepEqual([l.status, (await l.json()).bloc], [200, bloc1]);
      assert.equal((await post({ action: 'lire', id: c1.id, jeton: 'A'.repeat(43) })).status, 403);
      assert.equal((await post({ action: 'lire', id: 'B'.repeat(24), jeton: c1.jeton })).status, 404);
    });
    await test('Service : le disque ne contient ni réglage, ni clé API, ni jeton en clair', () => {
      const fichiers = readdirSync(path.join(prive, 'coffres')).filter((f) => f.endsWith('.coffre'));
      assert.equal(fichiers.length, 1);
      const texte = readFileSync(path.join(prive, 'coffres', fichiers[0]), 'utf8');
      for (const mot of [CLE_SECRETE, 'mistral', 'nuit', c1.jeton, c1.id]) assert.ok(!texte.includes(mot), `fuite sur disque : ${mot}`);
      assert.ok(texte.includes(createHash('sha256').update(c1.jeton).digest('hex')), 'seule l’empreinte du jeton est gardée');
      assert.ok(!fichiers[0].includes(c1.id), 'nom de fichier = SHA-256 de l’adresse');
    });
    await test('Service : version obsolète = 409 avec la version courante ; mise à jour = 200', async () => {
      const bloc2 = await coffre.chiffrerContenu(coffre.versContenu({ theme: 'jour' }), c1);
      const ok1 = await post({ action: 'ecrire', id: c1.id, jeton: c1.jeton, si_version: 1, bloc: bloc2 });
      assert.deepEqual([ok1.status, (await ok1.json()).version], [200, 2]);
      const vieux = await post({ action: 'ecrire', id: c1.id, jeton: c1.jeton, si_version: 1, bloc: bloc1 });
      assert.deepEqual([vieux.status, (await vieux.json()).version], [409, 2]);
    });
    await test('Service : entrées invalides, bloc trop gros ou non base64url, méthode GET refusés', async () => {
      assert.equal((await post({ action: 'lire', id: 'court', jeton: c1.jeton })).status, 400);
      assert.ok([400, 413].includes((await post({ action: 'ecrire', id: c1.id, jeton: c1.jeton, si_version: 2, bloc: 'A'.repeat(40000) })).status));
      assert.equal((await post({ action: 'ecrire', id: c1.id, jeton: c1.jeton, si_version: 2, bloc: '<script>' })).status, 400);
      assert.equal((await fetch(`${origine}/api/coffre.php`)).status, 405);
    });
    await test('Service : CORS limité à l’écosystème Alphabette', async () => {
      const a = await post({ action: 'lire', id: c1.id, jeton: c1.jeton }, { Origin: 'https://quiz.alphabette.fr' });
      assert.equal(a.headers.get('access-control-allow-origin'), 'https://quiz.alphabette.fr');
      const b = await post({ action: 'lire', id: c1.id, jeton: c1.jeton }, { Origin: 'https://evil.example' });
      assert.equal(b.headers.get('access-control-allow-origin'), null);
    });
    await test('Service : le droit à l’effacement supprime le coffre ; un autre jeton ne le peut pas', async () => {
      assert.equal((await post({ action: 'supprimer', id: c1.id, jeton: 'C'.repeat(43) })).status, 403);
      assert.equal((await post({ action: 'supprimer', id: c1.id, jeton: c1.jeton })).status, 200);
      assert.equal((await post({ action: 'lire', id: c1.id, jeton: c1.jeton })).status, 404);
    });

    // ---------- deux appareils, de bout en bout ----------
    const codeCommun = coffre.genererCode();
    let A, B;
    await test('Deux appareils : A crée le coffre (thème nuit, texte très grand, clé API) ; B, vide, retrouve tout', async () => {
      A = appareil('alphabette.fr');
      coffre.appliquerReglages({ theme: 'nuit', density: 'xlarge', contraste: 'eleve', voix: { vitesse: 0.9 }, ia: [{ fournisseur: 'mistral', cle: CLE_SECRETE }] });
      coffre.memoriserCode(codeCommun);
      const ra = await coffre.synchroniserCetAppareil(origine);
      assert.equal(ra.etat, 'cree');
      B = appareil('alphabette.eu'); // autre domaine, autre stockage : rien en commun, sauf le code Passeport
      assert.equal(coffre.collecterReglages().theme, undefined);
      coffre.memoriserCode(codeCommun);
      const rb = await coffre.synchroniserCetAppareil(origine);
      assert.equal(rb.etat, 'synchronise');
      assert.equal(B.attrs['data-ab-theme'], 'nuit'); assert.equal(B.attrs['data-ab-density'], 'xlarge'); assert.equal(B.attrs['data-ab-contraste'], 'eleve');
      const r = coffre.collecterReglages();
      assert.equal(r.ia[0].cle, CLE_SECRETE); assert.equal(r.voix.vitesse, 0.9);
    });
    await test('Deux appareils : modifications simultanées fusionnées (409 → relecture), rien d’écrasé', async () => {
      // B change la taille du texte ; A (en même temps) change la voix.
      B = appareil('alphabette.eu'); coffre.memoriserCode(codeCommun);
      await coffre.synchroniserCetAppareil(origine);
      coffre.appliquerReglages({ density: 'normal' });
      const contenuB = coffre.contenuLocal();
      const memoB = new Map(B.stock);
      A = appareil('alphabette.fr'); coffre.memoriserCode(codeCommun);
      await coffre.synchroniserCetAppareil(origine);
      coffre.appliquerReglages({ voix: { vitesse: 1.2 } });
      await new Promise((r) => setTimeout(r, 5));
      const sa = await coffre.synchroniserCetAppareil(origine); // A écrit sa voix (version 3)
      assert.ok(['fusionne', 'synchronise'].includes(sa.etat), sa.etat);
      // B, resté sur la version précédente, écrit : conflit détecté et fusionné.
      B = appareil('alphabette.eu'); for (const [k, v] of memoB) B.stock.set(k, v);
      const { resultat, contenu } = await coffre.synchroniser(codeCommun, origine, contenuB);
      const fin = coffre.depuisContenu(contenu);
      assert.equal(fin.density, 'normal', 'le choix de B est gardé');
      assert.equal(fin.voix.vitesse, 1.2, 'le choix de A est gardé');
      assert.equal(fin.ia[0].cle, CLE_SECRETE, 'la clé API n’a pas été perdue');
      assert.ok(resultat.version >= 3);
    });
    await test('Clé API : un appareil sans clé n’efface pas celle des autres ; retirer la clé la retire partout', async () => {
      // C (neuf, sans clé) se synchronise : la clé de A/B doit survivre.
      appareil('alphabette.eu'); coffre.memoriserCode(codeCommun);
      await coffre.synchroniserCetAppareil(origine);
      assert.equal(coffre.collecterReglages().ia[0].cle, CLE_SECRETE);
      // C la retire volontairement.
      coffre.retirerCleIA(Date.now() + 10);
      await coffre.synchroniserCetAppareil(origine);
      assert.equal(coffre.collecterReglages().ia, undefined);
      // Un autre appareil D qui avait la clé en local la perd à la synchro (la pierre tombale est plus récente).
      appareil('alphabette.fr'); coffre.memoriserCode(codeCommun);
      coffre.appliquerReglages({ ia: [{ fournisseur: 'mistral', cle: CLE_SECRETE }] });
      const vieux = coffre.contenuLocal(); vieux.champs.ia.t = 1; coffre.memoriserContenu(vieux);
      await coffre.synchroniserCetAppareil(origine);
      assert.equal(coffre.collecterReglages().ia, undefined);
    });
    await test('Rejoindre : un code inconnu (faute de frappe) est signalé et ne crée AUCUN coffre', async () => {
      const B2 = appareil();
      await assert.rejects(coffre.rejoindreCoffre(coffre.genererCode(), origine), /Aucun Passeport/);
      assert.equal(coffre.codeLocal(), null, 'le code fautif n’est pas retenu');
      assert.equal(B2.stock.size, 0);
      await coffre.rejoindreCoffre(codeCommun, origine);
      assert.equal(coffre.codeLocal(), codeCommun);
      assert.equal(coffre.collecterReglages().density, 'normal');
    });
    await test('Deux appareils : un faux code ne lit rien (coffre inexistant → nouveau coffre vide, jamais les données des autres)', async () => {
      appareil();
      const intrus = coffre.genererCode();
      const { contenu } = await coffre.synchroniser(intrus, origine, coffre.versContenu({}));
      assert.deepEqual(contenu.champs, {});
    });
  } finally { srv.kill(); }
}

console.log(`${ok} test(s) Passeport réussis`);
