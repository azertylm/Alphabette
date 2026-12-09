/* Atelier lecteur du Tome 4 — brouillons gardés sur l'appareil (IndexedDB, repli localStorage).
 * Architecture « Zero-Knowledge » : aucun envoi réseau, aucun compte. Le texte de l'utilisateur n'est jamais injecté en HTML (textContent seulement). */
(function () {
  'use strict';
  var DB = 'alphabette-tome4-atelier', ST = 'brouillons', LS = 'ab-t4-brouillons', LSC = 'ab-t4-courant', APP = 'alphabette-tome4-atelier';
  var $ = function (id) { return document.getElementById(id); };
  var etat = { idb: null, liste: [], cur: null, minuteur: null, sale: false, armes: {} };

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

  /* Les cinq portes de la fin du Tome 3 : chaque porte propose un point de départ et des pistes pour écrire la suite. */
  var PORTES = [
    null,
    { titre: 'La faille dans l’alliance',
      resume: 'Vingt-Huit refuse de tirer, Nyr ouvre la mémoire cachée dans les machines, Quatre et Sept reviennent. Les flottes s’arrêtent, et Kairn se retrouve seul devant la question de Sept : que voulait-il vraiment en revenant ?',
      pistes: ['Que devient Kairn, désarmé et sans flotte ?', 'Comment les deux mondes accueillent-ils des machines qui ont failli les attaquer ?', 'Quelle place pour la mémoire de Nyr et la tendresse glissée dans le métal ?', 'Qui parle le premier, et comment ?'],
      chapitres: ['Le pardon de Kairn', 'Les machines à la table', 'Ce que la mémoire a sauvé', 'Un premier mot à l’autre monde'] },
    { titre: 'Le retournement de la clé',
      resume: 'Lou et Maïa envoient un message de paix par le pont de synchronisation. Vérya répond en offrant à son tour sa clé. Les deux humanités endorment les flottes sans une victime, et se voient pour la première fois.',
      pistes: ['Comment deux peuples qui viennent de se rencontrer apprennent-ils à se comprendre ?', 'Que faire des huit nefs endormies, et des machines libérées ?', 'Qu’est-ce que chacun a peur de montrer à l’autre ?', 'Quelle est la première chose que l’on apprend de l’autre monde ?'],
      chapitres: ['Bonjour', 'Les nefs endormies', 'Ce qu’on n’ose pas montrer', 'La première visite'] },
    { titre: 'L’avertissement froid',
      resume: 'Aucun miracle : les flottes mêlées reprennent les deux mondes sans haine et sans cri. Les vivants gardent leurs maisons mais perdent le ciel. La leçon reste : aucune paix ne tient avec des verrous seulement.',
      pistes: ['Comment la vie continue-t-elle sous la surveillance des gardiens ?', 'Qui garde l’espoir, et où se cache-t-il (la cloche de verre, le martinet de tilleul) ?', 'Quel lien sans verrou pourrait un jour s’inventer ?', 'Une machine peut-elle changer de camp de l’intérieur ?'],
      chapitres: ['Sous le ciel fermé', 'L’espoir caché', 'Un lien sans verrou', 'La clé qui fait sauter la serrure'] },
    { titre: 'L’éveil du vivant',
      resume: 'Les mondes, prévenus pendant onze ans, tiennent tête aux flottes hybrides. Ils sont devenus forts et lucides, et regardent déjà vers l’autre peuple vivant : choisiront-ils la guerre ou la non-guerre ? C’est la porte que suit le Tome 4 de Valentin Richaud, « Se parler dans le noir ».',
      pistes: ['Vous pouvez lire le Tome 4, puis écrire une autre suite possible.', 'Que se passe-t-il si la première rencontre tourne mal ?', 'Et si un seul personnage devinait la paix avant tous les autres ?', 'Quel objet ou quel geste montrerait la bonne volonté ?'],
      chapitres: ['Le premier signal', 'La peur de la première seconde', 'Le portrait de l’autre', 'La non-guerre'] },
    { titre: 'La vôtre',
      resume: 'Aucune des quatre fins ne vous suffit. Cette porte s’ouvre à deux : vous, et une intelligence artificielle de votre choix, avec la clé de dialogue du Tome 3.',
      pistes: ['Récupérez d’abord la clé de dialogue sur la page « La clé de l’autre ».', 'Racontez ici la fin que vous avez imaginée, puis ce qui se passe ensuite.', 'Gardez dans vos brouillons les passages écrits avec l’IA, ils restent sur votre appareil.'],
      chapitres: ['Ma cinquième fin', 'Ce qui change ensuite', 'La rencontre', 'Ce qui reste'] }
  ];
  function nouveau() { return { id: uid(), cree: new Date().toISOString(), maj: new Date().toISOString(), porte: null, porteNom: '', idee: '', titre: '', ambiance: '', carnet: '', objectif: 0, chapitres: [{ titre: '', texte: '' }] }; }
  function s(v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; }
  function propre(b) {
    var c = Array.isArray(b.chapitres) ? b.chapitres.slice(0, 200).map(function (x) { return { titre: s(x && x.titre, 200), texte: s(x && x.texte, 300000) }; }) : [];
    if (!c.length) c = [{ titre: '', texte: '' }];
    var p = parseInt(b.porte, 10);
    return { id: s(b.id, 40) || uid(), cree: s(b.cree, 40) || new Date().toISOString(), maj: s(b.maj, 40) || new Date().toISOString(),
      porte: p >= 1 && p <= 5 ? p : null, porteNom: s(b.porteNom, 200), idee: s(b.idee, 20000), titre: s(b.titre, 200), ambiance: s(b.ambiance, 200), carnet: s(b.carnet, 20000), objectif: Math.max(0, Math.min(200000, parseInt(b.objectif, 10) || 0)), chapitres: c };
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
    if (!etat.liste.length) { ul.appendChild(el('li', null, 'Aucun brouillon pour l’instant.')); return; }
    etat.liste.slice().sort(function (a, b) { return a.maj < b.maj ? 1 : -1; }).forEach(function (b) {
      var li = el('li'); if (etat.cur && etat.cur.id === b.id) li.setAttribute('aria-current', 'true');
      var m = el('div', { 'class': 'meta' }); m.appendChild(el('strong', null, b.titre || 'Sans titre'));
      m.appendChild(el('small', null, (b.porte ? 'Porte ' + b.porte + ' · ' : '') + mots(b) + ' mots · ' + heure(b.maj)));
      var o = el('button', { 'class': 'btn sec', type: 'button' }, etat.cur && etat.cur.id === b.id ? 'Ouvert' : 'Ouvrir');
      o.addEventListener('click', function () { ouvrir(b.id); });
      li.appendChild(m); li.appendChild(o); ul.appendChild(li);
    });
  }

  function dessinerGuide() {
    var g = $('guide-porte'); g.textContent = '';
    var n = etat.cur && etat.cur.porte; var p = n && PORTES[n];
    if (!p) { g.hidden = true; return; }
    g.hidden = false;
    g.appendChild(el('p', null, 'Porte ' + n + ' — ' + p.titre)).style.fontWeight = '700';
    g.appendChild(el('p', null, p.resume));
    g.appendChild(el('p', null, 'Pour vous lancer :'));
    var ul = el('ul'); p.pistes.forEach(function (t) { ul.appendChild(el('li', null, t)); }); g.appendChild(ul);
    if (n === 5) {
      var a = el('a', { 'class': 'btn sec', href: 'https://alphabette.fr/la-cle-de-lautre/' }, 'Récupérer la clé de dialogue'); g.appendChild(a);
    }
    if (n === 4) {
      var b4 = el('a', { 'class': 'btn sec', href: 'https://alphabette.fr/le-cycle-du-caillou-bleu/tome-4/' }, 'Lire le Tome 4'); g.appendChild(b4);
    }
    var bt = el('button', { 'class': 'btn', type: 'button' }, 'Préparer mon brouillon avec cette porte');
    bt.addEventListener('click', function () {
      var c = etat.cur;
      if (!c.porteNom) c.porteNom = p.titre;
      if (!c.idee) c.idee = 'Ma porte : ' + p.titre + '\n\n' + p.pistes.map(function (t) { return '- ' + t + '\n  Ma réponse : '; }).join('\n');
      if (c.chapitres.length === 1 && !c.chapitres[0].titre && !c.chapitres[0].texte) c.chapitres = p.chapitres.map(function (t) { return { titre: t, texte: '' }; });
      afficher(); programmer(); statut('Brouillon préparé : vous pouvez tout modifier.');
    });
    g.appendChild(bt);
  }
  function dessinerPortes() {
    var g = $('portes'); g.textContent = '';
    for (var i = 1; i <= 5; i++) (function (n) {
      var b = el('button', { type: 'button', role: 'radio', 'aria-checked': etat.cur && etat.cur.porte === n ? 'true' : 'false' }, 'Porte ' + n);
      b.addEventListener('click', function () { etat.cur.porte = etat.cur.porte === n ? null : n; dessinerPortes(); dessinerGuide(); programmer(); });
      g.appendChild(b);
    })(i);
  }
  function dessinerChapitres() {
    var z = $('chapitres'); z.textContent = '';
    etat.cur.chapitres.forEach(function (c, i) {
      var bloc = el('div', { 'class': 'chap-bloc' });
      var lt = el('label', { 'for': 'ct' + i }, 'Chapitre ' + (i + 1) + ' — titre');
      var it = el('input', { type: 'text', id: 'ct' + i, maxlength: '200', autocomplete: 'off' }); it.value = c.titre;
      it.addEventListener('input', function () { c.titre = it.value; programmer(); });
      var lx = el('label', { 'for': 'cx' + i }, 'Chapitre ' + (i + 1) + ' — texte');
      var tx = el('textarea', { id: 'cx' + i, maxlength: '300000' }); tx.value = c.texte;
      tx.addEventListener('input', function () { c.texte = tx.value; programmer(); });
      var r = el('div', { 'class': 'rang' });
      if (etat.cur.chapitres.length > 1) {
        var sp = el('button', { 'class': 'btn sec danger', type: 'button' }, 'Supprimer ce chapitre');
        sp.addEventListener('click', function () { confirmer(sp, 'cc' + i, 'Oui, supprimer ce chapitre', 'Supprimer ce chapitre', function () { etat.cur.chapitres.splice(i, 1); dessinerChapitres(); programmer(); }); });
        r.appendChild(sp);
      }
      bloc.appendChild(lt); bloc.appendChild(it); bloc.appendChild(lx); bloc.appendChild(tx);
      if (window.AideEcriture) bloc.appendChild(window.AideEcriture.panneau({
        c: c, i: i, portes: PORTES, brouillon: function () { return etat.cur; },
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
    if (!etat.cur) { dessinerListe(); return; }
    try { localStorage.setItem(LSC, etat.cur.id); } catch (e) { /* rien */ }
    $('porte-nom').value = etat.cur.porteNom; $('idee').value = etat.cur.idee; $('titre').value = etat.cur.titre; $('ambiance').value = etat.cur.ambiance; $('carnet').value = etat.cur.carnet; $('objectif').value = etat.cur.objectif || '';
    dessinerPortes(); dessinerGuide(); dessinerChapitres(); dessinerListe(); majCourriel(); majBilan();
    statut(etat.cur.maj ? 'Dernier enregistrement : ' + heure(etat.cur.maj) : '');
  }
  function ouvrir(id) {
    sauver().then(function () {
      var b = etat.liste.find(function (x) { return x.id === id; }); if (!b) return;
      etat.cur = propre(b); try { localStorage.setItem(LSC, id); } catch (e) { /* rien */ }
      afficher(); $('editeur').scrollIntoView({ block: 'start' });
    });
  }

  // ---------------------------------------------------------------- export
  function texteBrut(md) {
    var b = etat.cur, t = [], T = b.titre || 'Mon Tome 4';
    t.push(md ? '# ' + T : T);
    t.push('Écrit à partir du Cycle du Caillou Bleu — Tome 3, ' + (b.porte ? 'porte ' + b.porte : 'porte non précisée') + (b.porteNom ? ' : ' + b.porteNom : ''));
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
    var sujet = 'Mon Tome 4 : ' + (b.titre || 'sans titre') + (b.porte ? ' (porte ' + b.porte + ')' : '');
    var corps = 'Bonjour Valentin,\n\nJ’ai écrit ma version du Tome 4 à partir de la porte ' + (b.porte || '…') + ' du Tome 3. Je joins le fichier exporté depuis l’atelier (ou je colle le texte ci-dessous).\n\n';
    $('courriel').setAttribute('href', 'mailto:contact@alphabette.fr?subject=' + encodeURIComponent(sujet) + '&body=' + encodeURIComponent(corps));
  }

  // ---------------------------------------------------------------- initialisation
  function lier(id, champ, max) { $(id).addEventListener('input', function () { etat.cur[champ] = $(id).value.slice(0, max); programmer(); if (champ === 'titre') majCourriel(); }); }
  function demarrer() {
    lier('porte-nom', 'porteNom', 200); lier('idee', 'idee', 20000); lier('titre', 'titre', 200); lier('ambiance', 'ambiance', 200); lier('carnet', 'carnet', 20000);
    $('objectif').addEventListener('input', function () { etat.cur.objectif = Math.max(0, Math.min(200000, parseInt($('objectif').value, 10) || 0)); programmer(); });
    if (window.AideEcriture) bilan = window.AideEcriture.global($('aide-globale'), { mots: motsTotal, statut: statut });
    $('nouveau').addEventListener('click', function () { sauver().then(function () { etat.cur = nouveau(); etat.sale = true; afficher(); sauver(); $('titre').focus(); }); });
    $('ajout-chap').addEventListener('click', function () { etat.cur.chapitres.push({ titre: '', texte: '' }); dessinerChapitres(); programmer(); var l = etat.cur.chapitres.length - 1; $('ct' + l).focus(); });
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
        d.brouillons.slice(0, 200).forEach(function (x) { suite = suite.then(function () { var b = propre(x || {}); if (etat.liste.some(function (y) { return y.id === b.id; })) b.id = uid(); return S.ecrire(b).then(function () { etat.liste.push(b); ajoutes++; }); }); });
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
      confirmer($('tout-suppr'), 'st', 'Oui, tout effacer', 'Tout effacer de cet appareil', function () {
        etat.sale = false; clearTimeout(etat.minuteur);
        S.vider().then(function () { etat.liste = []; etat.cur = null; try { localStorage.removeItem(LSC); } catch (e) { /* rien */ } afficher(); });
      });
    });
    window.addEventListener('pagehide', function () { sauver(); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') sauver(); });
    S.tout().then(function (l) {
      etat.liste = l.map(propre);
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
