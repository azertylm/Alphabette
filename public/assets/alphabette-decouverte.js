/*! Encart de découverte douce d'Alphabette. À inclure en pied de page d'une appli : <script src="https://alphabette.fr/assets/alphabette-decouverte.js" defer></script>
 *  Jamais de fenêtre bloquante, jamais d'interruption : un simple bandeau en bas de page, avec « Ne plus afficher » (mémorisé localement).
 *  Optionnel : appeler window.alphabetteDecouverte() après une action accomplie. Aucun traceur, aucune requête réseau. */
(function () {
  'use strict';
  var CLE = 'alphabette_decouverte_masquee';
  function masque() { try { return localStorage.getItem(CLE) === '1'; } catch (e) { return false; } }
  function afficher() {
    if (masque() || document.getElementById('ab-decouverte')) return;
    var s = document.createElement('aside');
    s.id = 'ab-decouverte'; s.setAttribute('aria-label', 'À propos de cet outil');
    s.style.cssText = 'margin:2rem auto 0;max-width:46rem;padding:1rem;border:2px solid #7a5a2c;border-radius:1rem;background:#fffaf0;color:#1c1917;font:18px/1.5 system-ui,sans-serif';
    s.innerHTML = '<p style="margin:0 0 .6rem">Cet outil vous a aidé ? Il fait partie de l’atelier indépendant Alphabette (sans pub, sans revente de données).</p>' +
      '<a href="https://alphabette.fr/" style="display:inline-block;min-height:48px;line-height:48px;padding:0 1rem;font-weight:800;color:#0f5f58">Découvrir les autres outils →</a> ' +
      '<button type="button" style="min-height:48px;min-width:48px;padding:0 1rem;font:inherit;border:2px solid #7a5a2c;border-radius:.7rem;background:#fff;color:#1c1917;cursor:pointer">Ne plus afficher</button>';
    s.querySelector('button').onclick = function () { try { localStorage.setItem(CLE, '1'); } catch (e) {} s.remove(); };
    document.body.appendChild(s);
  }
  window.alphabetteDecouverte = afficher;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', afficher); else afficher();
})();
