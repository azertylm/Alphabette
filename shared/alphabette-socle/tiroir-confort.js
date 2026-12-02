/*! tiroir-confort.js — Tiroir « Réglages & Confort » unifié (Alphabette). Un bouton discret, un tiroir calme, rien au démarrage.
 * Regroupe : confort de lecture (texte +20 %, contraste renforcé : localStorage "alphabette_confort_v1"),
 * clé IA optionnelle (coffre-byok.js), mes données (sauvegarde-locale.js), aide & retour.
 * N'ajoute aucune fenêtre au lancement (RULES_AND_MEMORY règle d'or 1) ; le bouton se range sous la barre du hub si besoin.
 */
(function () {
  'use strict';
  if (window.__abTiroir) return;
  var script = document.currentScript || {};
  var d = script.dataset || {};
  var CLE = 'alphabette_confort_v1';
  var hote = location.hostname.toLowerCase();
  var HUB = /(^|\.)alphabette\.eu$/.test(hote) ? 'https://alphabette.eu' : 'https://alphabette.fr';
  var bouton, tiroir, voile, retour;

  function el(tag, attrs, enfants) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === 'texte') n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]); });
    (enfants || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function lireConfort() { try { return JSON.parse(localStorage.getItem(CLE) || '{}') || {}; } catch (e) { return {}; } }
  function ecrireConfort(c) { try { localStorage.setItem(CLE, JSON.stringify(c)); } catch (e) {} }
  function appliquer(c) {
    var r = document.documentElement;
    r.classList.toggle('ab-socle-texte', !!c.texte);
    r.classList.toggle('ab-socle-contraste', !!c.contraste);
  }
  appliquer(lireConfort()); // dès le chargement : les réglages sont retrouvés partout, sans clignotement

  function slugApp() { return (d.app || d.cle || (hote.split('.')[0] || 'appli')).toLowerCase(); }

  function interrupteur(id, libelle, etat, onChange) {
    var b = el('button', { type: 'button', role: 'switch', 'aria-checked': String(!!etat), id: id, class: 'ab-socle-bascule' }, [
      el('span', { class: 'ab-socle-bascule-lib', texte: libelle }),
      el('span', { class: 'ab-socle-bascule-etat', 'aria-hidden': 'true', texte: etat ? 'Activé' : 'Désactivé' }),
    ]);
    b.addEventListener('click', function () {
      var v = b.getAttribute('aria-checked') !== 'true';
      b.setAttribute('aria-checked', String(v));
      b.lastChild.textContent = v ? 'Activé' : 'Désactivé';
      onChange(v);
    });
    return b;
  }

  function sectionConfort() {
    var c = lireConfort();
    return el('section', { 'aria-labelledby': 'ab-socle-t1' }, [
      el('h3', { id: 'ab-socle-t1', texte: 'Confort de lecture' }),
      interrupteur('ab-socle-texte', 'Texte agrandi (+20 %)', c.texte, function (v) { var x = lireConfort(); x.texte = v; ecrireConfort(x); appliquer(x); }),
      (window.AlphabetteOctet && !/(^|\.)alphabette\.fr$/i.test(location.hostname) ? interrupteur('ab-socle-octet', 'Octet au repos', window.AlphabetteOctet.estAuRepos(), function (v) { if (v) window.AlphabetteOctet.auRepos(); else window.AlphabetteOctet.reveiller(); }) : null),
      interrupteur('ab-socle-contraste', 'Contraste renforcé', c.contraste, function (v) { var x = lireConfort(); x.contraste = v; ecrireConfort(x); appliquer(x); }),
    ]);
  }

  function sectionIA() {
    var B = window.AlphabetteByok, sec = el('section', { 'aria-labelledby': 'ab-socle-t2' }, [el('h3', { id: 'ab-socle-t2', texte: 'Clé IA (optionnel)' })]);
    if (!B) return sec;
    var cfg = B.getConfigBYOK();
    var etat = el('p', { class: 'ab-socle-etat', role: 'status', texte: B.etat() });
    var choix = el('select', { id: 'ab-socle-four', 'aria-label': 'Fournisseur' });
    B.FOURNISSEURS.forEach(function (f) { var o = el('option', { value: f, texte: B.NOMS[f] + (f === 'mistral' ? ' (recommandé, européen)' : '') }); if (f === cfg.actif) o.selected = true; choix.appendChild(o); });
    var cle = el('input', { type: 'password', id: 'ab-socle-cle', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Clé API' });
    var url = el('input', { type: 'url', id: 'ab-socle-url', placeholder: 'http://localhost:11434/v1', 'aria-label': 'Adresse du serveur compatible OpenAI' });
    var modele = el('input', { type: 'text', id: 'ab-socle-modele', placeholder: 'Nom du modèle', 'aria-label': 'Nom du modèle' });
    var zoneCustom = el('div', { class: 'ab-socle-custom' }, [url, modele]);
    function montrer() {
      var f = choix.value, perso = f === 'custom';
      zoneCustom.hidden = !perso;
      cle.value = perso ? (cfg.custom.cle || '') : (cfg.cles[f] || '');
      url.value = cfg.custom.url || ''; modele.value = cfg.custom.modele || '';
    }
    choix.addEventListener('change', montrer); montrer();
    var ok = el('button', { type: 'button', class: 'ab-socle-btn', texte: 'Enregistrer' });
    var effacer = el('button', { type: 'button', class: 'ab-socle-btn ab-socle-btn-2', texte: 'Effacer mes clés' });
    ok.addEventListener('click', function () {
      var c = B.getConfigBYOK(); c.actif = choix.value;
      if (choix.value === 'custom') c.custom = { url: url.value, modele: modele.value, cle: cle.value }; else c.cles[choix.value] = cle.value;
      B.saveConfigBYOK(c); cfg = B.getConfigBYOK(); etat.textContent = B.etat();
    });
    effacer.addEventListener('click', function () { B.clearAllKeys(); cfg = B.getConfigBYOK(); montrer(); etat.textContent = B.etat(); });
    sec.appendChild(etat);
    sec.appendChild(el('p', { class: 'ab-socle-note', texte: 'Votre clé reste uniquement sur votre appareil.' }));
    [choix, cle, zoneCustom, ok, effacer].forEach(function (n) { sec.appendChild(n); });
    return sec;
  }

  function sectionDonnees() {
    var S = window.AlphabetteSauvegarde, sec = el('section', { 'aria-labelledby': 'ab-socle-t3' }, [el('h3', { id: 'ab-socle-t3', texte: 'Mes données' })]);
    if (!S) return sec;
    var msg = el('p', { class: 'ab-socle-etat', role: 'status' });
    var caseCles = el('input', { type: 'checkbox', id: 'ab-socle-inclure' });
    var libCase = el('label', { class: 'ab-socle-case', for: 'ab-socle-inclure' }, [caseCles, el('span', { texte: 'Inclure aussi mes clés API' })]);
    var sauver = el('button', { type: 'button', class: 'ab-socle-btn', texte: 'Sauvegarder sur mon appareil' });
    var restaurer = el('button', { type: 'button', class: 'ab-socle-btn ab-socle-btn-2', texte: 'Restaurer une sauvegarde' });
    var fichier = el('input', { type: 'file', accept: 'application/json,.json', hidden: '', 'aria-label': 'Fichier de sauvegarde' });
    var confirme = el('div', { class: 'ab-socle-confirme', hidden: '' });
    sauver.addEventListener('click', function () { var n = S.exporter(slugApp(), { inclureCles: caseCles.checked }); msg.textContent = n + ' éléments sauvegardés dans votre dossier Téléchargements.'; });
    restaurer.addEventListener('click', function () { fichier.value = ''; fichier.click(); });
    fichier.addEventListener('change', function () {
      S.lire(fichier.files && fichier.files[0]).then(function (r) {
        confirme.hidden = false; confirme.textContent = '';
        var oui = el('button', { type: 'button', class: 'ab-socle-btn', texte: 'Oui, restaurer' });
        var non = el('button', { type: 'button', class: 'ab-socle-btn ab-socle-btn-2', texte: 'Annuler' });
        confirme.appendChild(el('p', { texte: 'Restaurer ' + r.nombre + ' éléments ?' }));
        confirme.appendChild(oui); confirme.appendChild(non);
        oui.addEventListener('click', function () { S.restaurer(r.items); confirme.hidden = true; msg.textContent = 'Sauvegarde restaurée. Rechargement…'; setTimeout(function () { location.reload(); }, 700); });
        non.addEventListener('click', function () { confirme.hidden = true; });
      }, function (e) { confirme.hidden = true; msg.textContent = e.message; });
    });
    [libCase, sauver, restaurer, fichier, confirme, msg].forEach(function (n) { sec.appendChild(n); });
    return sec;
  }

  function sectionAide() {
    var avis = el('button', { type: 'button', class: 'ab-socle-btn ab-socle-btn-2', texte: 'Donner mon avis' });
    avis.addEventListener('click', function () {
      fermer();
      var it = Array.prototype.slice.call(document.querySelectorAll('[role="menuitem"]')).filter(function (n) { return /avis/i.test(n.textContent); })[0];
      if (it) { it.click(); return; }
      var plus = document.querySelector('[aria-label*="options" i]');
      if (plus) { plus.click(); setTimeout(function () { var m = Array.prototype.slice.call(document.querySelectorAll('[role="menuitem"]')).filter(function (n) { return /avis/i.test(n.textContent); })[0]; if (m) m.click(); }, 80); }
      else location.href = HUB + '/#avis';
    });
    return el('section', { 'aria-labelledby': 'ab-socle-t4' }, [
      el('h3', { id: 'ab-socle-t4', texte: 'Aide & Retour' }),
      avis,
      el('p', { class: 'ab-socle-liens' }, [
        el('a', { href: HUB + '/', texte: 'Retour au portail ' + HUB.replace('https://', '') }), document.createTextNode(' · '),
        el('a', { href: HUB + '/mentions-legales.html', texte: 'Mentions légales — Alphabette SASU' }),
      ]),
    ]);
  }

  var ouvert = false;
  function ouvrir() {
    if (ouvert) return; ouvert = true; retour = document.activeElement;
    voile = el('div', { class: 'ab-socle-voile' });
    tiroir = el('aside', { class: 'ab-socle-tiroir', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ab-socle-titre', tabindex: '-1' });
    var fermerBtn = el('button', { type: 'button', class: 'ab-socle-fermer', 'aria-label': 'Fermer les réglages', texte: 'Fermer' });
    fermerBtn.addEventListener('click', fermer);
    [el('h2', { id: 'ab-socle-titre', texte: 'Réglages & Confort' }), fermerBtn, sectionConfort(), sectionIA(), sectionDonnees(), sectionAide()].forEach(function (n) { tiroir.appendChild(n); });
    voile.addEventListener('click', fermer);
    document.body.appendChild(voile); document.body.appendChild(tiroir); tiroir.focus();
    bouton.setAttribute('aria-expanded', 'true');
  }
  function fermer() {
    if (!ouvert) return; ouvert = false;
    if (tiroir) tiroir.remove(); if (voile) voile.remove();
    bouton.setAttribute('aria-expanded', 'false');
    if (retour && retour.focus) retour.focus();
  }
  document.addEventListener('keydown', function (e) {
    if (!ouvert) return;
    if (e.key === 'Escape') { fermer(); return; }
    if (e.key === 'Tab' && tiroir) {
      var f = tiroir.querySelectorAll('button,input,select,a[href]'); f = Array.prototype.filter.call(f, function (n) { return !n.hidden && n.offsetParent !== null; });
      if (!f.length) return;
      var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === tiroir)) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });

  function monter() {
    if (window.__abTiroir || window.top !== window.self) return;
    window.__abTiroir = true;
    // alphabette.fr : plus de bouton flottant ⚙ en bas à gauche (le tiroir reste ouvrable via AlphabetteTiroir.ouvrir()).
    if (/(^|\.)alphabette\.fr$/i.test(location.hostname)) return;
    bouton = el('button', { type: 'button', class: 'ab-socle-bouton no-print', 'aria-label': 'Réglages et confort', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }, [
      el('span', { 'aria-hidden': 'true', texte: '⚙' }), el('span', { class: 'ab-socle-bouton-lib', texte: 'Confort' }),
    ]);
    bouton.addEventListener('click', ouvrir);
    document.body.appendChild(bouton);
  }
  if (document.body) monter(); else document.addEventListener('DOMContentLoaded', monter);
  window.AlphabetteTiroir = { ouvrir: ouvrir, fermer: fermer };
})();
