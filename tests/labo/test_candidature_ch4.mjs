// Chantier 4 : candidature à alphabette.fr — appli mûre vs non mûre, dossier seulement pour la mûre, verrou vitrine.
//   node tests/labo/test_candidature_ch4.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = mkdtempSync(path.join(os.tmpdir(), 'cand4-'));
const data = path.join(tmp, 'data'), sortie = path.join(tmp, 'sortie');
const w = (f, v) => { mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(v)); };
const r = (f) => JSON.parse(readFileSync(f, 'utf8'));
const env = { ...process.env, MATURITE_DONNEES: data, EVOLUTION_DONNEES: data, MATURITE_SORTIE: sortie, MATURITE_DATE: '2026-12-20', MATURITE_ATELIER: path.join(tmp, 'atelier-jury.json'),
  JURY_HISTORIQUE: path.join(data, 'labo/premier-visiteur-historique.json'), JURY_BLOCAGES: path.join(data, 'labo/premier-visiteur-blocages.json') };
const run = (...a) => spawnSync('node', ['scripts/labo/maturite-vitrine.mjs', ...a], { encoding: 'utf8', env });
let n = 0; const ok = (t) => { n++; console.log('✔', t); };

writeFileSync(path.join(tmp, 'regles.json'), readFileSync('data/labo/regles-candidature.json'));
mkdirSync(path.join(data, 'labo'), { recursive: true }); writeFileSync(path.join(data, 'labo/regles-candidature.json'), readFileSync('data/labo/regles-candidature.json'));
w(path.join(data, 'apps-registry.json'), { apps: [
  { id: 'mure', name: 'Appli Mûre', status: 'actif' }, { id: 'jeune', name: 'Appli Jeune', status: 'actif' }, { id: 'lidarsol', name: 'Lidarsol', status: 'actif' }] });
w(path.join(data, 'apps-communaute.json'), { apps: [] });
w(path.join(data, 'labo/changelog-labo.json'), { mure: { passage: '2026-11-20' }, jeune: { passage: '2026-12-19' } });
w(path.join(data, 'labo/premier-visiteur-historique.json'), { entrees: ['2026-12-15', '2026-12-17', '2026-12-18'].map((date) => ({ date, app_id: 'mure', critere: 'but', sujet: 's', verdict: 'RIEN_A_FAIRE' })) });
w(path.join(tmp, 'atelier-jury.json'), { apps: { mure: { teste_au_labo: true }, jeune: { teste_au_labo: false } } });
const avis = (id, app, d) => ({ id, app_id: app, category: 'Idée', comment: 'ok', status: 'pending', created_at: d });
const fb = { feedbacks: [...Array.from({ length: 12 }, (_, i) => avis(`m${i}`, 'mure', i === 0 ? '2026-12-10' : '2026-11-30')), avis('j1', 'jeune', '2026-12-18'), avis('j2', 'jeune', '2026-12-18')] };
w(path.join(tmp, 'fb.json'), fb); w(path.join(tmp, 'chaos.json'), { apps: [] });

// 1. Mûre vs non mûre, raisons lisibles, sanctuaire jamais candidat
let x = run('evaluer', path.join(tmp, 'fb.json'), path.join(tmp, 'chaos.json')); assert.equal(x.status, 0, x.stderr);
let res = JSON.parse(x.stdout); assert.deepEqual(res.matures, ['mure']);
const jeune = res.non_matures.find((a) => a.app === 'jeune'); assert.ok(jeune.raisons.length >= 3); assert.ok(jeune.raisons.some((t) => /avis réels : 2 sur 10/.test(t)));
assert.ok(!JSON.stringify(res).includes('lidarsol'), 'les applis en pause ne candidatent jamais');
ok('app mûre détectée, app jeune refusée avec raisons précises, sanctuaire exclu');

// 2. Un bug Chaos récent, ou un PIRE_QU_AVANT ouvert, ou une candidature récente, rend l'app non mûre
w(path.join(tmp, 'chaos2.json'), { apps: [{ app_id: 'mure', anomalies: [{ type: 'x', etape: 'y', ecran: 'z', detail: 'd', ticket: 't' }] }] });
x = run('evaluer', path.join(tmp, 'fb.json'), path.join(tmp, 'chaos2.json')); assert.deepEqual(JSON.parse(x.stdout).matures, []);
w(path.join(data, 'labo/premier-visiteur-blocages.json'), { blocages: [{ app_id: 'mure', critere: 'but' }] });
x = run('evaluer', path.join(tmp, 'fb.json'), path.join(tmp, 'chaos.json')); assert.ok(JSON.parse(x.stdout).non_matures.find((a) => a.app === 'mure').raisons.some((t) => /PIRE_QU_AVANT/.test(t)));
w(path.join(data, 'labo/premier-visiteur-blocages.json'), { blocages: [] });
ok('bug Chaos récent et PIRE_QU_AVANT ouvert bloquent la candidature');
x = run('evaluer', path.join(tmp, 'fb.json'), path.join(tmp, 'chaos.json')); assert.deepEqual(JSON.parse(x.stdout).matures, ['mure']);

// 3. Dossier : seulement pour la mûre ; jamais pour la jeune
const conseil = path.join(tmp, 'conseil.json'); w(conseil, { decision: 'GO', synthese_avis: '12 visiteurs : lecture claire, demandes de texte plus grand traitées.', avant_apres: 'Avant : texte 16 px. Après : 18 px.' });
x = run('dossier', 'jeune', conseil); assert.equal(x.status, 1); assert.ok(!existsSync(path.join(data, 'labo/candidatures/jeune.md')));
x = run('dossier', 'mure', conseil); assert.equal(x.status, 0, x.stderr);
const md = readFileSync(path.join(data, 'labo/candidatures/mure.md'), 'utf8'); assert.match(md, /Recommandation du Conseil : GO/); assert.match(md, /Rien n.est publié/);
assert.equal(run('dossier', 'mure', (w(path.join(tmp, 'c-mauvais.json'), { decision: 'PEUT_ETRE' }), path.join(tmp, 'c-mauvais.json'))).status, 1, 'verdict du Conseil invalide refusé');
x = run('evaluer', path.join(tmp, 'fb.json'), path.join(tmp, 'chaos.json')); assert.ok(JSON.parse(x.stdout).non_matures.find((a) => a.app === 'mure').raisons.some((t) => /déjà candidate/.test(t)), 'pas de nouvelle candidature avant 30 jours');
assert.match(run('rapport').stdout, /Dossiers de candidature à alphabette.fr[\s\S]*mure : GO/);
ok('seul l\'appli mûre produit un dossier (GO/NO_GO, avis, Avant/Après), 30 jours entre deux candidatures, dossier en tête du rapport');

// 4. Verrou : aucun fichier de la vitrine touché
assert.equal(run('verrou', 'vitrine/index.html').status, 1); assert.equal(run('verrou', 'vitrine.ref').status, 1); assert.equal(run('verrou', 'packages/shell/src/a.ts').status, 1);
assert.equal(run('verrou', 'data/labo/candidatures/mure.md', 'scripts/labo/maturite-vitrine.mjs').status, 0);
const modifies = execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).split('\n').map((l) => l.slice(3).trim()).filter(Boolean);
assert.equal(spawnSync('node', ['scripts/labo/maturite-vitrine.mjs', 'verrou', ...modifies], { encoding: 'utf8' }).status, 0, 'git status : rien dans vitrine, vitrine.ref, packages/shell');
const dossiersTracked = execFileSync('git', ['diff', '--name-only', 'origin/main...HEAD'], { encoding: 'utf8' }).split('\n').filter(Boolean);
assert.equal(spawnSync('node', ['scripts/labo/maturite-vitrine.mjs', 'verrou', ...dossiersTracked], { encoding: 'utf8' }).status, 0, 'la branche entière ne touche pas la vitrine');
assert.equal(spawnSync('grep', ['-rIlEi', '<button[^>]*>\\s*Publier', 'labo', 'public', '--include=*.html'], { encoding: 'utf8' }).stdout.trim(), '', 'aucun bouton « Publier » pour les visiteurs');
ok('verrou : vitrine, vitrine.ref et packages/shell refusés ; git status et branche propres');
console.log(`\n${n} vérifications réussies (chantier 4)`);
