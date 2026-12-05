// Chantier 1 : mode observation, attente de chargement réel, capture BIG, Avant/Après, bilan mensuel.
//   CHROME_PATH=/usr/bin/google-chrome node tests/labo/test_jury_chantier1.mjs
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { demarrer } from './serveur-test-premier-visiteur.mjs';

const tmp = mkdtempSync(path.join(os.tmpdir(), 'jury1-'));
process.env.JURY_SORTIE = path.join(tmp, 'sortie');
process.env.JURY_DONNEES = path.join(tmp, 'donnees');
const M = await import('../../scripts/labo/premier-visiteur.mjs');
let n = 0; const ok = (nom) => { n++; console.log('✔', nom); };
const lire = (f) => JSON.parse(readFileSync(f, 'utf8'));
const serveur = await demarrer();
const base = `http://127.0.0.1:${serveur.address().port}`;
const cli = (env, ...a) => new Promise((r) => execFile('node', ['scripts/labo/premier-visiteur.mjs', ...a], { encoding: 'utf8', env: { ...process.env, ...env } }, (e, stdout, stderr) => r({ status: e ? e.code : 0, stdout, stderr })));
const lot = () => lire(path.join(process.env.JURY_SORTIE, 'lot.json'));
const ecrire = (f, v) => writeFileSync(f, JSON.stringify(v));
const verdictTicket = (app, critere = 'but') => ({ app_id: app, verdict: 'TICKET', critere, tours: 2, preuve: 'ecran-1 : 21 car. utiles, 0 bouton', motif: 'Le but reste flou', ticket: { titre: 'Dire à quoi sert l\'appli', detail: 'Rien ne dit le but.', correction: 'Ajouter une ligne de présentation sous le titre.' } });

// 1. Configuration par défaut : observation, 0/3 nuit.
assert.equal(M.lireConfig().mode, 'observation'); assert.equal(M.lireConfig().nuits_observees, 0);
ok('mode par défaut : observation (0 nuit sur 3)');

// 2. Attente de chargement réel : la page « lente » n'est jamais photographiée avec son spinner.
let r = await cli({}, 'preparer', base, '--apps', 't-lent,t-big,t-jeu');
assert.equal(r.status, 0, r.stderr);
const mes = (id) => lire(path.join(process.env.JURY_SORTIE, M.aujourdhui(), id, 'mesures.json'));
assert.equal(mes('t-lent').chargement.stable, true);
assert.ok(mes('t-lent').chargement.duree_ms >= 1500, 'a vraiment attendu le contenu');
assert.ok(mes('t-lent').premier_ecran.texte_utile_car > 80, 'texte réel présent, pas le spinner');
assert.equal(mes('t-lent').statut, 'ok');
ok('attente fiable : le contenu arrivé après 1,8 s est bien mesuré (pas de capture du spinner)');

// 3. Capture BIG : seulement si l'appli a son bouton BIG ; rien n'est forcé.
assert.equal(mes('t-big').big.supporte, true); assert.equal(mes('t-big').big.active, true);
assert.ok(existsSync(path.join(lot().apps.find((a) => a.app_id === 't-big').dossier, 'ecran-3-big.jpg')));
assert.ok(lot().apps.find((a) => a.app_id === 't-big').captures.includes('ecran-3-big.jpg'));
assert.ok(mes('t-big').big.mesures.boutons_action >= 1 && mes('t-big').big.debordement_px === 0);
assert.equal(mes('t-jeu').big.supporte, false);
assert.ok(!existsSync(path.join(lot().apps.find((a) => a.app_id === 't-jeu').dossier, 'ecran-3-big.jpg')));
ok('capture BIG : faite avec le vrai bouton (t-big), absente quand l\'appli ne le supporte pas (t-jeu), 320 px sans débordement');

// 4. Mode observation : aucun ticket vers l'Agent Correcteur, tout consigné.
ecrire(path.join(tmp, 'v1.json'), verdictTicket('t-big'));
r = await cli({}, 'verdict', path.join(tmp, 'v1.json')); assert.equal(r.status, 0, r.stdout + r.stderr);
assert.equal(JSON.parse(r.stdout).mode, 'observation');
assert.deepEqual(lire(path.join(process.env.JURY_SORTIE, 'tickets.json')).apps, []);
assert.equal(lire(path.join(process.env.JURY_SORTIE, 'observations.json')).verdicts[0].verdict, 'TICKET');
assert.equal(lire(M.F_HISTORIQUE).entrees[0].observation, true);
assert.equal(M.sujetsAuCalme(lire(M.F_HISTORIQUE), 't-big').length, 0, "l'observation ne met rien « au calme »");
const cand = JSON.parse(execFileSync('node', ['scripts/labo/correcteur.mjs', 'candidats', path.join(tmp, 'x.json'), path.join(tmp, 'x.json'), path.join(process.env.JURY_SORTIE, 'tickets.json')], { encoding: 'utf8' }));
assert.equal(cand.bugs.filter((b) => b.source === 'premier_visiteur').length, 0);
ok('observation : verdict consigné pour le rapport du matin, 0 ticket pour l\'Agent Correcteur, rien en « calme »');

// 5. Compteur de nuits : seulement les vraies nuits sur alphabette.eu.
const c = { mode: 'observation', nuits_observation: 3, nuits_observees: 0, derniere_nuit_observee: null };
const bons = [{ statut: 'ok' }];
assert.equal(M.compterNuit(c, { base: 'http://127.0.0.1:1', essai: false, apps: bons, date: '2026-12-06' }), false);
assert.equal(M.compterNuit(c, { base: 'https://alphabette.eu', essai: true, apps: bons, date: '2026-12-06' }), false);
assert.equal(M.compterNuit(c, { base: 'https://alphabette.eu', essai: false, apps: [{ statut: 'chargement_en_echec' }], date: '2026-12-06' }), false);
assert.equal(M.compterNuit(c, { base: 'https://alphabette.eu', essai: false, apps: bons, date: '2026-12-06' }), true);
assert.equal(M.compterNuit(c, { base: 'https://alphabette.eu', essai: false, apps: bons, date: '2026-12-06' }), false, 'une seule fois par nuit');
M.compterNuit(c, { base: 'https://alphabette.eu', essai: false, apps: bons, date: '2026-12-07' }); M.compterNuit(c, { base: 'https://alphabette.eu', essai: false, apps: bons, date: '2026-12-08' });
assert.equal(M.observationTerminee(c), true);
ok('compteur : 3 vraies nuits sur alphabette.eu, une par date, ni essai ni page locale');

// 6. Délai de sécurité : une page qui ne finit jamais de charger ne produit aucun ticket.
r = await cli({ JURY_DELAI_CHARGEMENT_MS: '3000' }, 'preparer', base, '--apps', 't-infini'); assert.equal(r.status, 0, r.stderr);
assert.equal(lot().apps[0].statut, 'chargement_incomplet');
ecrire(path.join(process.env.JURY_DONNEES, 'jury-config.json'), { mode: 'actif', nuits_observation: 3, nuits_observees: 3 });
ecrire(path.join(tmp, 'v2.json'), verdictTicket('t-infini'));
r = await cli({}, 'verdict', path.join(tmp, 'v2.json'));
assert.equal(JSON.parse(r.stdout).bilan[0].raison, 'chargement_incomplet');
ok('chargement jamais fini (délai de sécurité) : statut chargement_incomplet, ticket refusé');

// 7. Mode actif : ticket + captures « Avant », puis contrôle « Avant / Après ».
r = await cli({}, 'preparer', base, '--apps', 't-big,t-outil'); assert.equal(r.status, 0, r.stderr);
ecrire(path.join(tmp, 'v3.json'), verdictTicket('t-big', 'but'));
r = await cli({}, 'verdict', path.join(tmp, 'v3.json')); assert.equal(r.status, 0, r.stdout + r.stderr);
const sid = `pv_t-big_but_${M.aujourdhui()}`;
const suivi = lire(M.F_SUIVI).entrees.find((e) => e.id === sid);
assert.ok(suivi && suivi.statut === 'ouvert');
assert.ok(existsSync(path.join(process.env.JURY_DONNEES, suivi.avant.ecran_1)) && existsSync(path.join(process.env.JURY_DONNEES, suivi.avant.big)));
assert.equal(lire(path.join(process.env.JURY_SORTIE, 'tickets.json')).apps[0].anomalies[0].suivi_id, sid);
ok('mode actif : ticket envoyé, captures « Avant » (écran 1 + BIG) conservées');
assert.equal(M.apresATraiter(lire(M.F_SUIVI), { apps: {} }, '2026-12-20').length, 0, "pas de contrôle tant que l'appli n'a pas changé en ligne");
assert.equal(M.apresATraiter(lire(M.F_SUIVI), { apps: { 't-big': { passage: '2026-12-19T00:00:00Z' } } }, '2026-12-20').length, 1);
assert.equal(M.apresATraiter(lire(M.F_SUIVI), { apps: {} }, M.aujourdhui(), true).length, 0, 'jamais le jour même');
ok('Avant/Après déclenché seulement quand l\'appli a vraiment changé en ligne (changelog), jamais le jour même');
r = await cli({}, 'apres-preparer', sid, base); assert.equal(r.status, 0, r.stderr);
const d = lire(path.join(process.env.JURY_SORTIE, 'apres', sid, 'dossier.json'));
assert.ok(existsSync(path.join(d.apres.dossier, 'ecran-1-chargement.jpg')) && existsSync(d.avant.ecran_1));
assert.equal(lire(path.join(d.apres.dossier, 'mesures.json')).ecran, '320x568');
// Verdict de l'Arbitre seul : format strict.
ecrire(path.join(tmp, 'a-mauvais.json'), { suivi_id: sid, resultat: 'PEUT_ETRE', motif: 'x', preuve: 'y' });
assert.equal((await cli({}, 'apres-verdict', path.join(tmp, 'a-mauvais.json'))).status, 1);
ecrire(path.join(tmp, 'a-pire.json'), { suivi_id: sid, resultat: 'PIRE_QU_AVANT', motif: 'Le bouton principal sort de l\'écran en BIG', preuve: 'ecran-3-big : 0 bouton visible contre 1 avant' });
r = await cli({}, 'apres-verdict', path.join(tmp, 'a-pire.json')); assert.equal(r.status, 0, r.stderr + r.stdout);
assert.equal(lire(M.F_SUIVI).entrees.find((e) => e.id === sid).resultat, 'PIRE_QU_AVANT');
const al = lire(path.join(process.env.JURY_SORTIE, 'alertes.json')).alertes[0];
assert.ok(al.niveau === 'immediate' && al.app_id === 't-big');
assert.equal(M.estBloque(lire(M.F_BLOCAGES), 't-big', 'but'), true);
ok('Avant/Après : format strict ; PIRE_QU_AVANT → alerte immédiate + blocage du sujet');
// Le sujet bloqué refuse tout nouveau ticket, même après la période de calme.
ecrire(path.join(tmp, 'v4.json'), verdictTicket('t-big', 'but'));
assert.equal(JSON.parse((await cli({}, 'verdict', path.join(tmp, 'v4.json'))).stdout).bilan[0].raison, 'bloque_regression');
assert.equal(M.appliquerVerdict(verdictTicket('t-big', 'impasse'), { entrees: [] }, '2027-01-30', { bloques: lire(M.F_BLOCAGES) }).enregistre, true, 'les autres sujets de la même appli restent libres');
await cli({}, 'debloquer', 't-big', 'but');
assert.equal(M.estBloque(lire(M.F_BLOCAGES), 't-big', 'but'), false);
ok('sujet bloqué : tout nouveau ticket refusé tant que Valentin n\'a pas débloqué');
// REGLE et TOUJOURS_LA.
const suivi2 = lire(M.F_SUIVI); suivi2.entrees.push({ id: 'pv_t-outil_but_2026-12-01', app_id: 't-outil', nom: 'Test Outil', critere: 'but', date: '2026-12-01', titre: 'x', statut: 'ouvert', avant: {} }, { id: 'pv_t-jeu_impasse_2026-12-01', app_id: 't-jeu', nom: 'Test Jeu', critere: 'impasse', date: '2026-12-01', titre: 'y', statut: 'ouvert', avant: {} });
ecrire(M.F_SUIVI, suivi2);
ecrire(path.join(tmp, 'a1.json'), { suivi_id: 'pv_t-outil_but_2026-12-01', resultat: 'REGLE', motif: 'La ligne de présentation est visible', preuve: 'ecran-1 : 96 car. utiles contre 21' });
ecrire(path.join(tmp, 'a2.json'), { suivi_id: 'pv_t-jeu_impasse_2026-12-01', resultat: 'TOUJOURS_LA', motif: 'Rien n\'a changé', preuve: 'ecran-1 : identique' });
r = await cli({}, 'apres-verdict', path.join(tmp, 'a1.json'), path.join(tmp, 'a2.json')); assert.equal(r.status, 0, r.stderr);
assert.equal(M.estBloque(lire(M.F_BLOCAGES), 't-outil', 'but'), false);
ok('REGLE et TOUJOURS_LA enregistrés sans blocage');

// 8. Bilan mensuel de 5 à 8 lignes.
const mois = M.aujourdhui().slice(0, 7);
const h = lire(M.F_HISTORIQUE); h.entrees.push(...Array.from({ length: 9 }, (_, i) => ({ date: M.aujourdhui(), app_id: `z${i}`, critere: 'but', sujet: 's', verdict: 'RIEN_A_FAIRE' }))); ecrire(M.F_HISTORIQUE, h);
r = await cli({}, 'bilan', mois, '--ecrire');
const lignes = r.stdout.trim().split('\n');
assert.ok(lignes.length >= 5 && lignes.length <= 8, `${lignes.length} lignes`);
assert.match(r.stdout, /REGLE \d+ %/); assert.match(r.stdout, /PIRE_QU_AVANT/); assert.match(r.stdout, /À voir par Valentin/);
assert.match(r.stdout, /trop dur|trop mou|correct/);
assert.ok(existsSync(path.join(process.env.JURY_DONNEES, 'premier-visiteur-bilans', `${mois}.md`)));
ok('bilan mensuel : 6 lignes, taux REGLE / TOUJOURS_LA / PIRE_QU_AVANT, À voir, indice sur l\'Avocat');

serveur.close();
console.log(`\n${n} vérifications réussies (chantier 1)`);
process.exit(0);
