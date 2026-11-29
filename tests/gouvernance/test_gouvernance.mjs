// Tests de la gouvernance .eu / .fr : statuts, critères, règle « tiers = .eu seulement », verrou de transfert.
//   node tests/gouvernance/test_gouvernance.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
process.chdir(racine);
const G = await import(pathToFileURL(path.join(racine, 'scripts/labo/gouvernance.mjs')).href);
const cfg = G.chargerConfig();
let ok = 0;
const test = async (nom, fn) => { try { await fn(); ok += 1; console.log(`  ✓ ${nom}`); } catch (e) { console.error(`  ✗ ${nom}\n    ${e.stack?.split('\n').slice(0, 3).join('\n    ') ?? e.message}`); process.exitCode = 1; } };

const maintenant = Date.now();
const jours = (n) => new Date(maintenant - n * 86400e3).toISOString();
const avis = (app, note, extra = {}) => ({ id: `fb_${Math.random().toString(36).slice(2)}`, app_id: app, rating: note, category: 'Autre', status: 'implemented', timestamp: jours(2), ...extra });
const bons = (app, n, note = 5) => Array.from({ length: n }, () => avis(app, note));
const rapportAAA = (o = {}) => ({ erreurs_js: 0, mesures: { contraste_aaa_pct: 98, accessibilite: { sans_alt: 0, sans_etiquette: 0, sans_nom: 0, focus_visible: 1 }, ...o } });
const ctx = (app, { feedbacks = [], jury = { aptes_7j: 5 }, rapport = rapportAAA(), chaos = { apps: [] }, signalements = {} } = {}) =>
  ({ feedbacks, decisions: {}, chaos, jury: jury ? { [app]: jury } : {}, rapports: rapport ? { [app]: rapport } : {}, signalements });
const MOI = { id: 'quiz', name: 'Quiz', status: 'actif' };
const TIERS = { id: 'c-zoe', name: 'Appli de Zoé', createur: 'Zoé', communaute: true };

// ---------- propriétaire / tiers ----------
await test('Propriétaire : registre du hub et alias de Valentin ; tiers = auteur inconnu du propriétaire', () => {
  assert.equal(G.estProprietaire(MOI, cfg), true);
  assert.equal(G.estProprietaire({ id: 'c-tranche-vite', createur: 'Tintoon', communaute: true }, cfg), true);
  assert.equal(G.estProprietaire(TIERS, cfg), false);
  assert.equal(G.estProprietaire({ id: 'c-x', communaute: true }, cfg), false, 'auteur inconnu dans le collectif = tiers');
  assert.equal(G.estProprietaire({ id: 'quiz', createur: 'Quelqu’un d’autre' }, cfg), false, 'une appli du registre signée par un tiers est refusée');
});

// ---------- statuts ----------
await test('Statut : rien de mesuré → incubation (jamais de statut inventé)', () => {
  const e = G.evaluer(MOI, { feedbacks: [], decisions: {}, chaos: { apps: [] }, jury: {}, rapports: {}, signalements: {} }, cfg);
  assert.equal(e.statut, 'incubation');
  assert.ok(e.criteres.accessibilite.manque[0].includes('pas encore de mesure'));
});
await test('Statut : stable + accessible AAA → test communautaire', () => {
  const e = G.evaluer(MOI, ctx('quiz'), cfg);
  assert.equal(e.statut, 'test_communautaire');
  assert.deepEqual(e.prochaine_etape, ['0/10 avis positifs vérifiés']);
});
await test('Statut : 10 avis positifs à 75 % + stable + AAA → validée ; 9 avis → pas encore', () => {
  assert.equal(G.evaluer(MOI, ctx('quiz', { feedbacks: bons('quiz', 10) }), cfg).statut, 'validee');
  assert.equal(G.evaluer(MOI, ctx('quiz', { feedbacks: bons('quiz', 9) }), cfg).statut, 'test_communautaire');
  const ratio = [...bons('quiz', 10), ...bons('quiz', 4, 2)]; // 10/14 = 71 % < 75 %
  const e = G.evaluer(MOI, ctx('quiz', { feedbacks: ratio }), cfg);
  assert.equal(e.statut, 'test_communautaire');
  assert.ok(e.criteres.communaute.manque.some((m) => m.includes('71 %')), e.criteres.communaute.manque.join('|'));
});
await test('Statut : les avis rejetés et ceux de l’Agent Chaos ne comptent jamais', () => {
  const faux = [...bons('quiz', 6), ...Array.from({ length: 6 }, () => avis('quiz', 5, { status: 'rejected' })), ...Array.from({ length: 6 }, () => avis('quiz', 5, { source: 'agent_chaos' }))];
  assert.equal(G.evaluer(MOI, ctx('quiz', { feedbacks: faux }), cfg).criteres.communaute.mesure.positifs, 6);
});
await test('Stabilité : un bug critique récent ou une erreur JavaScript fait redescendre l’appli', () => {
  const bug = avis('quiz', 4, { category: 'Bug', status: 'pending', telemetry: { console_errors: ['TypeError'] } });
  const e = G.evaluer(MOI, ctx('quiz', { feedbacks: [...bons('quiz', 12), bug] }), cfg);
  assert.equal(e.criteres.stabilite.ok, false);
  assert.equal(e.statut, 'incubation', 'sans stabilité on retombe en incubation, même avec la communauté');
  const js = G.evaluer(MOI, ctx('quiz', { feedbacks: bons('quiz', 12), rapport: rapportAAA() && { ...rapportAAA(), erreurs_js: 2 } }), cfg);
  assert.ok(js.criteres.stabilite.manque.some((m) => m.includes('2 erreurs JavaScript')));
});
await test('Stabilité : un Incident API Tiers n’est jamais un bug critique', () => {
  const incident = avis('quiz', 3, { category: 'Bug', status: 'pending', classement: 'incident_api_tiers', telemetry: { console_errors: ['429'] } });
  assert.equal(G.evaluer(MOI, ctx('quiz', { feedbacks: [...bons('quiz', 10), incident] }), cfg).statut, 'validee');
});
await test('WCAG AAA : contraste 7:1 sur 95 % des textes, images/boutons/champs nommés, focus visible', () => {
  const a11y = (o) => G.critereAccessibilite(rapportAAA(o), cfg);
  assert.equal(a11y({}).ok, true);
  assert.equal(a11y({ contraste_aaa_pct: 80 }).ok, false);
  assert.equal(a11y({ accessibilite: { sans_alt: 1, sans_etiquette: 0, sans_nom: 0, focus_visible: 1 } }).ok, false);
  assert.equal(a11y({ accessibilite: { sans_alt: 0, sans_etiquette: 2, sans_nom: 0, focus_visible: 1 } }).manque[0], '2 champs sans étiquette');
  assert.equal(a11y({ accessibilite: { sans_alt: 0, sans_etiquette: 0, sans_nom: 3, focus_visible: 0.4 } }).manque.length, 2);
  assert.equal(G.critereAccessibilite(null, cfg).ok, false);
  assert.equal(G.critereAccessibilite({ mesures: { contraste_aaa_pct: null } }, cfg).ok, false, 'mesure absente = non conforme');
});
await test('Communauté : un signalement de sécurité en cours bloque la validation', () => {
  const e = G.evaluer(MOI, ctx('quiz', { feedbacks: bons('quiz', 12), signalements: { quiz: 1 } }), cfg);
  assert.equal(e.criteres.communaute.ok, false); assert.notEqual(e.statut, 'validee');
});

// ---------- règle d'architecture ----------
await test('RÈGLE : une appli de tiers parfaite est « validée » mais reste sur .eu, avec badge et auteur', () => {
  const e = G.evaluer(TIERS, ctx('c-zoe', { feedbacks: bons('c-zoe', 30) }), cfg);
  assert.equal(e.statut, 'validee');
  assert.equal(e.destination, 'eu');
  assert.equal(e.proprietaire, false);
  assert.equal(e.auteur, 'Zoé');
  assert.equal(e.badge.libelle, 'Application de créateur');
  const v = G.peutAllerSurFr(e, cfg);
  assert.equal(v.ok, false); assert.match(v.raisons[0], /reste sur alphabette\.eu/);
});
await test('RÈGLE : une appli du propriétaire validée peut être proposée pour .fr ; sinon non', () => {
  const ev = G.evaluer(MOI, ctx('quiz', { feedbacks: bons('quiz', 10) }), cfg);
  assert.equal(ev.destination, 'fr_possible'); assert.equal(G.peutAllerSurFr(ev, cfg).ok, true);
  const pas = G.evaluer(MOI, ctx('quiz', { feedbacks: bons('quiz', 2) }), cfg);
  assert.equal(pas.destination, 'eu'); assert.equal(G.peutAllerSurFr(pas, cfg).ok, false);
});
await test('Transfert : conditions plus strictes conservées (note ≥ 4,5 et ≥ 20 avis)', () => {
  const dix = G.conditionsTransfert(G.evaluer(MOI, ctx('quiz', { feedbacks: bons('quiz', 10) }), cfg), cfg);
  assert.equal(dix.statut.ok, true); assert.equal(dix.avis.ok, false); assert.equal(dix.note.ok, true);
  const vingt = G.conditionsTransfert(G.evaluer(MOI, ctx('quiz', { feedbacks: bons('quiz', 20) }), cfg), cfg);
  assert.equal(vingt.avis.ok, true);
});
await test('Régression : une appli déjà sur .fr qui perd un critère est signalée', () => {
  const e = G.evaluer({ ...MOI, vitrine: true }, ctx('quiz', { feedbacks: bons('quiz', 3) }), cfg);
  assert.equal(e.regression, true);
});

// ---------- CLI : statuts + verrou de transfert dans un dépôt git temporaire ----------
await test('CLI statuts : écrit un fichier lisible, chaque appli a ses 3 critères', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'gouv-'));
  const out = path.join(dir, 'statuts.json');
  const r = spawnSync('node', ['scripts/labo/gouvernance.mjs', 'statuts', '--feedbacks', path.join(dir, 'aucun.json'), '--sortie', out], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const j = JSON.parse(readFileSync(out, 'utf8'));
  assert.ok(j.compte.incubation > 0); assert.equal(j.statuts.length, 3);
  const premier = Object.values(j.apps)[0];
  assert.deepEqual(Object.keys(premier.criteres).sort(), ['accessibilite', 'communaute', 'stabilite']);
  assert.equal(j.regle.badge_tiers.libelle, 'Application de créateur');
});

function depotTemporaire() {
  const dir = mkdtempSync(path.join(tmpdir(), 'gouv-git-'));
  for (const f of ['data/apps-registry.json', 'data/apps-sources.json', 'data/apps-communaute.json', 'data/labo/gouvernance.json']) { mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); cpSync(path.join(racine, f), path.join(dir, f)); }
  mkdirSync(path.join(dir, 'scripts/labo'), { recursive: true });
  cpSync(path.join(racine, 'scripts/labo/gouvernance.mjs'), path.join(dir, 'scripts/labo/gouvernance.mjs'));
  const git = (...a) => execFileSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...a], { cwd: dir, encoding: 'utf8' });
  git('init', '-q', '-b', 'main'); git('add', '.'); git('commit', '-qm', 'base');
  const lire = (f) => JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
  const ecrire = (f, d) => writeFileSync(path.join(dir, f), JSON.stringify(d, null, 2));
  const verrou = () => spawnSync('node', ['scripts/labo/gouvernance.mjs', 'verifier-transfert', 'HEAD'], { cwd: dir, encoding: 'utf8' });
  return { dir, git, lire, ecrire, verrou };
}
await test('VERROU : l’état actuel du dépôt est conforme (aucune appli de tiers sur .fr)', () => {
  const d = depotTemporaire();
  const r = d.verrou(); assert.equal(r.status, 0, r.stderr + r.stdout);
});
await test('VERROU : une appli du collectif marquée « vitrine » fait échouer la vérification', () => {
  const d = depotTemporaire();
  const c = d.lire('data/apps-communaute.json'); c.apps[0].vitrine = true; d.ecrire('data/apps-communaute.json', c);
  const r = d.verrou();
  assert.equal(r.status, 1); assert.match(r.stderr, /collectif.*alphabette\.fr|marquée pour alphabette\.fr/);
});
await test('VERROU : une appli du registre signée par un tiers ne peut pas être « vitrine »', () => {
  const d = depotTemporaire();
  const reg = d.lire('data/apps-registry.json'); const app = reg.apps.find((a) => a.status === 'actif' && !a.vitrine);
  app.vitrine = true; app.createur = 'Zoé'; d.ecrire('data/apps-registry.json', reg);
  const r = d.verrou(); assert.equal(r.status, 1); assert.match(r.stderr, /pas au propriétaire|créateur/);
});
await test('VERROU : une appli du propriétaire NON validée ne peut pas entrer sur .fr ; validée (Graduation), si', () => {
  const d = depotTemporaire();
  const reg = d.lire('data/apps-registry.json'); const app = reg.apps.find((a) => a.status === 'actif' && !a.vitrine);
  app.vitrine = true; d.ecrire('data/apps-registry.json', reg);
  const r1 = d.verrou(); assert.equal(r1.status, 1); assert.match(r1.stderr, /pas au statut « validée »/);
  d.ecrire('data/labo/graduation.json', { apps: { [app.id]: { statut: 'validee' } } });
  const r2 = d.verrou(); assert.equal(r2.status, 0, r2.stderr + r2.stdout);
});
await test('VERROU : la mise à jour d’une appli déjà sur .fr (nouvelle version figée) passe si elle est au propriétaire', () => {
  const d = depotTemporaire();
  const reg = d.lire('data/apps-registry.json'); const src = d.lire('data/apps-sources.json');
  const app = reg.apps.find((a) => a.vitrine);
  const cle = Object.entries(src.apps).find(([c, s]) => s.vitrine && (app.url.includes(`${c}.alphabette.fr`) || (s.domains ?? []).some((h) => app.url.includes(h))))?.[0];
  assert.ok(cle, 'une appli vitrine existe dans le dépôt');
  src.apps[cle].vitrine = { ...src.apps[cle].vitrine, ref: 'f'.repeat(40) }; d.ecrire('data/apps-sources.json', src);
  const r = d.verrou(); assert.equal(r.status, 0, r.stderr + r.stdout); assert.match(r.stdout, /mise à jour/);
});
await test('Graduation : « preparer » refuse une appli de tiers, même avec l’ordre de forcer', () => {
  const d = depotTemporaire();
  mkdirSync(path.join(d.dir, 'scripts/labo'), { recursive: true });
  cpSync(path.join(racine, 'scripts/labo/graduation.mjs'), path.join(d.dir, 'scripts/labo/graduation.mjs'));
  const reg = d.lire('data/apps-registry.json'); const app = reg.apps.find((a) => a.status === 'actif' && !a.vitrine);
  app.createur = 'Zoé'; d.ecrire('data/apps-registry.json', reg);
  const r = spawnSync('node', ['scripts/labo/graduation.mjs', 'preparer', app.id, path.join(d.dir, 'x.json'), '--forcer-sur-ordre-de-valentin'], { cwd: d.dir, encoding: 'utf8' });
  assert.equal(r.status, 6, r.stderr); assert.match(r.stderr, /reste sur alphabette\.eu/);
});

console.log(`${ok} test(s) Gouvernance réussis`);
