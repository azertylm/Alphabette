/*! octet-marcheur.js — complément d'Octet (OctetEngine v3, public/shared/octet-widget.js). Aucune dépendance, aucun traceur.
 * Le moteur marche déjà sur le vrai texte (createRange), saute, fait la sieste et respecte prefers-reduced-motion.
 * Ce petit module ajoute, sans second Octet :
 *   - les astuces adaptées à la page (alphabette.fr / alphabette.eu) ;
 *   - la mémoire « Octet au repos » : localStorage["alphabette_octet_v1"] = { repos: true|false }, synchronisée avec
 *     le bouton Masquer du moteur (clé "alphabette_octet_pref") ;
 *   - window.AlphabetteOctet = { auRepos(), reveiller(), estAuRepos() } (pied de page, Tiroir Confort, bulle d'Octet) ;
 *   - événement "alphabette:octet-change" à chaque changement.
 * À charger AVANT octet-widget.js. Les perchoirs [data-octet-perch] sont lus par le moteur (cartes : bord supérieur ; titres : lignes de texte).
 */
(function () {
  'use strict';
  if (window.AlphabetteOctet) return;
  var CLE = 'alphabette_octet_v1', PREF = 'alphabette_octet_pref';
  function lire(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  // alphabette.fr : Octet reste toujours affiché (ordre de Valentin, 02/12/2026) : plus de repos, ancien état effacé.
  var fr = /(^|\.)alphabette\.fr$/i.test(location.hostname);
  var eu = /(^|\.)alphabette\.eu$/i.test(location.hostname) || /[?&]labo(=|&|$)/.test(location.search);
  var ASTUCES = eu ? [
    'Ici, c’est le Labo : les applications sont en test. Essayez celle du jeudi et dites-nous ce que vous en pensez.',
    'Laisser un avis prend 10 secondes : un mot suffit, sans compte.',
    'Besoin de plus gros caractères ? Ouvrez « Confort » en bas à gauche.',
    'Une idée d’application ? Proposez-la dans « Quelle prochaine appli ? ».'
  ] : [
    'Toutes les applications sont sans pub et sans pistage : vos données restent sur votre appareil.',
    'Envie de voir ce qui arrive ? Passez au Labo, sur alphabette.eu.'
  ];
  var ctx = window.OCTET_APP_CONTEXT = window.OCTET_APP_CONTEXT || {};
  if (!ctx.tips) ctx.tips = ASTUCES;

  // Au chargement : le repos mémorisé s'applique avant que le moteur ne démarre.
  var v1 = lire(CLE), pref = lire(PREF) || {};
  if (fr) { pref.hidden = false; pref.paused = false; ecrire(PREF, pref); ecrire(CLE, { repos: false }); v1 = { repos: false }; }
  if (v1 && v1.repos === true && !pref.hidden) { pref.hidden = true; ecrire(PREF, pref); }
  else if (!v1) ecrire(CLE, { repos: !!pref.hidden });

  function estAuRepos() { if (fr) return false; var p = lire(PREF) || {}; return !!p.hidden; }
  function notifier() {
    ecrire(CLE, { repos: estAuRepos() });
    try { window.dispatchEvent(new CustomEvent('alphabette:octet-change')); } catch (e) {}
  }
  function basculer(voulu) {
    if (fr) { ecrire(CLE, { repos: false }); notifier(); return; }
    if (estAuRepos() === voulu) { notifier(); return; }
    var b = document.getElementById('btn-octet-hide');
    if (b) { b.click(); setTimeout(notifier, 80); return; }
    var p = lire(PREF) || {}; p.hidden = voulu; ecrire(PREF, p); notifier();
  }
  // Le bouton Masquer/Afficher du moteur reste la source de vérité : on le recopie.
  document.addEventListener('click', function (e) {
    var t = e.target; if (t && t.closest && t.closest('#btn-octet-hide')) setTimeout(notifier, 120);
  }, true);

  window.AlphabetteOctet = {
    estAuRepos: estAuRepos,
    auRepos: function () { basculer(true); },
    reveiller: function () { basculer(false); }
  };
})();
