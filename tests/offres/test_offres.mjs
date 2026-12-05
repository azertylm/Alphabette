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

console.log(`${ok} vérifications passées`);
