// Test du Jury Premier Visiteur : rotation, captures 320x568, mesures, format strict, période de calme de 7 jours.
//   CHROME_PATH=/usr/bin/google-chrome node tests/labo/test_premier_visiteur.mjs
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { demarrer } from './serveur-test-premier-visiteur.mjs';

const tmp = mkdtempSync(path.join(os.tmpdir(), 'jury-'));
process.env.JURY_SORTIE = path.join(tmp, 'sortie');
process.env.JURY_DONNEES = path.join(tmp, 'donnees');
const M = await import('../../scripts/labo/premier-visiteur.mjs');
let n = 0; const ok = (nom, f) => { f(); n++; console.log('✔', nom); };

ok('rotation : les jamais vues d\'abord, puis les plus anciennes', () => {
  const apps = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }));
  assert.deepEqual(M.choisirApps(apps, { passages: { a: '2026-12-01', b: '2026-12-03' } }).map((x) => x.id), ['c', 'd', 'e']);
  assert.deepEqual(M.choisirApps(apps, { passages: { c: '2026-12-04', d: '2026-12-04', e: '2026-12-04', a: '2026-12-01', b: '2026-12-03' } }).map((x) => x.id), ['a', 'b', 'c']);
});
const bon = { app_id: 't-info', verdict: 'TICKET', critere: 'contenu', tours: 2, preuve: 'ecran-1 : 335 caractères mais 0 bouton visible', motif: 'Rien à faire dès le premier écran', ticket: { titre: 'Aucun geste proposé', detail: 'Le premier écran ne propose aucune action.', correction: 'Ajouter un lien « Lire » sur le premier article.' } };
ok('format strict : verdict valide accepté, intrus refusés', () => {
  assert.deepEqual(M.validerVerdict(bon), []);
  assert.ok(M.validerVerdict({ ...bon, verdict: 'PEUT_ETRE' }).length);
  assert.ok(M.validerVerdict({ ...bon, tours: 3 }).length);
  assert.ok(M.validerVerdict({ ...bon, extra: 1 }).length);
  assert.ok(M.validerVerdict({ ...bon, ticket: undefined }).length);
  assert.ok(M.validerVerdict({ ...bon, preuve: 'ça fait vide' }).length);
  assert.ok(M.validerVerdict({ ...bon, ticket: { ...bon.ticket, correction: 'Afficher une visite guidée au démarrage.' } }).length);
  assert.ok(M.validerVerdict({ ...bon, verdict: 'RIEN_A_FAIRE' }).length, 'ticket interdit hors TICKET');
});
ok('calme 7 jours, 1 ticket par appli et par nuit', () => {
  const h = { entrees: [] };
  assert.equal(M.appliquerVerdict(bon, h, '2026-12-05').enregistre, true);
  assert.equal(M.appliquerVerdict(bon, h, '2026-12-05').raison, 'au_calme');
  assert.equal(M.appliquerVerdict(bon, h, '2026-12-11').raison, 'au_calme');
  const autre = { ...bon, critere: 'impasse' };
  assert.equal(M.appliquerVerdict(autre, h, '2026-12-05').raison, 'un_ticket_par_nuit');
  assert.equal(M.appliquerVerdict(bon, h, '2026-12-12').enregistre, true);
  const rien = { app_id: 'x', verdict: 'RIEN_A_FAIRE', critere: 'but', tours: 1, preuve: '4 éléments visibles', motif: 'Normal pour un outil' };
  assert.equal(M.appliquerVerdict(rien, h, '2026-12-05').enregistre, true);
  assert.equal(M.appliquerVerdict(rien, h, '2026-12-08').raison, 'au_calme');
  assert.deepEqual(M.sujetsAuCalme(h, 'x', '2026-12-08'), ['but']);
  assert.deepEqual(M.sujetsAuCalme(h, 'x', '2026-12-12'), []);
});

// Bout en bout, en vrai navigateur, sur 4 pages locales (info, outil, jeu, page vide).
import { mkdirSync } from 'node:fs';
mkdirSync(process.env.JURY_DONNEES, { recursive: true });
// Le Jury est ici en mode actif (le mode observation est testé dans test_jury_chantier1.mjs).
writeFileSync(path.join(process.env.JURY_DONNEES, 'jury-config.json'), JSON.stringify({ mode: 'actif', nuits_observation: 3, nuits_observees: 3 }));
const serveur = await demarrer();
const base = `http://127.0.0.1:${serveur.address().port}`;
// Asynchrone : le serveur de test vit dans ce processus, un spawnSync le bloquerait.
const cli = (...a) => new Promise((ok) => execFile('node', ['scripts/labo/premier-visiteur.mjs', ...a], { encoding: 'utf8', env: process.env }, (e, stdout, stderr) => ok({ status: e ? e.code : 0, stdout, stderr })));
const lot = () => JSON.parse(readFileSync(path.join(process.env.JURY_SORTIE, 'lot.json'), 'utf8'));
const r1 = await cli('preparer', base, '--max', '3');
assert.equal(r1.status, 0, r1.stderr);
ok('1re nuit : 3 applis, 2 captures et des mesures chacune', () => {
  assert.deepEqual(lot().apps.map((a) => a.app_id), ['t-info', 't-outil', 't-jeu']);
  for (const a of lot().apps) {
    for (const c of a.captures) assert.ok(existsSync(path.join(a.dossier, c)), c);
    const m = JSON.parse(readFileSync(path.join(a.dossier, 'mesures.json'), 'utf8'));
    assert.equal(m.ecran, '320x568');
    assert.deepEqual(m.premier_ecran.stockage_au_depart, { localStorage: 0, sessionStorage: 0, cookies: 0 });
    assert.ok(a.fiche.lignes.length >= 2 && a.fiche.lignes.length <= 3);
    const jpg = readFileSync(path.join(a.dossier, a.captures[0]));
    let i = 2; while (jpg[i + 1] !== 0xc0 && jpg[i + 1] !== 0xc2) i += 2 + jpg.readUInt16BE(i + 2);
    assert.deepEqual([jpg.readUInt16BE(i + 7), jpg.readUInt16BE(i + 5)], [320, 568]);
  }
  assert.equal(lot().apps.find((a) => a.app_id === 't-jeu').fiche.nature, 'jeu');
  assert.equal(lot().apps.find((a) => a.app_id === 't-info').fiche.nature, 'info');
  assert.equal(lot().apps.find((a) => a.app_id === 't-outil').fiche.nature, 'outil');
});
const r2 = await cli('preparer', base, '--max', '3');
assert.equal(r2.status, 0, r2.stderr);
ok('2e passage : la rotation avance (la page jamais vue passe en premier)', () => assert.equal(lot().apps[0].app_id, 't-vide'));
await (async () => {
  const f = path.join(tmp, 'v.json'); writeFileSync(f, JSON.stringify({ ...bon, app_id: 't-vide' }));
  const v1 = await cli('verdict', f); assert.equal(v1.status, 0, v1.stdout + v1.stderr);
  const t = JSON.parse(readFileSync(path.join(process.env.JURY_SORTIE, 'tickets.json'), 'utf8'));
  assert.match(t.apps[0].anomalies[0].ticket, /^\[Jury Premier Visiteur\] Test Vide — contenu/);
  const v2 = await cli('verdict', f); assert.match(v2.stdout, /au_calme/);
  const t2 = JSON.parse(readFileSync(path.join(process.env.JURY_SORTIE, 'tickets.json'), 'utf8'));
  assert.equal(t2.apps[0].anomalies.length, 1);
  const mauvais = path.join(tmp, 'm.json'); writeFileSync(mauvais, JSON.stringify({ ...bon, app_id: 't-vide', verdict: 'JE_SAIS_PAS' }));
  assert.equal((await cli('verdict', mauvais)).status, 1);
  const cand = JSON.parse(execFileSync('node', ['scripts/labo/correcteur.mjs', 'candidats', path.join(tmp, 'rien.json'), path.join(tmp, 'rien.json'), path.join(process.env.JURY_SORTIE, 'tickets.json')], { encoding: 'utf8' }));
  assert.ok(cand.bugs.some((b) => b.source === 'premier_visiteur' && /Jury Premier Visiteur/.test(b.description)), 'le Correcteur lit le ticket');
  n++; console.log('✔ le verdict TICKET produit un ticket au format Chaos, le 2e passage est bloqué');
})();
serveur.close();
console.log(`\n${n} vérifications réussies`);
process.exit(0);
