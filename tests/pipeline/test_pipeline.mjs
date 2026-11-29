// Tests du pipeline retours → agent → évolutions : tri, doublons, niveau 2, garde-fous, portail, journal en français clair.
//   node tests/pipeline/test_pipeline.mjs
import assert from 'node:assert/strict';
import { categorie, fileAttente, jaccard, mots, normaliser, priorite, trier } from '../../scripts/labo/retours.mjs';
import { scannerDiff, verdictPortail } from '../../scripts/labo/garde-fous.mjs';
import { fusionner, jargonDans } from '../../scripts/labo/evolutions.mjs';

let ok = 0;
const test = (nom, fn) => { try { fn(); ok++; console.log(`  ✓ ${nom}`); } catch (e) { console.error(`  ✗ ${nom}\n    ${e.stack.split('\n').slice(0, 3).join('\n    ')}`); process.exitCode = 1; } };
const fb = (id, app_id, comment, extra = {}) => ({ id, app_id, comment, category: 'Bug', upvotes: 0, rating: 3, timestamp: '2026-11-28T10:00:00Z', status: 'pending', ...extra });

test('Catégories : sécurité et accessibilité priment sur la catégorie déclarée', () => {
  assert.equal(categorie(fb('1', 'a', 'Il y a une faille, on voit mon mot de passe')), 'securite');
  assert.equal(categorie(fb('2', 'a', 'Le contraste est illisible la nuit')), 'accessibilite');
  assert.equal(categorie(fb('3', 'a', 'Le bouton ne répond pas')), 'bug');
  assert.equal(categorie(fb('4', 'a', 'Ce serait bien', { category: 'Idée' })), 'amelioration');
});
test('Priorités : erreur console = critique ; +1 > 5 = haute ; compliment = basse', () => {
  assert.equal(priorite(fb('1', 'a', 'x', { telemetry: { console_errors: ['TypeError'] } }), 'bug'), 'critique');
  assert.equal(priorite(fb('2', 'a', 'x', { upvotes: 6, category: 'Idée' }), 'amelioration'), 'haute');
  assert.equal(priorite(fb('3', 'a', 'Bravo super', { category: 'Autre', rating: 5 }), 'autre'), 'basse');
});
test('Doublons : même appli, mêmes mots → regroupés sous le plus soutenu ; autre appli → jamais', () => {
  const r = trier([
    fb('fb_1', 'quiz', 'Le bouton Publier sort de écran sur petit téléphone', { upvotes: 4 }),
    fb('fb_2', 'quiz', 'Sur un petit téléphone le bouton Publier sort de écran'),
    fb('fb_3', 'orbit', 'Le bouton Publier sort de écran sur petit téléphone'),
    fb('fb_4', 'quiz', 'Les couleurs du menu sont tristes', { category: 'Idée' }),
  ]);
  const par = Object.fromEntries(r.map((x) => [x.id, x]));
  assert.equal(par.fb_2.doublon_de, 'fb_1');
  assert.deepEqual(par.fb_1.doublons, ['fb_2']);
  assert.equal(par.fb_3.doublon_de, null);
  assert.equal(par.fb_4.doublon_de, null);
  assert.ok(par.fb_1.soutiens >= 5, 'les soutiens du doublon s\'ajoutent');
  assert.ok(jaccard(mots('petit téléphone bouton'), mots('totalement autre chose')) < 0.5);
});
test('Tri : fermés, rejetés, trop courts et avis déjà implémentés sont ignorés ; ordre critique → basse', () => {
  const r = trier([
    fb('fb_a', 'x', 'Bug sans importance particulière ici'),
    fb('fb_b', 'x', 'Erreur à l\'ouverture', { telemetry: { console_errors: ['boom'] } }),
    fb('fb_c', 'x', 'ok'),
    fb('fb_d', 'x', 'Déjà corrigé depuis longtemps', { status: 'implemented' }),
    fb('fb_e', 'x', 'Rejeté par les agents car hors sujet', {}),
  ], { decisions: { fb_e: { status: 'rejected' } } });
  assert.deepEqual(r.map((x) => x.id), ['fb_b', 'fb_a']);
});
test('NIVEAU 2 : paiement/compte/sécurité/refonte exigent Valentin ; l\'accord est lu dans autorisations', () => {
  const avis = [fb('fb_p', 'x', 'Il faudrait ajouter un paiement par abonnement', { category: 'Idée' }), fb('fb_s', 'x', 'Petite faute au titre', { category: 'Autre' })];
  const sans = trier(avis);
  assert.equal(sans.find((f) => f.id === 'fb_p').niveau, 2);
  assert.equal(sans.find((f) => f.id === 'fb_p').validation_humaine, 'requise');
  assert.equal(sans.find((f) => f.id === 'fb_s').validation_humaine, 'non_requise');
  assert.deepEqual(fileAttente(sans).attend_valentin, ['fb_p']);
  assert.deepEqual(fileAttente(sans).a_traiter, ['fb_s']);
  const oui = trier(avis, { autorisations: { fb_p: { decision: 'accepte' } } });
  assert.equal(oui.find((f) => f.id === 'fb_p').validation_humaine, 'accordee');
  assert.ok(fileAttente(oui).a_traiter.includes('fb_p'));
  const non = trier(avis, { autorisations: { fb_p: { decision: 'refuse' } } });
  assert.ok(!fileAttente(non).a_traiter.includes('fb_p'));
});
test('File : jamais plus de 3 corrections automatiques par passage', () => {
  const avis = Array.from({ length: 8 }, (_, i) => fb(`fb_${i}`, `app${i}`, `Problème distinct numéro ${i} avec mot${i}unique`, { category: 'Autre' }));
  assert.equal(fileAttente(trier(avis)).a_traiter.length, 3);
});
test('Garde-fou sécurité : les jeux d\'essai des tests ne sont pas analysés', () => {
  assert.deepEqual(scannerDiff("+++ b/tests/x.mjs\n@@ -0,0 +1,1 @@\n+eval(entree);"), []);
});
test('Garde-fou sécurité : secrets, eval, HTTP, speechSynthesis direct détectés sur les lignes AJOUTÉES seulement', () => {
  const diff = [
    '+++ b/src/a.ts', '@@ -1,1 +1,5 @@',
    "+const cle = 'sk-abcdefghijklmnopqrstuvwxyz0123456789';",
    '+eval(entree);',
    "+window.speechSynthesis.speak(u);",
    '-eval(ancien);',
    '+++ b/packages/shell/src/audio/voix.ts', '@@ -1,1 +1,2 @@',
    '+speechSynthesis.cancel();',
    '+++ b/index.html', '@@ -1,1 +1,2 @@',
    '+<script src="http://cdn.exemple.com/x.js"></script>',
  ].join('\n');
  const t = scannerDiff(diff);
  const regles = t.map((x) => `${x.fichier}:${x.regle}`);
  assert.ok(regles.includes('src/a.ts:secret_cle_api'));
  assert.ok(regles.includes('src/a.ts:eval_dynamique'));
  assert.ok(regles.includes('src/a.ts:speech_direct'));
  assert.ok(regles.includes('index.html:script_externe_http'));
  assert.ok(!regles.some((r) => r.startsWith('packages/shell/src/audio')), 'alphabetteAudio a le droit d\'utiliser speechSynthesis');
  assert.equal(t.filter((x) => x.regle === 'eval_dynamique').length, 1, 'la ligne supprimée n\'est pas comptée');
  assert.deepEqual(scannerDiff('+++ b/src/ok.ts\n@@ -0,0 +1,1 @@\n+const a = 1;'), []);
});
test('PORTAIL : 3 garde-fous obligatoires ; un seul en échec ou manquant bloque', () => {
  const tous = { garde_fous: { non_regression: { ok: true }, securite: { ok: true }, wcag_aaa: { ok: true } } };
  assert.equal(verdictPortail(tous, { id: 'fb_1', niveau: 1 }).autorise, true);
  assert.equal(verdictPortail({ garde_fous: { ...tous.garde_fous, wcag_aaa: { ok: false } } }, { id: 'fb_1', niveau: 1 }).autorise, false);
  assert.equal(verdictPortail({ garde_fous: { non_regression: { ok: true } } }, { id: 'fb_1', niveau: 1 }).autorise, false);
  assert.equal(verdictPortail({}, null).autorise, false);
});
test('PORTAIL : un changement majeur sans accord de Valentin est bloqué, même si tout est vert', () => {
  const tous = { garde_fous: { non_regression: { ok: true }, securite: { ok: true }, wcag_aaa: { ok: true } } };
  const v = verdictPortail(tous, { id: 'fb_2', niveau: 2 }, {});
  assert.equal(v.autorise, false); assert.equal(v.validation_humaine, 'requise');
  assert.match(v.raisons.join(' '), /accord écrit de Valentin/);
  assert.equal(verdictPortail(tous, { id: 'fb_2', niveau: 2 }, { fb_2: { decision: 'accepte' } }).autorise, true);
  assert.equal(verdictPortail(tous, { id: 'fb_2', niveau: 2 }, { fb_2: { decision: 'refuse' } }).autorise, false);
});
test('ÉVOLUTIONS : relie chaque amélioration à ses avis, n\'efface rien, n\'ajoute jamais deux fois', () => {
  const changelog = { apps: { quiz: { passage: '2026-11-28T20:00:00Z', changements: [{ probleme: 'Le bouton sortait de l\'écran.', amelioration: 'Le bouton tient sur l\'écran.', origine: 'avis', avis: ['fb_1', 'fb_2'] }] } } };
  const decisions = { decisions: { fb_9: { status: 'implemented', changelog_public_message: 'Les textes grandissent avec BIG.', decided_at: '2026-11-25T20:00:00Z' }, fb_1: { status: 'implemented', changelog_public_message: 'doublon du changelog', decided_at: '2026-11-28T20:00:00Z' } } };
  const a = fusionner({ entrees: [{ id: 'ev_ancien', date: '2026-01-01', apres: 'Ancien' }] }, { changelog, decisions, feedbacks: [fb('fb_9', 'orbit', 'x')], noms: { quiz: 'Quiz', orbit: 'Orbit' } });
  assert.equal(a.entrees.length, 3);
  assert.ok(a.entrees.some((e) => e.id === 'ev_ancien'), 'le journal ne perd rien');
  const quiz = a.entrees.find((e) => e.app_id === 'quiz');
  assert.equal(quiz.retours, 2); assert.deepEqual(quiz.avis, ['fb_1', 'fb_2']); assert.equal(quiz.origine_libelle, 'Grâce aux retours des visiteurs');
  assert.equal(a.entrees.find((e) => e.app_id === 'orbit').apres, 'Les textes grandissent avec BIG.');
  assert.ok(!a.entrees.some((e) => e.apres === 'doublon du changelog'), 'un avis déjà relié au changelog n\'est pas dupliqué');
  const b = fusionner({ entrees: a.entrees }, { changelog, decisions, feedbacks: [fb('fb_9', 'orbit', 'x')], noms: {} });
  assert.equal(b.ajouts.length, 0, 'idempotent');
  assert.deepEqual(a.entrees.map((e) => e.date), [...a.entrees.map((e) => e.date)].sort().reverse(), 'plus récent en premier');
});
test('ÉVOLUTIONS : le jargon technique est repéré pour être reformulé', () => {
  assert.equal(jargonDans('Correction du merge et du bundle'), 'merge');
  assert.equal(jargonDans('Le bouton tient sur l\'écran du téléphone.'), null);
  assert.equal(normaliser('Écran’s'), "ecran's");
});

console.log(`${ok} test(s) Pipeline réussis`);
