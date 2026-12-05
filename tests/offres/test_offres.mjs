// Tests des offres : catalogue, absence de formule groupée, absence de dark pattern. Lancé avec bun (importe du TS).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OFFRES, ENGAGEMENTS, LICENCES, OPTIONS_A_LA_CARTE, optionsActives, lienDevis, etatAcces, PRIX_CONFORT_CENTIMES } from '../../packages/shell/src/offres.ts';
import { migrerPlan, planTier } from '../../src/plans.ts';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
let ok = 0;
const test = (nom, fn) => { try { fn(); ok += 1; console.log(`  ✓ ${nom}`); } catch (e) { console.error(`  ✗ ${nom}\n    ${e.message}`); process.exitCode = 1; } };

test('quatre offres exactement, dans l’ordre demandé', () => {
  assert.deepEqual(OFFRES.map((o) => o.id), ['libre', 'confort', 'soutien', 'options']);
});

test('un seul prix public : 15 € par an et par application, en centimes entiers', () => {
  assert.equal(PRIX_CONFORT_CENTIMES, 1500);
  assert.ok(Number.isInteger(PRIX_CONFORT_CENTIMES));
  const montants = OFFRES.map((o) => `${o.prix} ${o.inclus.join(' ')}`).join(' ').match(/\d+(?:[.,]\d+)?\s?€/g) ?? [];
  for (const m of montants) assert.ok(['15 €', '10 €', '5 €'].includes(m.replace(/\s/g, ' ')), `montant inattendu : ${m}`);
});

test('options à la carte : structure prête, aucune option active, jamais de prix sans option active', () => {
  assert.equal(OPTIONS_A_LA_CARTE.length, 0);
  const essai = [{ id: 'x', appKey: 'a', titre: 'T', resume: 'R', prixCentimes: 500, actif: true }, { id: 'y', appKey: 'a', titre: 'T', resume: 'R', actif: false }];
  assert.deepEqual(optionsActives(essai).map((o) => o.id), ['x']);
  assert.equal(optionsActives(essai, 'autre').length, 0);
});

test('licences : associations, collectivités, professionnels, sur devis (aucun montant)', () => {
  assert.deepEqual(LICENCES.map((l) => l.id), ['association', 'collectivite', 'professionnel']);
  for (const l of LICENCES) { assert.doesNotMatch(l.resume, /€/); assert.match(lienDevis(l.id), /^mailto:contact@alphabette\.fr\?subject=/); }
});

test('engagements : pas de publicité, pas de renouvellement automatique, pas de fausse urgence', () => {
  const t = ENGAGEMENTS.join(' ');
  assert.match(t, /publicité/); assert.match(t, /renouvellement automatique/); assert.match(t, /compte à rebours/);
});

test('l’offre libre et le soutien sont gratuits / volontaires et ne promettent aucun déblocage payant', () => {
  assert.equal(OFFRES[0].prix, 'Gratuit');
  assert.match(OFFRES[2].limites.join(' '), /ne débloque aucune application/);
});

test('état de l’accès : rien à payer pendant le lancement, Pass actif, inscrit', () => {
  const t0 = Date.parse('2026-11-29T12:00:00Z');
  assert.match(etatAcces({ maintenant: t0 }).titre, /gratuit jusqu’au 7 mai 2027/);
  assert.match(etatAcces({ membre: 'Léa', maintenant: t0 }).titre, /Léa/);
  assert.match(etatAcces({ passFin: t0 + 86400000, maintenant: t0 }).detail, /aucun prélèvement/);
  assert.equal(etatAcces({ maintenant: Date.parse('2027-06-01T00:00:00Z') }).rienAPayer, true);
});

test('anciens profils : migrerPlan ne conserve aucun ancien identifiant et n’accorde rien d’inconnu', () => {
  assert.equal(migrerPlan('app'), 'app');
  assert.equal(migrerPlan('single_app'), 'app');
  assert.equal(migrerPlan('ecosystem'), 'ecosystem');
  assert.equal(migrerPlan('n’importe quoi'), 'trial_7d');
  assert.equal(migrerPlan(undefined), 'trial_7d');
  assert.equal(planTier(migrerPlan('pro_b2b')), 'pro');
});

test('aucune trace de l’ancien système de formules groupées dans le code ni les pages publiques', () => {
  const EXCLUS = /^(node_modules|dist|dist-static|\.git|vitrine|tests|bun\.lock|public\/orbit|public\/apps)(\/|$)/;
  const fautifs = [];
  const parcourir = (dir = '') => {
    for (const n of readdirSync(path.join(racine, dir))) {
      const rel = dir ? `${dir}/${n}` : n;
      if (EXCLUS.test(rel)) continue;
      const st = statSync(path.join(racine, rel));
      if (st.isDirectory()) parcourir(rel);
      else if (/\.(php|ts|tsx|js|mjs|html|json|css)$/.test(n) && st.size < 3_000_000 && !/^scripts\/audit-lot5\.mjs$/.test(rel)) {
        if (/bouquet|pass_ecosysteme|offre['"]?\s*[:=]=*\s*['"]ecosysteme/i.test(lire(rel))) fautifs.push(rel);
      }
    }
  };
  parcourir();
  assert.deepEqual(fautifs, []);
});

test('page des offres : « Continuer gratuitement » présent, aucune case pré-cochée, aucun compte à rebours', () => {
  const src = lire('packages/shell/src/panels.tsx');
  assert.match(src, /Continuer gratuitement/);
  assert.doesNotMatch(src, /defaultChecked|checked=\{true\}|setInterval\(|countdown|dernières? places? restantes? (?:aujourd|ce)/i);
});

test('panneau Pass : un seul circuit de paiement (paiement.php), jamais de lien Stripe ouvert en direct', () => {
  const src = lire('packages/shell/src/panels.tsx');
  assert.doesNotMatch(src, /ouvrir\(\s*config\.paymentLinks/, 'le panneau ne doit plus ouvrir config.paymentLinks');
  assert.match(src, /https:\/\/alphabette\.eu\/api\/paiement\.php/);
  assert.match(src, /\?etat`/);
  assert.match(src, /ouvert\?\.pass_app/);
  assert.match(src, /ouvrir\(lienAchatPass\(/);
  // Le Pass d'une autre application ne doit pas faire croire que celle-ci est payée.
  assert.match(src, /p\.app === appKey/);
});

test('page /pass/ : l’appli passée dans ?app= est présélectionnée, seulement si le Pass la couvre', () => {
  const src = lire('labo/pages/pass.html');
  assert.match(src, /URLSearchParams\(location\.search\)\.get\('app'\)/);
  assert.match(src, /hasOwnProperty\.call\(e\.applis_pass, appDemandee\)/);
});

test('page « la barre expliquée » : plus de Pass Écosystème, d’abonnement unique ni d’essai 7 jours', () => {
  const src = lire('public/la-barre-explication.html');
  assert.doesNotMatch(src, /Pass Écosystème|Un seul abonnement pour toutes|Essai gratuit : 7 jours|Essai 7 jours actif|trialDays/);
  assert.match(src, /15 € \/ an par application/);
});

test('doc des paiements : autant d’adresses à coller que de liens dans data/paiements.json', () => {
  const liens = Object.keys(JSON.parse(lire('data/paiements.json')).liens);
  assert.match(lire('docs/labo/PAIEMENTS.md'), new RegExp(`Coller les ${liens.length} adresses`));
});

/* ── Pass partagé entre alphabette.fr et alphabette.eu : simulation de la passerelle /sso/ ── */
import vm from 'node:vm';

const b64 = (o) => Buffer.from(JSON.stringify(o), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deb64 = (s) => JSON.parse(Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
const FUTUR = Date.now() + 300 * 864e5;

/** Exécute la passerelle avec un faux navigateur ; `reponse` = ce que renvoie paiement.php?verifier. */
async function passerelle({ depot, reponse, passDejaLa = null }) {
  const html = lire('public/sso/index.html');
  const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const stock = new Map(passDejaLa ? [['alphabette_pass', JSON.stringify(passDejaLa)]] : []);
  const cookies = [];
  const appels = [];
  let destination = null;
  const ctx = {
    location: {
      search: `?r=${encodeURIComponent('https://alphabette.eu/merci/?session_id=cs_1')}&n=${'ab'.repeat(12)}`,
      hash: depot ? `#ab_pass=${b64(depot)}` : '',
      replace: (u) => { destination = u; },
    },
    document: { get cookie() { return ''; }, set cookie(v) { cookies.push(v); } },
    localStorage: { getItem: (k) => stock.get(k) ?? null, setItem: (k, v) => stock.set(k, v) },
    fetch: async (url, opt) => { appels.push({ url, corps: JSON.parse(opt.body) }); return { ok: true, json: async () => reponse }; },
    URL, URLSearchParams, AbortController, setTimeout, clearTimeout, JSON, Date, Math, Number, String, Promise,
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'), atob: (s) => Buffer.from(s, 'base64').toString('binary'), escape, unescape, encodeURIComponent, decodeURIComponent,
  };
  vm.runInNewContext(code, ctx);
  for (let i = 0; i < 20 && !destination; i++) await new Promise((r) => setTimeout(r, 5));
  return { stock, cookies, appels, destination };
}
const testAsync = async (nom, fn) => { try { await fn(); ok += 1; console.log(`  ✓ ${nom}`); } catch (e) { console.error(`  ✗ ${nom}\n    ${e.message}`); process.exitCode = 1; } };

await testAsync('Pass activé sur .eu : vérifié par paiement.php puis rangé sur .fr (copie + cookie de domaine), et renvoyé', async () => {
  const pass = { jeton: 'eyJ2IjoxfQ.c2lnbmF0dXJl', offre: 'app', app: 'iadebat', app_nom: 'IA Débat', debut: Date.now(), fin: FUTUR };
  const r = await passerelle({ depot: pass, reponse: { valide: true, offre: 'app', app: 'iadebat', fin: FUTUR } });
  assert.equal(r.appels.length, 1);
  assert.equal(r.appels[0].url, 'https://alphabette.eu/api/paiement.php');
  assert.deepEqual(r.appels[0].corps, { action: 'verifier', jeton: pass.jeton });
  assert.equal(JSON.parse(r.stock.get('alphabette_pass')).app, 'iadebat');
  assert.match(r.cookies[0], /^ab_pass=.*; SameSite=Lax; Secure; Domain=\.alphabette\.fr$/);
  assert.ok(r.destination.startsWith('https://alphabette.eu/merci/?session_id=cs_1#ab_sso=none&ab_n='));
  assert.equal(deb64(new URLSearchParams(r.destination.split('#')[1]).get('ab_pass')).jeton, pass.jeton);
});

await testAsync('faux jeton : rien n’est rangé sur .fr, mais la page revient bien', async () => {
  const r = await passerelle({ depot: { jeton: 'faux.jeton', fin: FUTUR }, reponse: { valide: false } });
  assert.equal(r.stock.get('alphabette_pass'), undefined);
  assert.equal(r.cookies.length, 0);
  assert.ok(r.destination && !/ab_pass=/.test(r.destination));
});

await testAsync('Pass Découverte (48 h, lié à l’appareil) : jamais recopié sur l’autre site', async () => {
  const r = await passerelle({ depot: { jeton: 'a.b', fin: FUTUR }, reponse: { valide: true, offre: 'decouverte', app: null, fin: FUTUR } });
  assert.equal(r.stock.get('alphabette_pass'), undefined);
});

await testAsync('le Pass encore actif d’une autre appli n’est jamais écrasé', async () => {
  const deja = { jeton: 'x.y', offre: 'app', app: 'infos-perso', fin: FUTUR };
  const r = await passerelle({ depot: { jeton: 'a.b', fin: FUTUR }, reponse: { valide: true, offre: 'app', app: 'iadebat', fin: FUTUR }, passDejaLa: deja });
  assert.equal(JSON.parse(r.stock.get('alphabette_pass')).app, 'infos-perso');
});

test('pass.js envoie le Pass à .fr une seule fois, depuis .eu seulement ; sso.js le vérifie avant de le garder', () => {
  const pass = lire('labo/pages/pass.js');
  assert.match(pass, /alphabette_pass_partage/);
  assert.match(pass, /https:\/\/alphabette\.fr\/sso\/\?r=/);
  assert.match(pass, /#ab_pass='/);
  assert.match(pass, /alphabette\\\.eu\$\/i\.test\(location\.hostname\)/);
  const sso = lire('public/assets/alphabette-sso.js');
  assert.match(sso, /recevoirPass\(decoder\(f\.get\('ab_pass'\)\)\)/);
  assert.match(sso, /action: 'verifier'/);
  assert.match(sso, /d\.offre === 'decouverte'/);
  assert.match(lire('src/legal/contenu.tsx'), /ab_pass \(cookie/);
});

console.log(`${ok} vérifications passées`);
