// Test du filtre qualité des avis (scripts/labo/filtre-avis.mjs). Lancer : node tests/pipeline/test_filtre_avis.mjs
import assert from 'node:assert/strict';
import { filtrerAvis, priorite, raisonRejet } from '../../scripts/labo/filtre-avis.mjs';

const fb = (id, app_id, comment, extra = {}) => ({ id, app_id, comment, category: 'Bug', upvotes: 0, rating: 3, timestamp: '2026-12-01T10:00:00Z', status: 'pending', ...extra });

// Rejets
assert.equal(raisonRejet(fb('a', 'x', '', { rating: null })), 'vide');
assert.equal(raisonRejet(fb('a', 'x', 'Achetez sur http://pub.example.com maintenant')), 'publicite');
assert.equal(raisonRejet(fb('a', 'x', 'Gagnez au casino en ligne')), 'publicite');
assert.equal(raisonRejet(fb('a', 'x', 'Visitez monsite.xyz')), 'publicite');
assert.equal(raisonRejet(fb('a', 'x', 'espace espace espace', { comment: 'aaaaaaaaaaaaaaaa' })), 'bruit');
assert.equal(raisonRejet(fb('a', 'x', 'connard')), 'insulte');
assert.equal(raisonRejet(fb('a', 'x', "Le bouton Envoyer ne marche pas sur mon téléphone, c'est vraiment pénible")), '');
// Un vrai message un peu énervé reste gardé
assert.equal(raisonRejet(fb('a', 'x', "Cette connasse d'appli plante quand je touche le bouton valider du formulaire")), '');
// Note seule (sans texte) = gardée
assert.equal(raisonRejet(fb('a', 'x', '', { rating: 5, category: 'Autre' })), '');

// Priorités
assert.equal(priorite(fb('1', 'x', "L'écran blanc apparaît quand je valide")), 1);
assert.equal(priorite(fb('2', 'x', 'Texte trop petit sur mobile', { category: 'Design' })), 2);
assert.equal(priorite(fb('3', 'x', 'Ce serait bien de pouvoir copier le résultat', { category: 'Idée' })), 3);
assert.equal(priorite(fb('4', 'x', 'Bravo', { category: 'Autre', rating: 5 })), 4);
assert.equal(priorite(fb('5', 'x', 'Erreur 429', { incident_api: { de: 'gemini', type: 'quota' } })), 5);

// Filtrage complet : doublons, tiers, déjà traités, ordre
const r = filtrerAvis([
  fb('b', 'quiz', 'Ce serait bien de copier le résultat en un clic', { category: 'Idée' }),
  fb('c', 'quiz', "L'écran est blanc quand je valide, impossible de continuer"),
  fb('d', 'quiz', "L'écran est blanc quand je valide, impossible de continuer !"),
  fb('e', 'quiz', 'Texte illisible sur mon téléphone', { category: 'Design' }),
  fb('f', 'quiz', 'Super http://spam.example.org', { category: 'Autre' }),
  fb('g', 'c-tranche-vite', 'Le bouton est cassé'),
  fb('h', 'quiz', 'Déjà corrigé', { status: 'implemented' }),
  fb('i', 'quiz', '', { rating: null }),
], { idsTiers: ['c-tranche-vite'] });
assert.deepEqual(r.gardes.map((x) => x.id), ['c', 'e', 'b']);
assert.equal(r.tiers.length, 1);
assert.equal(r.stats.deja_traites, 1);
assert.equal(r.stats.rejetes_par_raison.doublon, 1);
assert.equal(r.stats.rejetes_par_raison.publicite, 1);
assert.equal(r.stats.rejetes_par_raison.vide, 1);

console.log('test_filtre_avis : OK');
