/* CapSerein — tout reste dans ce navigateur (localStorage). */
(function () {
  'use strict';
  var D = window.CAPSEREIN;
  var CLE_DONNEES = 'capserein.v1';
  var CLE_IA = 'capserein.cle';
  var CLE_MODELE = 'capserein.modele';
  var MODELE_DEFAUT = 'mistralai/mistral-small-2603';
  var $ = function (id) { return document.getElementById(id); };

  // ---------------------------------------------------------------- Thème jour / nuit (suit la barre Alphabette)
  var racine = document.documentElement;
  function suivreTheme() {
    var t = racine.getAttribute('data-ab-theme');
    if (t !== 'jour' && t !== 'nuit') t = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'nuit' : 'jour';
    racine.setAttribute('data-theme', t);
  }
  suivreTheme();
  new MutationObserver(suivreTheme).observe(racine, { attributes: true, attributeFilter: ['data-ab-theme'] });

  // ---------------------------------------------------------------- Mémoire locale
  function vide() {
    return { jours: {}, meteo: {}, effort: 20, pause: 5, chrono: null, plans: {}, reperes: [], coupures: [], proches: [], journal: [], brouillon: { fait: '', appris: '' }, reussites: {}, compas: [5, 5, 5, 5, 5], histo: {} };
  }
  function objet(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function texte(v, max) { return typeof v === 'string' ? v.slice(0, max || 600) : ''; }
  function liste(v, n, f) { return Array.isArray(v) ? v.slice(0, n).map(f) : []; }
  function dates(v, f) {
    var s = {};
    if (objet(v)) Object.keys(v).filter(function (k) { return /^\d{4}-\d{2}(-\d{2})?$/.test(k); }).sort().slice(-60).forEach(function (k) { s[k] = f(v[k]); });
    return s;
  }
  function borne(v) { v = Number(v); return v >= 0 && v <= 10 ? Math.round(v) : 5; }
  /** Remet des données lues (mémoire ou fichier) dans la forme attendue. */
  function assainir(x) {
    var e = vide();
    if (!objet(x)) return e;
    e.jours = dates(x.jours, function (j) {
      j = objet(j) ? j : {};
      return { essentiels: liste(j.essentiels, 3, function (a) { return { t: texte(a && a.t, 120), ok: !!(a && a.ok) }; }), non: liste(j.non, 3, function (t) { return texte(t, 120); }) };
    });
    e.meteo = dates(x.meteo, function (n) { return n === 1 || n === 2 || n === 3 ? n : 0; });
    e.effort = x.effort === 30 ? 30 : 20;
    e.pause = x.pause === 10 ? 10 : 5;
    if (objet(x.chrono) && (x.chrono.phase === 'effort' || x.chrono.phase === 'pause') && isFinite(x.chrono.fin)) e.chrono = { phase: x.chrono.phase, fin: Number(x.chrono.fin), idee: texte(x.chrono.idee) };
    D.DOMAINES.forEach(function (n) { var p = objet(x.plans) && x.plans[n]; if (p) e.plans[n] = { a: texte(p.a, 200), b: texte(p.b, 200) }; });
    e.reperes = liste(x.reperes, 8, function (r) { return { n: texte(r && r.n, 40), v: texte(r && r.v, 80) }; });
    e.coupures = liste(x.coupures, 5, Boolean);
    e.proches = liste(x.proches, 15, function (p) { return { nom: texte(p && p.nom, 40), note: texte(p && p.note, 100), vu: texte(p && p.vu, 10) }; }).filter(function (p) { return p.nom; });
    e.journal = liste(x.journal, 50, function (j) { return { d: texte(j && j.d, 10), fait: texte(j && j.fait), appris: texte(j && j.appris) }; });
    if (objet(x.brouillon)) e.brouillon = { fait: texte(x.brouillon.fait), appris: texte(x.brouillon.appris) };
    e.reussites = dates(x.reussites, function (a) { return liste(a, 3, function (t) { return texte(t, 120); }); });
    if (Array.isArray(x.compas)) e.compas = D.COMPAS.map(function (_, i) { return borne(x.compas[i]); });
    e.histo = dates(x.histo, function (a) { return D.COMPAS.map(function (_, i) { return borne(a && a[i]); }); });
    return e;
  }
  function lire(cle) { try { return localStorage.getItem(cle) || ''; } catch (e) { return ''; } }
  function ecrire(cle, val) {
    try { if (val) localStorage.setItem(cle, val); else localStorage.removeItem(cle); $('alerte-memoire').hidden = true; }
    catch (e) { $('alerte-memoire').hidden = false; }
  }
  var etat;
  try { etat = assainir(JSON.parse(lire(CLE_DONNEES) || 'null')); } catch (e) { etat = vide(); }
  function garder() { ecrire(CLE_DONNEES, JSON.stringify(etat)); }

  function cleJour(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function enClair(cle, options) {
    var p = cle.split('-');
    return new Date(+p[0], +p[1] - 1, +(p[2] || 1), 12).toLocaleDateString('fr-FR', options || { day: 'numeric', month: 'long' });
  }
  function el(balise, props, enfants) {
    var n = document.createElement(balise);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'text') n.textContent = props[k];
      else if (k.indexOf('on') === 0) n.addEventListener(k.slice(2), props[k]);
      else n.setAttribute(k, props[k]);
    });
    (enfants || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function vider(n) { n.textContent = ''; return n; }
  function bouton(txt, classe, clic, attrs) {
    var b = el('button', Object.assign({ type: 'button', class: 'btn' + (classe ? ' ' + classe : ''), text: txt }, attrs || {}));
    b.addEventListener('click', clic);
    return b;
  }
  function montrer(n, enfants) { vider(n); enfants.forEach(function (c) { n.appendChild(c); }); n.hidden = false; }
  function hasard(t, avant) { var x; do { x = t[Math.floor(Math.random() * t.length)]; } while (t.length > 1 && x === avant); return x; }

  // ---------------------------------------------------------------- Onglets
  var NOMS = ['journee', 'plans', 'souffle', 'liens', 'vivant'];
  function ouvrir(nom, focus) {
    if (NOMS.indexOf(nom) < 0) nom = 'journee';
    NOMS.forEach(function (n) {
      var actif = n === nom, t = $('t-' + n);
      $(n).hidden = !actif;
      t.setAttribute('aria-selected', String(actif));
      t.tabIndex = actif ? 0 : -1;
    });
    if (focus) $('t-' + nom).focus();
  }
  NOMS.forEach(function (n, i) {
    var t = $('t-' + n);
    t.addEventListener('click', function () {
      ouvrir(n);
      history.replaceState(null, '', '#' + n);
      // Ramène le début de la rubrique sous les onglets quand on était plus bas.
      var barre = t.parentNode;
      if ($(n).getBoundingClientRect().top < barre.getBoundingClientRect().bottom) $(n).scrollIntoView();
      $(n).style.scrollMarginTop = barre.offsetHeight + 'px';
    });
    t.addEventListener('keydown', function (e) {
      var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? NOMS.length - 1 : null;
      if (j === null) return;
      e.preventDefault();
      ouvrir(NOMS[(j + NOMS.length) % NOMS.length], true);
    });
  });
  window.addEventListener('hashchange', function () { ouvrir(location.hash.slice(1)); });

  // ---------------------------------------------------------------- Ma journée
  var jour = cleJour();
  function duJour() {
    var j = etat.jours[jour] || (etat.jours[jour] = { essentiels: [], non: [] });
    for (var i = 0; i < 3; i++) { if (!j.essentiels[i]) j.essentiels[i] = { t: '', ok: false }; if (j.non[i] === undefined) j.non[i] = ''; }
    return j;
  }
  function dessinerJour() {
    var j = duJour();
    $('date-jour').textContent = enClair(jour, { weekday: 'long', day: 'numeric', month: 'long' });
    vider($('essentiels'));
    j.essentiels.forEach(function (a, i) {
      var li = el('li', { class: 'ligne' + (a.ok ? ' faite' : '') });
      var coche = el('input', { type: 'checkbox', 'aria-label': 'Essentiel ' + (i + 1) + ' terminé' });
      coche.checked = a.ok;
      coche.addEventListener('change', function () { a.ok = coche.checked; li.classList.toggle('faite', a.ok); garder(); });
      var champ = el('input', { maxlength: '120', placeholder: 'Essentiel ' + (i + 1), 'aria-label': 'Essentiel ' + (i + 1) });
      champ.value = a.t;
      champ.addEventListener('input', function () { a.t = champ.value; garder(); });
      li.appendChild(el('label', { class: 'coche' }, [coche]));
      li.appendChild(champ);
      $('essentiels').appendChild(li);
    });
    vider($('pas-faire'));
    j.non.forEach(function (t, i) {
      var champ = el('input', { maxlength: '120', placeholder: 'Pas aujourd’hui…', 'aria-label': 'Chose que je ne ferai pas, ligne ' + (i + 1) });
      champ.value = t;
      champ.addEventListener('input', function () { j.non[i] = champ.value; garder(); });
      $('pas-faire').appendChild(champ);
    });
  }
  function dessinerMeteo() {
    var choisi = etat.meteo[jour] || 0;
    vider($('meteo'));
    D.METEO.forEach(function (m) {
      $('meteo').appendChild(bouton(m.icone + ' ' + m.nom, '', function () {
        etat.meteo[jour] = m.n; garder(); dessinerMeteo();
        $('meteo').querySelector('[aria-pressed="true"]').focus();
      }, { 'aria-pressed': String(choisi === m.n) }));
    });
    var mot = D.METEO.filter(function (m) { return m.n === choisi; })[0];
    $('meteo-mot').textContent = mot ? mot.mot : '';
    var frise = vider($('frise')), dit = [];
    for (var i = 13; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var n = etat.meteo[cleJour(d)] || 0;
      var nom = n ? D.METEO.filter(function (m) { return m.n === n; })[0].nom : 'non noté';
      if (n) dit.push(enClair(cleJour(d)) + ' : ' + nom);
      frise.appendChild(el('span', { class: 'n' + n, title: enClair(cleJour(d)) + ' : ' + nom }, [el('i'), el('b', { text: String(d.getDate()) })]));
    }
    frise.setAttribute('aria-label', dit.length ? 'Énergie des 14 derniers jours. ' + dit.join(', ') : 'Aucun jour noté pour le moment.');
  }

  // ---------------------------------------------------------------- Chronomètre
  function dessinerDurees() {
    [['duree-effort', 'effort', [20, 30]], ['duree-pause', 'pause', [5, 10]]].forEach(function (c) {
      var zone = vider($(c[0]));
      c[2].forEach(function (min) {
        var b = bouton(min + ' min', '', function () { etat[c[1]] = min; garder(); dessinerDurees(); dessinerChrono(); }, { 'aria-pressed': String(etat[c[1]] === min) });
        b.disabled = !!etat.chrono;
        zone.appendChild(b);
      });
    });
  }
  var messageFin = '';
  function dessinerChrono() {
    var c = etat.chrono;
    if (c && Date.now() >= c.fin) {
      if (c.phase === 'effort') {
        var debutPause = c.fin;
        c = etat.chrono = { phase: 'pause', fin: debutPause + etat.pause * 60000, idee: hasard(D.PAUSES) };
        if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(200);
        garder();
        if (Date.now() >= c.fin) return dessinerChrono();
      } else {
        c = etat.chrono = null; messageFin = 'Pause terminée. Reprenez seulement si vous en avez envie.'; garder(); dessinerDurees();
      }
    }
    var secondes = c ? Math.max(0, Math.ceil((c.fin - Date.now()) / 1000)) : etat.effort * 60;
    $('chrono').textContent = ('0' + Math.floor(secondes / 60)).slice(-2) + ':' + ('0' + (secondes % 60)).slice(-2);
    var phrase = !c ? messageFin || 'Prêt quand vous voulez.' : c.phase === 'effort' ? 'Effort en cours, une seule chose à la fois.' : 'Pause sans écran : ' + c.idee;
    if ($('phase').textContent !== phrase) $('phase').textContent = phrase;
    $('lancer').hidden = !!c;
    $('arreter').hidden = !c;
  }
  $('lancer').addEventListener('click', function () {
    messageFin = '';
    etat.chrono = { phase: 'effort', fin: Date.now() + etat.effort * 60000, idee: '' };
    garder(); dessinerDurees(); dessinerChrono(); $('arreter').focus();
  });
  $('arreter').addEventListener('click', function () {
    etat.chrono = null; messageFin = 'Arrêté. C’est très bien aussi.';
    garder(); dessinerDurees(); dessinerChrono(); $('lancer').focus();
  });
  setInterval(function () {
    if (etat.chrono) dessinerChrono();
    if (cleJour() !== jour) { jour = cleJour(); dessinerJour(); dessinerMeteo(); dessinerReussites(); }
  }, 500);

  // ---------------------------------------------------------------- Plans B, imprévus, carte de poche
  function dessinerPlans() {
    vider($('domaines'));
    D.DOMAINES.forEach(function (nom) {
      var p = etat.plans[nom] || { a: '', b: '' };
      var bloc = el('fieldset', { class: 'element' }, [el('legend', { text: nom })]);
      [['a', 'Plan A (d’habitude)'], ['b', 'Plan B (si ça coince)']].forEach(function (c) {
        var champ = el('input', { maxlength: '200', autocomplete: 'off', 'data-plan': nom + '-' + c[0] });
        champ.value = p[c[0]];
        champ.addEventListener('input', function () { p[c[0]] = champ.value; etat.plans[nom] = p; garder(); });
        bloc.appendChild(el('label', { text: c[1] }, [champ]));
      });
      $('domaines').appendChild(bloc);
    });
  }
  D.IMPREVUS.forEach(function (im) {
    $('imprevus').appendChild(bouton(im.titre, 'long', function () {
      montrer($('protocole'), [el('h3', { text: im.titre }), el('ol', {}, im.etapes.map(function (t) { return el('li', { text: t }); }))]);
      $('imprevus').querySelectorAll('.btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.textContent === im.titre)); });
      $('protocole').scrollIntoView({ block: 'nearest' });
    }, { 'aria-pressed': 'false' }));
  });
  function preparerCarte() {
    var lignes = etat.reperes.filter(function (r) { return r && r.v.trim(); });
    var dl = el('dl');
    lignes.forEach(function (r) { dl.appendChild(el('dt', { text: r.n || 'Repère' })); dl.appendChild(el('dd', { text: r.v })); });
    montrer($('carte-imprimable'), [el('h2', { text: 'Ma carte de secours' }), dl, el('p', { text: 'Samu 15 · Urgences 112 · SMS sourds et malentendants 114 · Prévention du suicide 3114' })]);
  }
  function dessinerReperes() {
    vider($('reperes'));
    D.REPERES.forEach(function (defaut, i) {
      var r = etat.reperes[i] || (etat.reperes[i] = { n: defaut, v: '' });
      var nom = el('input', { maxlength: '40', 'aria-label': 'Intitulé du repère ' + (i + 1) });
      var val = el('input', { maxlength: '80', placeholder: i < 7 ? 'Nom et numéro' : 'Allergie, traitement…', 'aria-label': 'Contenu du repère ' + (i + 1), autocomplete: 'off' });
      nom.value = r.n; val.value = r.v;
      nom.addEventListener('input', function () { r.n = nom.value; garder(); preparerCarte(); });
      val.addEventListener('input', function () { r.v = val.value; garder(); preparerCarte(); });
      $('reperes').appendChild(el('div', { class: 'element' }, [nom, val]));
    });
    preparerCarte();
  }
  $('imprimer').addEventListener('click', function () { preparerCarte(); window.print(); });

  // ---------------------------------------------------------------- Souffle
  D.QUESTIONS.forEach(function (q, i) {
    var zone = el('fieldset', {}, [el('legend', { text: q })]);
    var choix = el('div', { class: 'rang' });
    [['oui', 'Oui'], ['non', 'Non']].forEach(function (c) {
      choix.appendChild(el('label', { class: 'case' }, [el('input', { type: 'radio', name: 'q' + i, value: c[0], required: '' }), el('span', { text: c[1] })]));
    });
    zone.appendChild(choix);
    $('urgence').appendChild(zone);
  });
  $('urgence').appendChild(el('button', { type: 'submit', class: 'btn principal', text: 'Voir le verdict' }));
  $('urgence').addEventListener('submit', function (e) {
    e.preventDefault();
    var oui = D.QUESTIONS.map(function (_, i) { var r = $('urgence').querySelector('input[name="q' + i + '"]:checked'); return !!r && r.value === 'oui'; });
    var v = D.VERDICTS[oui[0] ? 'urgence' : oui[1] || oui[2] ? 'planifier' : 'attendre'];
    montrer($('verdict'), [el('h3', { text: v[0] }), el('p', { text: v[1] })]);
    $('verdict').scrollIntoView({ block: 'nearest' });
  });
  $('urgence').addEventListener('change', function () { $('verdict').hidden = true; });

  function copier(t) {
    function ancien() {
      var z = el('textarea', { class: 'cache' }); z.value = t; document.body.appendChild(z); z.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      z.remove(); return ok;
    }
    var p = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t).then(function () { return true; }, ancien) : Promise.resolve(ancien());
    return p;
  }
  var contexte = Object.keys(D.FORMULES)[0];
  function dessinerFormules() {
    vider($('contextes'));
    Object.keys(D.FORMULES).forEach(function (c) {
      $('contextes').appendChild(bouton(c, '', function () {
        contexte = c; dessinerFormules();
        $('contextes').querySelector('[aria-pressed="true"]').focus();
      }, { 'aria-pressed': String(c === contexte) }));
    });
    vider($('formules'));
    D.FORMULES[contexte].forEach(function (f) {
      var b = bouton('Copier la formule', '', function () {
        copier(f).then(function (ok) {
          b.textContent = ok ? 'Copiée ✓' : 'Copie impossible';
          $('copie-mot').textContent = ok ? 'Formule copiée : collez-la dans votre message.' : 'Votre navigateur refuse la copie : sélectionnez le texte.';
          setTimeout(function () { b.textContent = 'Copier la formule'; }, 2500);
        });
      });
      $('formules').appendChild(el('li', { class: 'element' }, [el('p', { text: f }), b]));
    });
  }
  var derniereIdee = '';
  Object.keys(D.HUMEURS).forEach(function (h) {
    $('humeurs').appendChild(bouton(h, '', function () {
      derniereIdee = hasard(D.HUMEURS[h], derniereIdee);
      montrer($('idee'), [el('strong', { text: derniereIdee }), el('span', { class: 'aide', text: 'Touchez à nouveau pour une autre idée.' })]);
      $('humeurs').querySelectorAll('.btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.textContent === h)); });
    }, { 'aria-pressed': 'false' }));
  });
  function dessinerCoupures() {
    vider($('coupures'));
    D.COUPURES.forEach(function (t, i) {
      var c = el('input', { type: 'checkbox' });
      c.checked = !!etat.coupures[i];
      c.addEventListener('change', function () { etat.coupures[i] = c.checked; garder(); });
      $('coupures').appendChild(el('li', {}, [el('label', { class: 'case' }, [c, el('span', { text: t })])]));
    });
  }

  // ---------------------------------------------------------------- Liens
  function dessinerCercle() {
    vider($('cercle'));
    etat.proches.forEach(function (p, i) {
      var retirer = bouton('Retirer', '', function () {
        if (retirer.dataset.sur) { etat.proches.splice(i, 1); garder(); $('suggestion').hidden = true; dessinerCercle(); $('proche-nom').focus(); return; }
        retirer.dataset.sur = '1'; retirer.textContent = 'Confirmer le retrait';
      }, { 'aria-label': 'Retirer ' + p.nom });
      retirer.addEventListener('click', function () { if (retirer.dataset.sur) retirer.setAttribute('aria-label', 'Confirmer le retrait de ' + p.nom); });
      $('cercle').appendChild(el('li', { class: 'element' }, [
        el('h3', { text: p.nom }),
        p.note ? el('p', { text: p.note }) : null,
        el('p', { class: 'aide', text: p.vu ? 'Dernières nouvelles : ' + enClair(p.vu) : 'Pas encore de nouvelles notées.' }),
        el('div', { class: 'rang' }, [
          bouton('Nouvelles données aujourd’hui', '', function () { p.vu = jour; garder(); $('suggestion').hidden = true; dessinerCercle(); $('cercle-mot').textContent = 'C’est noté pour ' + p.nom + '.'; }),
          retirer,
        ]),
      ]));
    });
  }
  $('ajout-proche').addEventListener('submit', function (e) {
    e.preventDefault();
    var nom = $('proche-nom').value.trim();
    if (!nom) return;
    if (etat.proches.length >= 15) { $('cercle-mot').textContent = 'Votre cercle compte déjà 15 personnes.'; return; }
    etat.proches.push({ nom: nom, note: $('proche-note').value.trim(), vu: '' });
    garder(); e.target.reset(); dessinerCercle();
    $('cercle-mot').textContent = nom + ' fait partie de votre cercle.';
  });
  var dernierProche = null;
  $('a-qui').addEventListener('click', function () {
    var candidats = etat.proches.slice().sort(function (a, b) { return a.vu.localeCompare(b.vu); });
    if (!candidats.length) return montrer($('suggestion'), [el('span', { text: 'Ajoutez d’abord une personne à votre cercle.' })]);
    // Les personnes sans nouvelles depuis le plus longtemps d'abord ; un nouveau clic en propose une autre à égalité.
    var egaux = candidats.filter(function (p) { return p.vu === candidats[0].vu; });
    dernierProche = hasard(egaux, dernierProche);
    montrer($('suggestion'), [el('strong', { text: 'Pourquoi pas ' + dernierProche.nom + ' ?' }), el('span', { text: 'Un message court suffit.' })]);
  });
  D.POSTURES.forEach(function (p) {
    $('postures').appendChild(el('details', { class: 'depliant' }, [el('summary', { text: p[0] }), el('p', { text: p[1] })]));
  });
  function dessinerJournal() {
    $('journal-fait').value = etat.brouillon.fait;
    $('journal-appris').value = etat.brouillon.appris;
    vider($('journal'));
    etat.journal.forEach(function (n, i) {
      var effacer = bouton('Effacer cette note', '', function () {
        if (!effacer.dataset.sur) { effacer.dataset.sur = '1'; effacer.textContent = 'Confirmer l’effacement'; return; }
        etat.journal.splice(i, 1); garder(); dessinerJournal(); $('journal-fait').focus();
      });
      $('journal').appendChild(el('li', { class: 'element' }, [
        el('span', { class: 'etiquette', text: n.d ? enClair(n.d) : '' }),
        n.fait ? el('p', { text: n.fait }) : null,
        n.appris ? el('p', { text: '→ ' + n.appris }) : null,
        effacer,
      ]));
    });
  }
  ['fait', 'appris'].forEach(function (k) {
    $('journal-' + k).addEventListener('input', function (e) { etat.brouillon[k] = e.target.value; garder(); });
  });
  $('journal-garder').addEventListener('click', function () {
    var f = etat.brouillon.fait.trim(), a = etat.brouillon.appris.trim();
    if (!f && !a) { $('journal-mot').textContent = 'Écrivez quelques mots d’abord.'; return; }
    etat.journal.unshift({ d: jour, fait: f, appris: a });
    etat.journal = etat.journal.slice(0, 50);
    etat.brouillon = { fait: '', appris: '' };
    garder(); dessinerJournal(); $('journal-mot').textContent = 'Note gardée. Merci d’être honnête avec vous.';
  });

  // ---------------------------------------------------------------- Vivant
  function dessinerFil() {
    var aujourdhui = (etat.reussites[jour] || []).filter(function (t) { return t.trim(); }).length;
    $('fil-mot').hidden = !aujourdhui;
    $('fil-mot').textContent = aujourdhui ? 'Belle prise : votre journée contient déjà du bon.' : '';
    vider($('fil'));
    Object.keys(etat.reussites).sort().reverse().filter(function (k) {
      return k !== jour && etat.reussites[k].some(function (t) { return t.trim(); });
    }).slice(0, 7).forEach(function (k) {
      $('fil').appendChild(el('li', { class: 'element' }, [el('span', { class: 'etiquette', text: enClair(k) }), el('p', { text: etat.reussites[k].filter(function (t) { return t.trim(); }).join(' · ') })]));
    });
  }
  function dessinerReussites() {
    var r = (etat.reussites[jour] || []).slice();
    vider($('reussites'));
    [0, 1, 2].forEach(function (i) {
      var champ = el('input', { maxlength: '120', placeholder: 'Réussite ' + (i + 1), 'aria-label': 'Réussite ' + (i + 1) });
      champ.value = r[i] || '';
      champ.addEventListener('input', function () {
        r[i] = champ.value;
        etat.reussites[jour] = [r[0] || '', r[1] || '', r[2] || ''];
        garder(); dessinerFil();
      });
      $('reussites').appendChild(champ);
    });
    dessinerFil();
  }
  var dernierDefi = '';
  $('tirer-defi').addEventListener('click', function () {
    dernierDefi = hasard(D.DEFIS, dernierDefi);
    montrer($('defi'), [el('strong', { text: dernierDefi })]);
    $('tirer-defi').textContent = 'En tirer un autre';
  });

  function mot(v) { return v <= 3 ? 'à nourrir' : v <= 6 ? 'en chemin' : 'bien présent'; }
  function resumeCompas() {
    var bas = 0;
    etat.compas.forEach(function (v, i) { if (v < etat.compas[bas]) bas = i; });
    var forts = D.COMPAS.filter(function (_, i) { return etat.compas[i] >= 7; }).map(function (c) { return c[0]; });
    var egal = etat.compas.every(function (v) { return v === etat.compas[0]; });
    montrer($('compas-resume'), [
      el('p', { text: forts.length ? 'Vos appuis du moment : ' + forts.join(', ') + '.' : 'Un moment pour avancer doucement.' }),
      el('p', {}, [el('strong', { text: egal ? (etat.compas[0] >= 7 ? 'Tout est bien présent : gardez de la marge.' : 'Vos curseurs sont au même niveau. Un petit pas : ' + D.COMPAS[0][1]) : D.COMPAS[bas][0] + ' demande un peu de soin. ' + D.COMPAS[bas][1] })]),
    ]);
  }
  function dessinerHisto() {
    vider($('compas-histo'));
    Object.keys(etat.histo).sort().reverse().slice(0, 12).forEach(function (m) {
      $('compas-histo').appendChild(el('li', { class: 'element' }, [
        el('span', { class: 'etiquette', text: enClair(m, { month: 'long', year: 'numeric' }) }),
        el('p', { text: D.COMPAS.map(function (c, i) { return c[0] + ' : ' + mot(etat.histo[m][i]); }).join(' · ') }),
      ]));
    });
  }
  function dessinerCompas() {
    vider($('compas'));
    D.COMPAS.forEach(function (c, i) {
      var etiquette = el('span', { class: 'etiquette', text: mot(etat.compas[i]) });
      var curseur = el('input', { type: 'range', min: '0', max: '10', step: '1', 'aria-label': c[0], 'aria-valuetext': mot(etat.compas[i]) });
      curseur.value = etat.compas[i];
      curseur.addEventListener('input', function () {
        etat.compas[i] = Number(curseur.value);
        etiquette.textContent = mot(etat.compas[i]);
        curseur.setAttribute('aria-valuetext', etiquette.textContent);
        garder(); resumeCompas();
      });
      $('compas').appendChild(el('div', {}, [el('h3', { text: c[0] }), etiquette, curseur]));
    });
    resumeCompas(); dessinerHisto();
  }
  $('compas-garder').addEventListener('click', function () {
    etat.histo[jour.slice(0, 7)] = etat.compas.slice();
    garder(); dessinerHisto(); $('compas-mot').textContent = 'Point du mois enregistré.';
  });

  var rang = 0;
  function dessinerQuiz() {
    var zone = vider($('quiz'));
    if (rang >= D.QUIZ.length) {
      zone.appendChild(el('p', { class: 'resultat', text: 'Vous avez parcouru les 10 questions. Retenez ce qui vous parle.' }));
      zone.appendChild(bouton('Recommencer', '', function () { rang = 0; dessinerQuiz(); }));
      return;
    }
    var q = D.QUIZ[rang], reponse = el('div', { class: 'resultat', 'aria-live': 'polite' }), suite;
    reponse.hidden = true;
    var choix = el('div', { class: 'rang' });
    [[true, 'Vrai'], [false, 'Faux']].forEach(function (c) {
      choix.appendChild(bouton(c[1], '', function (e) {
        choix.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === e.currentTarget)); });
        montrer(reponse, [el('strong', { text: (c[0] === q[1] ? 'Oui : ' : 'Pas tout à fait : ') + (q[1] ? 'c’est vrai.' : 'c’est faux.') }), el('p', { text: q[2] })]);
        suite.hidden = false;
      }, { 'aria-pressed': 'false' }));
    });
    suite = bouton(rang === D.QUIZ.length - 1 ? 'Terminer' : 'Question suivante', 'principal', function () { rang++; dessinerQuiz(); $('quiz').scrollIntoView({ block: 'nearest' }); });
    suite.hidden = true;
    [el('p', { class: 'etiquette', text: 'Question ' + (rang + 1) + ' sur ' + D.QUIZ.length }), el('p', { text: q[0] }), choix, reponse, suite].forEach(function (n) { zone.appendChild(n); });
  }

  // ---------------------------------------------------------------- Outils avancés
  var HORS_LIGNE = 'Les 5 rubriques de CapSerein fonctionnent gratuitement et hors ligne, sans le compagnon.';
  function dire(titre, corps) { montrer($('reponse'), [el('strong', { text: titre }), el('p', { text: corps })]); }
  $('cle').value = lire(CLE_IA);
  $('modele').value = lire(CLE_MODELE) || MODELE_DEFAUT;
  $('cle').addEventListener('input', function () { ecrire(CLE_IA, $('cle').value.trim()); });
  $('modele').addEventListener('input', function () { ecrire(CLE_MODELE, $('modele').value.trim()); });
  $('demander').addEventListener('click', function () {
    var cle = $('cle').value.trim(), question = $('question').value.trim();
    if (!cle) return dire('Pas de clé OpenRouter : le compagnon ne peut pas répondre.', HORS_LIGNE);
    if (!question) return dire('Écrivez d’abord votre question.', '');
    var b = $('demander'); b.disabled = true; dire('Envoi à OpenRouter…', '');
    var stop = new AbortController(), minuteur = setTimeout(function () { stop.abort(); }, 45000);
    fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST', signal: stop.signal,
      headers: { 'Authorization': 'Bearer ' + cle, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: $('modele').value.trim() || MODELE_DEFAUT, max_tokens: 700,
        messages: [
          { role: 'system', content: 'Tu es un compagnon de réflexion calme et bienveillant. Réponds en français simple et court. Tu n’es pas médecin : en cas de détresse, oriente vers le 15, le 112 ou le 3114.' },
          { role: 'user', content: question },
        ],
      }),
    }).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (j) {
        var t = r.ok && j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
        if (!t) throw new Error(r.status === 401 ? 'La clé est refusée.' : 'Le service a répondu par une erreur (' + r.status + ').');
        dire('Réponse d’une IA, à prendre avec recul', t);
      });
    }).catch(function (e) {
      var raison = e && e.name === 'AbortError' ? 'Le service met trop de temps.' : e instanceof TypeError ? 'Pas de connexion au service.' : e.message;
      dire('Pas de réponse. ' + raison, HORS_LIGNE);
    }).then(function () { clearTimeout(minuteur); b.disabled = false; });
  });
  $('exporter').addEventListener('click', function () {
    var url = URL.createObjectURL(new Blob([JSON.stringify({ appli: 'capserein', donnees: etat }, null, 2)], { type: 'application/json' }));
    var a = el('a', { href: url, download: 'capserein-sauvegarde-' + jour + '.json' });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
    $('donnees-mot').textContent = 'Fichier de sauvegarde créé.';
  });
  $('importer').addEventListener('change', function (e) {
    var f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    var lecteur = new FileReader();
    lecteur.onload = function () {
      var x;
      try { x = JSON.parse(lecteur.result); } catch (err) { x = null; }
      if (!x || x.appli !== 'capserein' || !objet(x.donnees)) { $('donnees-mot').textContent = 'Ce fichier n’est pas une sauvegarde CapSerein.'; return; }
      etat = assainir(x.donnees); garder(); toutDessiner();
      $('donnees-mot').textContent = 'Sauvegarde reprise.';
    };
    lecteur.readAsText(f);
  });
  var effacer = $('effacer');
  effacer.addEventListener('click', function () {
    if (!effacer.dataset.sur) { effacer.dataset.sur = '1'; effacer.textContent = 'Confirmer : tout effacer'; return; }
    delete effacer.dataset.sur; effacer.textContent = 'Tout effacer sur cet appareil';
    [CLE_DONNEES, CLE_IA, CLE_MODELE].forEach(function (k) { ecrire(k, ''); });
    etat = vide(); $('cle').value = ''; $('modele').value = MODELE_DEFAUT; $('question').value = ''; $('reponse').hidden = true;
    toutDessiner();
    $('donnees-mot').textContent = 'Tout est effacé.';
  });

  function toutDessiner() {
    messageFin = '';
    dessinerJour(); dessinerMeteo(); dessinerDurees(); dessinerChrono();
    dessinerPlans(); dessinerReperes(); dessinerFormules(); dessinerCoupures();
    dessinerCercle(); dessinerJournal(); dessinerReussites(); dessinerCompas(); dessinerQuiz();
  }
  toutDessiner();
  ouvrir(location.hash.slice(1));

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(function () {});
})();
