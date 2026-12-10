/* Atelier lecteur (Tomes 4, 5 et suivants ; config par tome dans config.js) — brouillons gardés sur l'appareil (IndexedDB, repli localStorage).
 * Architecture « Zero-Knowledge » : aucun envoi réseau, aucun compte. Le texte de l'utilisateur n'est jamais injecté en HTML (textContent seulement). */
(function () {
  'use strict';
  var DB = 'alphabette-tome4-atelier', ST = 'brouillons', LS = 'ab-t4-brouillons', LSC = 'ab-t4-courant', APP = 'alphabette-tome4-atelier';
  var $ = function (id) { return document.getElementById(id); };
  var TOME = String((document.body && document.body.getAttribute('data-tome')) || '4');
  var CFG = (window.ATELIER_TOMES || {})[TOME] || (window.ATELIER_TOMES || {})['4'];
  var PORTES = CFG.portes, NB = PORTES.length - 1;
  var etat = { idb: null, liste: [], cur: null, chap: 0, minuteur: null, sale: false, armes: {} };

  // ---------------------------------------------------------------- stockage
  function ouvrirIDB() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error('IndexedDB absent'));
      var q; try { q = indexedDB.open(DB, 1); } catch (e) { return rej(e); }
      q.onupgradeneeded = function () { q.result.createObjectStore(ST, { keyPath: 'id' }); };
      q.onsuccess = function () { res(q.result); };
      q.onerror = function () { rej(q.error); };
      q.onblocked = function () { rej(new Error('bloqué')); };
    });
  }
  function req(r) { return new Promise(function (res, rej) { r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); }
  function lsLire() { try { var v = JSON.parse(localStorage.getItem(LS) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function lsEcrire(l) { try { localStorage.setItem(LS, JSON.stringify(l)); return true; } catch (e) { return false; } }
  var S = {
    tout: function () { return etat.idb ? req(etat.idb.transaction(ST, 'readonly').objectStore(ST).getAll()) : Promise.resolve(lsLire()); },
    ecrire: function (b) {
      if (etat.idb) return req(etat.idb.transaction(ST, 'readwrite').objectStore(ST).put(b));
      var l = lsLire(), i = l.findIndex(function (x) { return x.id === b.id; });
      if (i >= 0) l[i] = b; else l.push(b);
      return lsEcrire(l) ? Promise.resolve() : Promise.reject(new Error('stockage plein'));
    },
    suppr: function (id) {
      if (etat.idb) return req(etat.idb.transaction(ST, 'readwrite').objectStore(ST).delete(id));
      return Promise.resolve(lsEcrire(lsLire().filter(function (x) { return x.id !== id; })));
    },
    vider: function () {
      if (etat.idb) return req(etat.idb.transaction(ST, 'readwrite').objectStore(ST).clear());
      try { localStorage.removeItem(LS); } catch (e) { /* rien */ }
      return Promise.resolve();
    }
  };

  // ---------------------------------------------------------------- données
  function uid() { return 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function nouveau() { return { tome: TOME, id: uid(), cree: new Date().toISOString(), maj: new Date().toISOString(), porte: null, porteNom: '', idee: '', titre: '', ambiance: '', carnet: '', objectif: 0, chapitres: [{ titre: '', texte: '' }] }; }
  function s(v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; }
  function propre(b) {
    var c = Array.isArray(b.chapitres) ? b.chapitres.slice(0, 200).map(function (x) { return { titre: s(x && x.titre, 200), texte: s(x && x.texte, 300000) }; }) : [];
    if (!c.length) c = [{ titre: '', texte: '' }];
    var p = parseInt(b.porte, 10);
    return { tome: s(b.tome, 10) || '4', id: s(b.id, 40) || uid(), cree: s(b.cree, 40) || new Date().toISOString(), maj: s(b.maj, 40) || new Date().toISOString(),
      porte: p >= 1 && p <= NB ? p : null, porteNom: s(b.porteNom, 200), idee: s(b.idee, 20000), titre: s(b.titre, 200), ambiance: s(b.ambiance, 200), carnet: s(b.carnet, 20000), objectif: Math.max(0, Math.min(200000, parseInt(b.objectif, 10) || 0)), chapitres: c };
  }
  function mots(b) { var n = 0; b.chapitres.forEach(function (c) { var t = c.texte.trim(); if (t) n += t.split(/\s+/).length; }); return n; }
  function heure(iso) { try { return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }); } catch (e) { return ''; } }
  function statut(t) { $('statut').textContent = t; }

  // ---------------------------------------------------------------- enregistrement automatique
  function programmer() { majBilan(); etat.sale = true; statut('Modification en cours…'); clearTimeout(etat.minuteur); etat.minuteur = setTimeout(sauver, 600); }
  function sauver() {
    clearTimeout(etat.minuteur);
    if (!etat.cur || !etat.sale) return Promise.resolve();
    etat.cur.maj = new Date().toISOString(); etat.sale = false;
    var copie = propre(etat.cur);
    return S.ecrire(copie).then(function () {
      var i = etat.liste.findIndex(function (x) { return x.id === copie.id; });
      if (i >= 0) etat.liste[i] = copie; else etat.liste.push(copie);
      statut('Enregistré sur cet appareil à ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + ' · ' + mots(copie) + ' mots');
      dessinerListe(); majBilan();
    }, function () { etat.sale = true; statut('Enregistrement impossible (stockage du navigateur plein ou bloqué) : exportez votre texte ci-dessous.'); });
  }

  // ---------------------------------------------------------------- interface
  function el(tag, attrs, texte) { var e = document.createElement(tag); if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (texte != null) e.textContent = texte; return e; }
  function dessinerListe() {
    var ul = $('liste'); ul.textContent = '';
    $('reprendre').hidden = !etat.liste.length;
    etat.liste.slice().sort(function (a, b) { return a.maj < b.maj ? 1 : -1; }).forEach(function (b) {
      var li = el('li'); if (etat.cur && etat.cur.id === b.id) li.setAttribute('aria-current', 'true');
      var m = el('div', { 'class': 'meta' }); m.appendChild(el('strong', null, b.titre || 'Sans titre'));
      m.appendChild(el('small', null, (b.porte ? 'Porte ' + b.porte + ' · ' : '') + mots(b) + ' mots · ' + heure(b.maj)));
      var o = el('button', { 'class': 'btn', type: 'button' }, 'Continuer');
      o.addEventListener('click', function () { ouvrir(b.id); });
      li.appendChild(m); li.appendChild(o); ul.appendChild(li);
    });
  }

  function dessinerGuide() {
    var g = $('guide-porte'); g.textContent = '';
    var n = etat.cur && etat.cur.porte; var p = n && PORTES[n];
    if (!p) { g.hidden = true; return; }
    g.hidden = false;
    g.appendChild(el('summary', null, 'Ma porte : ' + p.titre));
    g.appendChild(el('p', null, p.resume));
    var ul = el('ul'); p.pistes.forEach(function (t) { ul.appendChild(el('li', null, t)); }); g.appendChild(ul);
    if (p.lien) g.appendChild(el('a', { 'class': 'btn sec', href: p.lien.href }, p.lien.texte));
  }
  function dessinerCartes() {
    var z = $('cartes-portes'); z.textContent = '';
    for (var i = 1; i <= NB; i++) (function (n) {
      var p = PORTES[n], c = el('button', { type: 'button', 'class': 'at-porte' });
      c.appendChild(el('span', { 'class': 'at-num' }, 'Porte ' + n));
      c.appendChild(el('strong', null, p.titre));
      c.appendChild(el('span', { 'class': 'at-res' }, p.resume));
      c.appendChild(el('span', { 'class': 'at-go' }, 'Écrire cette suite →'));
      c.addEventListener('click', function () { commencer(n); });
      z.appendChild(c);
    })(i);
  }
  function commencer(n) {
    sauver().then(function () {
      var p = PORTES[n];
      etat.cur = nouveau(); etat.chap = 0;
      etat.cur.porte = n; etat.cur.porteNom = p.titre;
      etat.cur.chapitres = p.chapitres.map(function (t) { return { titre: t, texte: '' }; });
      etat.sale = true; afficher(); sauver(); window.scrollTo(0, 0);
    });
  }
  /* Passage vers Atelier Livre (même site) : le brouillon est déposé sur l'appareil, jamais envoyé. */
  function faireLivre() {
    var b = etat.cur;
    if (!mots(b)) { statut('Écrivez d’abord quelques lignes, puis créez votre livre.'); $('cx' + etat.chap).focus(); return; }
    sauver().then(function () {
      var p = b.porte && PORTES[b.porte];
      try {
        localStorage.setItem('ab_vers_atelier_livre', JSON.stringify({ brouillon: b.id, tome: TOME, porte: b.porteNom || (p ? p.titre : ''), titre: b.titre,
          idee: [b.idee, b.carnet].filter(function (x) { return x.trim(); }).join('\n\n'), ambiance: b.ambiance, chapitres: b.chapitres }));
      } catch (e) { statut('Le navigateur manque de place : téléchargez votre texte (.txt), il reste intact ici.'); return; }
      window.location.href = '/apps/atelierlivre/';
    });
  }
  function dessinerPortes() {
    var g = $('portes'); g.textContent = '';
    for (var i = 1; i <= NB; i++) (function (n) {
      var b = el('button', { type: 'button', role: 'radio', 'aria-checked': etat.cur && etat.cur.porte === n ? 'true' : 'false' }, 'Porte ' + n);
      b.addEventListener('click', function () { etat.cur.porte = etat.cur.porte === n ? null : n; dessinerPortes(); dessinerGuide(); programmer(); });
      g.appendChild(b);
    })(i);
  }
  function dessinerOnglets() {
    var g = $('onglets-chap'); g.textContent = '';
    etat.cur.chapitres.forEach(function (c, i) {
      var b = el('button', { type: 'button', 'aria-pressed': i === etat.chap ? 'true' : 'false', 'aria-label': 'Chapitre ' + (i + 1) + (c.titre ? ' : ' + c.titre : '') }, String(i + 1));
      b.addEventListener('click', function () { etat.chap = i; dessinerChapitres(); });
      g.appendChild(b);
    });
    var plus = el('button', { type: 'button', id: 'ajout-chap' }, '+ Chapitre');
    plus.addEventListener('click', function () { etat.cur.chapitres.push({ titre: '', texte: '' }); etat.chap = etat.cur.chapitres.length - 1; dessinerChapitres(); programmer(); $('ct' + etat.chap).focus(); });
    g.appendChild(plus);
  }
  function dessinerChapitres() {
    var z = $('chapitres'); z.textContent = '';
    etat.chap = Math.max(0, Math.min(etat.chap, etat.cur.chapitres.length - 1));
    dessinerOnglets();
    [etat.cur.chapitres[etat.chap]].forEach(function (c) {
      var i = etat.chap;
      var bloc = el('div', { 'class': 'chap-bloc' });
      var lt = el('label', { 'for': 'ct' + i }, 'Chapitre ' + (i + 1) + ' — titre');
      var it = el('input', { type: 'text', id: 'ct' + i, maxlength: '200', autocomplete: 'off' }); it.value = c.titre;
      it.addEventListener('input', function () { c.titre = it.value; programmer(); });
      var lx = el('label', { 'for': 'cx' + i }, 'Mon texte');
      var tx = el('textarea', { id: 'cx' + i, maxlength: '300000', 'class': 'at-texte', placeholder: 'Commencez par une phrase, même imparfaite…' }); tx.value = c.texte;
      tx.addEventListener('input', function () { c.texte = tx.value; programmer(); });
      var r = el('div', { 'class': 'rang' });
      if (etat.cur.chapitres.length > 1) {
        var sp = el('button', { 'class': 'btn sec danger', type: 'button' }, 'Supprimer ce chapitre');
        sp.addEventListener('click', function () { confirmer(sp, 'cc' + i, 'Oui, supprimer ce chapitre', 'Supprimer ce chapitre', function () { etat.cur.chapitres.splice(i, 1); etat.chap = Math.max(0, i - 1); dessinerChapitres(); programmer(); }); });
        r.appendChild(sp);
      }
      bloc.appendChild(lt); bloc.appendChild(it); bloc.appendChild(lx); bloc.appendChild(tx);
      if (window.AideEcriture) bloc.appendChild(window.AideEcriture.panneau({
        c: c, i: i, portes: PORTES, cfg: CFG, brouillon: function () { return etat.cur; },
        inserer: function (t) { c.texte = (c.texte + t).slice(0, 300000); tx.value = c.texte; programmer(); },
        statut: statut, copier: copierTexte
      }));
      bloc.appendChild(r); z.appendChild(bloc);
    });
  }
  /* Confirmation en deux temps, sans boîte de dialogue du navigateur. */
  function confirmer(bouton, cle, texteOui, texteNon, action) {
    if (etat.armes[cle]) { clearTimeout(etat.armes[cle]); delete etat.armes[cle]; bouton.textContent = texteNon; action(); return; }
    bouton.textContent = texteOui;
    etat.armes[cle] = setTimeout(function () { delete etat.armes[cle]; bouton.textContent = texteNon; }, 5000);
  }
  function afficher() {
    $('editeur').hidden = !etat.cur;
    $('accueil-atelier').hidden = !!etat.cur;
    $('et-1')[etat.cur ? 'removeAttribute' : 'setAttribute']('aria-current', 'step');
    $('et-2')[etat.cur ? 'setAttribute' : 'removeAttribute']('aria-current', 'step');
    if (!etat.cur) { dessinerListe(); return; }
    try { localStorage.setItem(LSC, etat.cur.id); } catch (e) { /* rien */ }
    $('porte-nom').value = etat.cur.porteNom; $('idee').value = etat.cur.idee; $('titre').value = etat.cur.titre; $('ambiance').value = etat.cur.ambiance; $('carnet').value = etat.cur.carnet; $('objectif').value = etat.cur.objectif || '';
    dessinerPortes(); dessinerGuide(); dessinerChapitres(); dessinerListe(); majCourriel(); majBilan();
    statut(etat.cur.maj ? 'Dernier enregistrement : ' + heure(etat.cur.maj) : '');
  }
  function ouvrir(id) {
    sauver().then(function () {
      var b = etat.liste.find(function (x) { return x.id === id; }); if (!b) return;
      etat.cur = propre(b); etat.chap = 0; try { localStorage.setItem(LSC, id); } catch (e) { /* rien */ }
      afficher(); window.scrollTo(0, 0);
    });
  }

  // ---------------------------------------------------------------- export
  function texteBrut(md) {
    var b = etat.cur, t = [], T = b.titre || CFG.mon;
    t.push(md ? '# ' + T : T);
    t.push('Écrit à partir du Cycle du Caillou Bleu — ' + CFG.origine + ', ' + (b.porte ? 'porte ' + b.porte : 'porte non précisée') + (b.porteNom ? ' : ' + b.porteNom : ''));
    if (b.ambiance) t.push('Ambiance : ' + b.ambiance);
    if (b.idee.trim()) t.push((md ? '## ' : '') + 'Réflexions de départ\n' + b.idee.trim());
    b.chapitres.forEach(function (c, i) { t.push((md ? '## ' : '== ') + (c.titre || 'Chapitre ' + (i + 1)) + (md ? '' : ' ==') + '\n' + c.texte.trim()); });
    return t.join('\n\n') + '\n';
  }
  function copierTexte(t, ok) {
    var fin = function (bon) { statut(bon ? ok : 'Copie impossible : sélectionnez et copiez le texte vous-même.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { fin(true); }, function () { fin(false); });
    else fin(false);
  }
  var bilan = null;
  function motsTotal() { return etat.cur ? mots(etat.cur) : 0; }
  function majBilan() { if (bilan) bilan.maj(etat.cur ? etat.cur.objectif : 0); }
  function slug(t) { return (t || 'mon-tome-4').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'mon-tome-4'; }
  function telecharger(nom, contenu, type) {
    var u = URL.createObjectURL(new Blob([contenu], { type: type + ';charset=utf-8' }));
    var a = el('a', { href: u, download: nom }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000);
  }
  function majCourriel() {
    var b = etat.cur; if (!b) return;
    var sujet = CFG.mon + ' : ' + (b.titre || 'sans titre') + (b.porte ? ' (porte ' + b.porte + ')' : '');
    var corps = 'Bonjour Valentin,\n\nJ’ai écrit « ' + CFG.mon + ' » à partir de la porte ' + (b.porte || '…') + ' (' + CFG.origine + '). Je joins le fichier exporté depuis l’atelier (ou je colle le texte ci-dessous).\n\n';
    $('courriel').setAttribute('href', 'mailto:contact@alphabette.fr?subject=' + encodeURIComponent(sujet) + '&body=' + encodeURIComponent(corps));
  }

  // ---------------------------------------------------------------- initialisation
  function lier(id, champ, max) { $(id).addEventListener('input', function () { etat.cur[champ] = $(id).value.slice(0, max); programmer(); if (champ === 'titre') majCourriel(); }); }
  function habiller() {
    var m = function (id, t) { var e = $(id); if (e) e.textContent = t; };
    document.title = CFG.titre + ' · Le Cycle du Caillou Bleu';
    m('h-titre', CFG.titre);
    var intro = $('intro');
    if (intro) {
      intro.textContent = '';
      CFG.intro.split('Valentin Richaud').forEach(function (t, i) {
        if (i) intro.appendChild(el('span', { 'class': 'vr' }, 'Valentin\u00a0Richaud'));
        intro.appendChild(document.createTextNode(t));
      });
    }
    var r = $('retour'); if (r) { r.textContent = CFG.retourTexte; r.setAttribute('href', CFG.retourHref); }
  }
  function demarrer() {
    habiller();
    lier('porte-nom', 'porteNom', 200); lier('idee', 'idee', 20000); lier('titre', 'titre', 200); lier('ambiance', 'ambiance', 200); lier('carnet', 'carnet', 20000);
    $('objectif').addEventListener('input', function () { etat.cur.objectif = Math.max(0, Math.min(200000, parseInt($('objectif').value, 10) || 0)); programmer(); });
    if (window.AideEcriture) bilan = window.AideEcriture.global($('aide-globale'), { mots: motsTotal, statut: statut });
    dessinerCartes();
    $('faire-livre').addEventListener('click', faireLivre);
    $('autres').addEventListener('click', function () {
      sauver().then(function () { etat.cur = null; try { localStorage.removeItem(LSC); } catch (e) { /* rien */ } afficher(); window.scrollTo(0, 0); });
    });
    $('ex-txt').addEventListener('click', function () { sauver(); telecharger(slug(etat.cur.titre) + '.txt', texteBrut(false), 'text/plain'); });
    $('ex-md').addEventListener('click', function () { sauver(); telecharger(slug(etat.cur.titre) + '.md', texteBrut(true), 'text/markdown'); });
    $('ex-json').addEventListener('click', function () { sauver(); telecharger('sauvegarde-atelier-tome4.json', JSON.stringify({ app: APP, version: 1, exporte: new Date().toISOString(), brouillons: etat.liste }, null, 1), 'application/json'); });
    $('copier').addEventListener('click', function () {
      var t = texteBrut(false);
      var fin = function (ok) { statut(ok ? 'Texte copié. Vous pouvez le coller dans un courriel.' : 'Copie impossible : utilisez « Télécharger ».'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { fin(true); }, function () { fin(false); });
      else fin(false);
    });
    $('import').addEventListener('change', function () {
      var f = $('import').files[0]; if (!f) return;
      if (f.size > 20 * 1024 * 1024) { statut('Fichier trop volumineux.'); return; }
      var r = new FileReader();
      r.onload = function () {
        var d; try { d = JSON.parse(String(r.result)); } catch (e) { statut('Ce fichier n’est pas une sauvegarde valide.'); return; }
        if (!d || d.app !== APP || !Array.isArray(d.brouillons)) { statut('Ce fichier ne vient pas de cet atelier.'); return; }
        var ajoutes = 0, suite = Promise.resolve();
        d.brouillons.slice(0, 200).forEach(function (x) { suite = suite.then(function () { var b = propre(x || {}); if (etat.liste.some(function (y) { return y.id === b.id; })) b.id = uid(); return S.ecrire(b).then(function () { if (b.tome === TOME) { etat.liste.push(b); ajoutes++; } }); }); });
        suite.then(function () { dessinerListe(); statut(ajoutes + ' brouillon(s) repris depuis la sauvegarde.'); $('import').value = ''; });
      };
      r.readAsText(f);
    });
    $('suppr').addEventListener('click', function () {
      confirmer($('suppr'), 'sb', 'Oui, supprimer ce brouillon', 'Supprimer ce brouillon', function () {
        var id = etat.cur.id; etat.sale = false; clearTimeout(etat.minuteur);
        S.suppr(id).then(function () { etat.liste = etat.liste.filter(function (x) { return x.id !== id; }); etat.cur = null; afficher(); statut('Brouillon supprimé de cet appareil.'); });
      });
    });
    $('tout-suppr').addEventListener('click', function () {
      confirmer($('tout-suppr'), 'st', 'Oui, tout effacer', 'Effacer tous mes brouillons de cet atelier', function () {
        etat.sale = false; clearTimeout(etat.minuteur);
        Promise.all(etat.liste.map(function (x) { return S.suppr(x.id); })).then(function () { etat.liste = []; etat.cur = null; try { localStorage.removeItem(LSC); } catch (e) { /* rien */ } afficher(); });
      });
    });
    window.addEventListener('pagehide', function () { sauver(); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') sauver(); });
    S.tout().then(function (l) {
      etat.liste = l.map(propre).filter(function (x) { return x.tome === TOME; });
      var id = null; try { id = localStorage.getItem(LSC); } catch (e) { /* rien */ }
      var b = etat.liste.find(function (x) { return x.id === id; });
      etat.cur = b ? propre(b) : null;
      afficher();
    });
  }
  ouvrirIDB().then(function (db) { etat.idb = db; }, function () { etat.idb = null; }).then(function () {
    // reprise d'éventuels brouillons mis de côté dans localStorage quand IndexedDB n'était pas disponible
    var anciens = etat.idb ? lsLire() : [];
    if (!anciens.length) return;
    return Promise.all(anciens.map(function (x) { return S.ecrire(propre(x)); })).then(function () { try { localStorage.removeItem(LS); } catch (e) { /* rien */ } });
  }).then(demarrer, demarrer);
})();
