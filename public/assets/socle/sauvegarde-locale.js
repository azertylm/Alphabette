/*! sauvegarde-locale.js — Sauvegarde et transfert local en 1 clic (Alphabette). Aucune donnée ne quitte l'appareil.
 *   AlphabetteSauvegarde.exporter(appSlug, { inclureCles })  -> télécharge alphabette-<appSlug>-YYYY-MM-DD.json
 *   AlphabetteSauvegarde.lire(fichier)                        -> Promise<{ items, nombre, appSlug }> (vérifie le format avant toute écriture)
 *   AlphabetteSauvegarde.restaurer(items)                     -> écrit dans localStorage
 *   exporterDonneesApp / importerDonneesApp : noms demandés (alias)
 * Les clés API (alphabette_byok_v1, alphabette.ia.chaine) sont EXCLUES sauf case cochée explicitement.
 */
(function () {
  'use strict';
  if (window.AlphabetteSauvegarde) return;
  var SECRETES = ['alphabette_byok_v1', 'alphabette.ia.chaine'];
  var FORMAT = 'alphabette-sauvegarde-v1';

  function aujourdhui() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function slug(s) { return String(s || 'appli').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'appli'; }

  function collecter(inclureCles) {
    var items = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!inclureCles && SECRETES.indexOf(k) >= 0) continue;
        items[k] = localStorage.getItem(k);
      }
    } catch (e) {}
    return items;
  }

  function exporter(appSlug, opts) {
    var s = slug(appSlug), inclure = !!(opts && opts.inclureCles);
    var contenu = { format: FORMAT, app: s, date: new Date().toISOString(), avecCles: inclure, items: collecter(inclure) };
    var blob = new Blob([JSON.stringify(contenu, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'alphabette-' + s + '-' + aujourdhui() + '.json';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    return Object.keys(contenu.items).length;
  }

  function lire(fichier) {
    return new Promise(function (ok, ko) {
      if (!fichier) return ko(new Error('Aucun fichier choisi.'));
      var r = new FileReader();
      r.onerror = function () { ko(new Error('Lecture du fichier impossible.')); };
      r.onload = function () {
        var j; try { j = JSON.parse(String(r.result)); } catch (e) { return ko(new Error("Ce fichier n'est pas une sauvegarde Alphabette.")); }
        if (!j || j.format !== FORMAT || !j.items || typeof j.items !== 'object') return ko(new Error("Ce fichier n'est pas une sauvegarde Alphabette."));
        var items = {}, n = 0;
        Object.keys(j.items).forEach(function (k) { if (typeof j.items[k] === 'string') { items[k] = j.items[k]; n++; } });
        ok({ items: items, nombre: n, appSlug: j.app || '' });
      };
      r.readAsText(fichier);
    });
  }

  function restaurer(items) {
    var n = 0;
    Object.keys(items || {}).forEach(function (k) { try { localStorage.setItem(k, items[k]); n++; } catch (e) {} });
    return n;
  }

  window.AlphabetteSauvegarde = {
    exporter: exporter, lire: lire, restaurer: restaurer, collecter: collecter,
    exporterDonneesApp: exporter,
    importerDonneesApp: function (fichier) { return lire(fichier).then(function (r) { restaurer(r.items); return r.nombre; }); },
  };
})();
