/*! alphabette-socle.js — chargeur unique du Socle commun (coffre BYOK, sauvegarde locale, tiroir Confort).
 * Chargé par alphabette-barre.js (donc par toutes les applis qui ont la Double Barre) et par le hub. Garde-fou window.__abSocle.
 * Les applis en pause (Lidarsol, Osolar, ProxiLien, Info Perso) sont laissées intactes : le socle ne s'y charge pas. */
(function () {
  'use strict';
  if (window.__abSocle) return;
  var h = location.hostname.toLowerCase(), c = document.currentScript || {}, base = (c.src || 'https://alphabette.fr/assets/alphabette-socle.js').replace(/alphabette-socle\.js(\?.*)?$/, '') + 'socle/';
  if (/(^|\.)(lidarsol|osolar|proxilien|infoperso|infosperso)\./.test(h) || /^(lidarsol|osolar|proxilien)\./.test(h)) return;
  var cle = ((document.querySelector('script[data-cle]') || {}).dataset || {}).cle || '';
  if (/^(lidarsol|osolar|proxilien|info-?perso|infosperso)$/i.test(cle)) return;
  window.__abSocle = true;
  var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = base + 'socle-aaa.css'; (document.head || document.documentElement).appendChild(css);
  var ordre = ['coffre-byok.js', 'sauvegarde-locale.js', 'tiroir-confort.js'], i = 0;
  (function suivant() {
    if (i >= ordre.length) return;
    var s = document.createElement('script'); s.src = base + ordre[i++]; s.setAttribute('data-app', cle || h.split('.')[0]);
    s.onload = s.onerror = suivant; (document.head || document.documentElement).appendChild(s);
  })();
})();
