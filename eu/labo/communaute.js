/* communaute.js — aide commune des pages /honneur, /reseau, /prochaine-appli (alphabette.eu).
   Identité anonyme par appareil : { uid, cle } gardés dans localStorage « ab_membre ». Aucun cookie, aucun traceur. */
(function () {
  'use strict';
  var API = '/api/communaute.php';
  var CLE = 'ab_membre';
  function lireMembre() { try { return JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (e) { return null; } }
  function ecrireMembre(m) { try { localStorage.setItem(CLE, JSON.stringify(m)); } catch (e) {} }
  function oublier() { try { localStorage.removeItem(CLE); } catch (e) {} }
  function appeler(corps) {
    var m = lireMembre();
    var c = Object.assign({}, corps);
    if (m && c.action !== 'inscrire') { c.uid = m.uid; c.cle = m.cle; }
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c) })
      .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.erreur || 'Erreur'); return d; }); });
  }
  function lire(q) { return fetch(API + '?' + q).then(function (r) { return r.json(); }); }
  function echapper(t) { var d = document.createElement('div'); d.textContent = String(t == null ? '' : t); return d.innerHTML; }
  var NOMS_BADGES = { curieux_de_l_atelier: ['curieux', "Curieux de l'Atelier"], testeur_verifie: ['testeur', 'Testeur Vérifié'], oeil_d_aigle: ['oeil', "Œil d'Aigle"],
    batisseur: ['batisseur', 'Bâtisseur'], parrain_intergenerationnel: ['parrain', 'Parrain Intergénérationnel'] };
  function annoncer(msg, erreur) {
    var z = document.getElementById('annonce'); if (!z) return;
    z.textContent = msg; z.className = 'annonce ' + (erreur ? 'err' : 'ok');
  }
  window.AbCommunaute = { lireMembre: lireMembre, ecrireMembre: ecrireMembre, oublier: oublier, appeler: appeler, lire: lire, echapper: echapper, NOMS_BADGES: NOMS_BADGES, annonce: annoncer, annoncer: annoncer };
})();
