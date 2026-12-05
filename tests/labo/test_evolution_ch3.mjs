// Chantier 3 : 3 scénarios (un par mode) + garde-fous du filtre contradictoire. Aucun navigateur, aucune IA : on teste
// les garde-fous déterministes qui encadrent les décisions de l'Arbitre (les agents eux-mêmes sont lancés par /filtre-evolution).
//   node tests/labo/test_evolution_ch3.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = mkdtempSync(path.join(os.tmpdir(), 'evo3-'));
const data = path.join(tmp, 'data'), sortie = path.join(tmp, 'sortie');
const env = { ...process.env, EVOLUTION_DONNEES: data, EVOLUTION_SORTIE: sortie, JURY_BLOCAGES: path.join(data, 'labo/premier-visiteur-blocages.json') };
process.env.EVOLUTION_DONNEES = data;
const E = await import('../../scripts/labo/evolution.mjs');
const J = await import('../../scripts/labo/premier-visiteur.mjs');
const w = (f, v) => { mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(v)); };
const r = (f) => JSON.parse(readFileSync(f, 'utf8'));
const evo = (...a) => { const x = spawnSync('node', ['scripts/labo/evolution.mjs', ...a], { encoding: 'utf8', env }); return { status: x.status, out: x.stdout, err: x.stderr, json: () => JSON.parse(x.stdout) }; };
let n = 0; const ok = (nom) => { n++; console.log('✔', nom); };

w(path.join(data, 'apps-communaute.json'), { apps: [
  { id: 'c-miroir', name: 'Miroir', createur: 'Ana', mode_evolution: 'intouchable' },
  { id: 'c-accord', name: 'Accord', createur: 'Bao', mode_evolution: 'avec_accord', limites_createur: 'Ne pas changer les règles du jeu.' },
  { id: 'c-capr', name: 'Caprice', createur: 'Cléo', mode_evolution: 'communautaire' },
  { id: 'c-maj', name: 'Majorité', createur: 'Dan', mode_evolution: 'communautaire', limites_createur: 'Garder les couleurs.' }] });
w(path.join(data, 'apps-registry.json'), { apps: [{ id: 'lidarsol', name: 'Lidarsol' }] });
const avis = (id, app, cat, texte, up = 0) => ({ id, app_id: app, category: cat, comment: texte, upvotes: up, status: 'pending' });
const feedbacks = { feedbacks: [
  avis('fb_m1', 'c-miroir', 'Idée', 'Je ne comprends pas à quoi ça sert'), avis('fb_m2', 'c-miroir', 'Design', 'Le titre est petit', 1),
  avis('fb_a1', 'c-accord', 'Design', 'Les boutons sont trop petits', 2), avis('fb_a2', 'c-accord', 'Idée', 'Agrandir les boutons svp', 1), avis('fb_a3', 'c-accord', 'Design', 'Boutons difficiles à toucher', 0),
  avis('fb_c1', 'c-capr', 'Idée', 'Je voudrais un fond rose fluo', 0),
  avis('fb_j1', 'c-maj', 'Idée', 'Ajouter un mode lecture plus grand', 2), avis('fb_j2', 'c-maj', 'Design', 'Le texte est trop petit pour moi', 1), avis('fb_j3', 'c-maj', 'Idée', 'Texte plus gros', 0),
  avis('fb_b1', 'c-maj', 'Bug', 'Le bouton ne répond pas', 4), avis('fb_s1', 'lidarsol', 'Idée', 'Changer toute la page', 9)] };
const fichierAvis = path.join(tmp, 'feedbacks.json'); w(fichierAvis, feedbacks); const avisAvant = readFileSync(fichierAvis, 'utf8');

// 0. Les demandes de fond sont instruites ; les bugs et les sanctuaires restent hors du filtre.
let x = evo('instruire', fichierAvis); assert.equal(x.status, 0, x.err);
const dossiers = r(path.join(sortie, 'dossiers.json')).dossiers;
assert.deepEqual(dossiers.map((d) => `${d.app_id}:${d.mode}`).sort(), ['c-accord:avec_accord', 'c-capr:communautaire', 'c-maj:communautaire', 'c-miroir:intouchable']);
assert.equal(r(path.join(sortie, 'dossiers.json')).dossiers.find((d) => d.app_id === 'c-maj').avis.some((a) => a.categorie === 'Bug'), false, 'les bugs suivent le relais rapide, pas le filtre');
assert.equal(r(path.join(sortie, 'dossiers.json')).dossiers.find((d) => d.app_id === 'c-maj').limites_createur, 'Garder les couleurs.');
ok('instruction : 4 dossiers (un par appli), bugs et sanctuaires (Lidarsol) exclus, limites du créateur transmises');

const decision = (app, over = {}) => ({ app_id: app, theme: 'Agrandir le texte', avis_ids: ['fb_j1', 'fb_j2', 'fb_j3'], verdict: 'ACCEPTER',
  criteres: { besoin_majoritaire: true, esprit_et_limites: true, poids_ecran: true, sans_fausse_donnee: true }, motif: 'Trois visiteurs demandent la même chose, sans alourdir l\'écran.', tours: 2,
  proposition: { titre: 'Texte plus grand par défaut', detail: 'Les visiteurs trouvent le texte trop petit.', correction: 'Passer le texte courant de 16 à 18 px sans changer la mise en page.' }, ...over });
const ecrireD = (nom, d) => { const f = path.join(tmp, `${nom}.json`); w(f, d); return f; };

// ───────── Scénario 1 : intouchable → Fiche Miroir, rien ne bouge
x = evo('decider', ecrireD('d-miroir', decision('c-miroir', { avis_ids: ['fb_m1', 'fb_m2'] })));
assert.equal(x.json().bilan[0].action, 'miroir');
assert.deepEqual(r(path.join(sortie, 'tickets.json')).apps, [], 'aucun ticket');
assert.ok(!existsSync(path.join(data, 'labo/brouillons.json')) || !r(path.join(data, 'labo/brouillons.json')).apps['c-miroir']);
assert.ok(J.appliquerVerdict({ app_id: 'c-miroir', verdict: 'TICKET', critere: 'but', tours: 1, preuve: 'ecran-1 : 0 bouton', motif: 'x', ticket: { titre: 'a', detail: 'b', correction: 'c' } }, { entrees: [] }, '2026-12-06', { mode: 'intouchable' }).raison === 'intouchable', 'le TICKET du Jury est techniquement bloqué');
const dossierJury = path.join(tmp, 'jury-c-miroir'); mkdirSync(dossierJury); writeFileSync(path.join(dossierJury, 'ecran-1-chargement.jpg'), 'jpg');
const trop = ecrireD('m-mauvaise', { app_id: 'c-miroir', lignes: ['a', 'b'] }); assert.equal(evo('miroir', trop).status, 1, 'au moins 3 lignes du bon modèle');
const miroir = ecrireD('m-ok', { app_id: 'c-miroir', dossier_jury: dossierJury, lignes: ['En 5 secondes : on comprend un jeu de quiz.', 'Ce qui peut faire hésiter : le bouton Jouer est discret.', 'Ce que disent les visiteurs : « je ne comprends pas à quoi ça sert » (1 avis).'] });
x = evo('miroir', miroir); assert.equal(x.status, 0, x.err);
const mi = r(path.join(data, 'labo/miroirs.json')).apps['c-miroir']; assert.equal(mi.lignes.length, 3); assert.ok(mi.lignes.length <= 5); assert.ok(existsSync(path.join(data, 'labo', mi.captures.ecran_1)));
assert.equal(evo('miroir', ecrireD('m-autre', { app_id: 'c-maj', lignes: miroir && r(miroir).lignes })).status, 1, 'pas de Fiche Miroir pour une appli qui n\'est pas intouchable');
ok('mode intouchable : Fiche Miroir (3 lignes + capture), aucun ticket ni brouillon, TICKET du Jury bloqué');

// ───────── Scénario 2 : avec_accord → un seul brouillon, jamais de v2
const dA = (over) => decision('c-accord', { avis_ids: ['fb_a1', 'fb_a2', 'fb_a3'], theme: 'Agrandir les boutons', resume_avis: ['3 visiteurs trouvent les boutons trop petits', 'Un visiteur demande plus de place pour le doigt'], ...over });
x = evo('decider', ecrireD('d-a1', dA())); assert.equal(x.json().bilan[0].action, 'brouillon_cree', x.out);
let b = r(path.join(data, 'labo/brouillons.json')); assert.equal(Object.keys(b.apps).length, 1); assert.equal(b.apps['c-accord'].statut, 'en_preparation');
assert.deepEqual(r(path.join(sortie, 'tickets.json')).apps, [], 'avec_accord : rien vers l\'Agent Correcteur');
const fiche = readFileSync(path.join(data, 'labo/brouillons/c-accord.md'), 'utf8');
assert.match(fiche, /Agrandir les boutons/); assert.match(fiche, /Ne pas changer les règles du jeu/); assert.match(fiche, /OUI.*NON/s); assert.doesNotMatch(fiche, /mot de passe :|token|secret/i);
x = evo('decider', ecrireD('d-a2', dA({ theme: 'Boutons plus larges', apercu_url: 'https://alphabette.eu/apps/accord/beta/' }))); // 2e passage
assert.equal(x.json().bilan[0].action, 'brouillon_mis_a_jour');
b = r(path.join(data, 'labo/brouillons.json')); assert.equal(Object.keys(b.apps).length, 1, 'jamais de v2 : toujours un seul brouillon'); assert.equal(b.apps['c-accord'].mises_a_jour, 1); assert.equal(b.apps['c-accord'].statut, 'en_attente');
assert.ok(!existsSync(path.join(data, 'labo/brouillons/c-accord-v2.md')));
assert.equal(evo('decider', ecrireD('d-a-url', dA({ apercu_url: 'http://exemple.com/x' }))).status, 1, 'aperçu : alphabette.eu en https seulement');
// Le Jury aussi : un TICKET sur une appli « avec accord » attend la réponse au lieu d'ouvrir un 2e brouillon.
const dj = J.DONNEES; assert.ok(dj);
const attente = (await import('../../scripts/labo/evolution.mjs')).brouillonDepuisJury('c-accord', { motif: 'm', ticket: { titre: 'Autre sujet', detail: 'd', correction: 'c' } }, b);
assert.equal(attente.raison, 'brouillon_deja_ouvert');
x = evo('brouillon-repondre', 'c-accord', 'refuser'); assert.equal(x.status, 0, x.err);
b = r(path.join(data, 'labo/brouillons.json')); assert.equal(b.apps['c-accord'].statut, 'refuse'); assert.equal(b.refus.length, 1);
// avis traités ne reviennent pas ; un sujet refusé n'est jamais reproposé.
w(fichierAvis, { feedbacks: [...feedbacks.feedbacks, avis('fb_a4', 'c-accord', 'Design', 'Les boutons, encore trop petits', 3)] });
x = evo('instruire', fichierAvis); assert.deepEqual(r(path.join(sortie, 'dossiers.json')).dossiers.find((d) => d.app_id === 'c-accord').avis.map((a) => a.id), ['fb_a4'], 'les avis déjà évalués ne sont pas réexaminés');
const dR = decision('c-accord', { avis_ids: ['fb_a4'], theme: 'Agrandir les boutons' });
x = evo('decider', ecrireD('d-a3', { ...dR, resume_avis: ['encore un avis'] })); assert.equal(x.json().bilan[0].raison, 'deja_refuse');
ok('mode avec_accord : brouillon unique mis à jour (jamais de v2), fiche lisible sans compte, refus mémorisé et jamais reproposé');

// ───────── Scénario 3 : communautaire → le filtre rejette le caprice, accepte le vrai besoin
x = evo('decider', ecrireD('d-capr', decision('c-capr', { theme: 'Fond rose fluo', avis_ids: ['fb_c1'], proposition: { titre: 'Fond rose fluo', detail: 'Un visiteur le veut.', correction: 'Mettre le fond en rose fluo.' } })));
let br = x.json().bilan[0]; assert.equal(br.action, 'rejet'); assert.equal(br.raison, 'caprice_isole'); assert.match(br.detail, /1 visiteur/);
assert.deepEqual(r(path.join(sortie, 'tickets.json')).apps, [], 'un caprice isolé ne produit aucun ticket, même si l\'Arbitre dit ACCEPTER');
x = evo('decider', ecrireD('d-maj', decision('c-maj'))); br = x.json().bilan[0]; assert.equal(br.action, 'ticket'); assert.equal(br.raison, 'accepte');
const t = r(path.join(sortie, 'tickets.json')); assert.equal(t.apps.length, 1); assert.equal(t.apps[0].app_id, 'c-maj'); assert.match(t.apps[0].anomalies[0].ticket, /^\[Évolution par les avis\]/);
const cand = JSON.parse(execFileSync('node', ['scripts/labo/correcteur.mjs', 'candidats', path.join(tmp, 'x.json'), path.join(tmp, 'x.json'), path.join(tmp, 'x.json'), path.join(sortie, 'tickets.json')], { encoding: 'utf8' }));
assert.ok(cand.bugs.some((b2) => b2.source === 'evolution_avis' && b2.app_id === 'c-maj'), 'l\'Agent Correcteur reçoit le ticket');
// Les 4 critères comptent, la régression du Jury aussi.
w(path.join(sortie, 'dossiers.json'), { dossiers: [...r(path.join(sortie, 'dossiers.json')).dossiers] });
const d4 = decision('c-maj', { avis_ids: ['fb_j1', 'fb_j2', 'fb_j3'], criteres: { besoin_majoritaire: true, esprit_et_limites: false, poids_ecran: true, sans_fausse_donnee: true } });
w(path.join(sortie, 'dossiers.json'), r(path.join(sortie, 'dossiers.json')));
assert.equal(E.appliquerDecision(d4, dossiers.find((d) => d.app_id === 'c-maj'), {}).raison, 'criteres_non_satisfaits');
assert.equal(E.appliquerDecision(decision('c-maj'), dossiers.find((d) => d.app_id === 'c-maj'), { blocages: { blocages: [{ app_id: 'c-maj', critere: 'but' }] } }).raison, 'regression_en_cours');
assert.equal(E.appliquerDecision(decision('c-maj', { proposition: { titre: 't', detail: 'd', correction: 'Afficher une modale de bienvenue au démarrage.' } }), dossiers.find((d) => d.app_id === 'c-maj'), {}).raison, 'format_invalide');
assert.equal(E.appliquerDecision(decision('c-maj', { avis_ids: ['fb_inventé'] }), dossiers.find((d) => d.app_id === 'c-maj'), {}).raison, 'avis_inconnus');
// Journal public « Historique des améliorations » : rattaché à de vrais avis, jamais inventé.
const jr = { app_id: 'c-maj', origine: 'avis', avis_ids: ['fb_j1', 'fb_j2', 'fb_j3'], constat: 'Trois visiteurs trouvaient le texte trop petit', changement: 'Texte courant passé de 16 à 18 px' };
assert.equal(evo('journal-ajouter', ecrireD('j-ok', jr)).status, 0);
assert.equal(evo('journal-ajouter', ecrireD('j-sans-avis', { ...jr, avis_ids: [] })).status, 1, 'pas d\'amélioration inventée');
assert.equal(evo('journal-ajouter', ecrireD('j-miroir', { ...jr, app_id: 'c-miroir' })).status, 1, 'pas de journal pour une appli intouchable');
const hist = r(path.join(data, 'labo/historique-ameliorations.json')).entrees; assert.equal(hist.length, 1); assert.equal(hist[0].app_id, 'c-maj');
ok('mode communautaire : caprice isolé rejeté, vrai besoin majoritaire accepté → ticket pour l\'Agent Correcteur ; critères, régression, avis inconnus et journal public vérifiés');

// Un avis n'est jamais supprimé ni modifié par l'Atelier d'évolution.
assert.equal(readFileSync(fichierAvis, 'utf8').includes('fb_c1'), true);
w(fichierAvis, feedbacks); assert.equal(readFileSync(fichierAvis, 'utf8'), avisAvant);
const traites = r(path.join(data, 'labo/evolution-traites.json')); assert.ok(traites.fb_c1 && traites.fb_c1.raison === 'caprice_isole', 'l\'avis est marqué « évalué », pas supprimé');
ok('aucun avis visiteur supprimé ni masqué (seulement marqué « évalué »)');
console.log(`\n${n} vérifications réussies (chantier 3)`);
