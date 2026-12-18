/* « Écouter ce tome » — Cycle du Caillou Bleu. Un seul lecteur par page, rien n'est téléchargé avant l'appui sur lecture.
 * La position et la vitesse restent sur l'appareil (localStorage) : aucun envoi, aucun cookie. */
(function () {
  'use strict';
  var bloc = document.querySelector('.ecoute');
  if (!bloc || !window.Audio) return;
  var CLE = 'ab_ecoute_caillou', VITESSES = [0.75, 1, 1.25, 1.5];
  var tome = bloc.dataset.tome, titreTome = bloc.dataset.titre;
  var memoire = lire();
  var chaps = Array.prototype.map.call(bloc.querySelectorAll('.ec-chap'), function (li) {
    return { li: li, n: +li.dataset.chapitre, titre: li.dataset.titre, src: li.dataset.src, duree: +li.dataset.duree, btn: li.querySelector('.ec-jouer') };
  });
  var zone = bloc.querySelector('.ec-lecteur'), reprendre = bloc.querySelector('.ec-reprendre');
  var actuel = null, depart = 0, glisse = false, attente = 0, derniere = 0, voulu = false;
  var audio = new Audio(); audio.preload = 'none';

  function lire() { try { var m = JSON.parse(localStorage.getItem(CLE)); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; } }
  function ecrire() { try { localStorage.setItem(CLE, JSON.stringify(memoire)); } catch (e) { /* stockage refusé : l'écoute marche quand même */ } }
  function el(balise, classe, texte) { var x = document.createElement(balise); if (classe) x.className = classe; if (texte) x.textContent = texte; if (balise === 'button') x.type = 'button'; return x; }
  function temps(s) { s = Math.max(0, Math.floor(s || 0)); var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = s % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (r < 10 ? '0' : '') + r; }
  function parle(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ' min ' + (s % 60) + ' s'; }

  // Panneau du lecteur
  var titre = el('p', 'ec-titre'), etat = el('p', 'ec-etat'); etat.setAttribute('role', 'status');
  var pos = el('input', 'ec-pos'); pos.type = 'range'; pos.min = 0; pos.step = 1; pos.value = 0; pos.setAttribute('aria-label', 'Position dans le chapitre');
  var tps = el('div', 'ec-temps'), tA = el('span', '', '0:00'), tB = el('span'); tps.append(tA, tB);
  var cmd = el('div', 'ec-cmd'), moins = el('button', 'btn sec', '− 15 s'), gros = el('button', 'ec-jouer'), plus = el('button', 'btn sec', '+ 15 s');
  moins.setAttribute('aria-label', 'Reculer de 15 secondes'); plus.setAttribute('aria-label', 'Avancer de 15 secondes');
  var ico = el('span', 'ec-ico'); ico.setAttribute('aria-hidden', 'true'); gros.append(ico); cmd.append(moins, gros, plus);
  var vit = el('fieldset', 'ec-vit'); vit.append(el('legend', '', 'Vitesse de lecture'));
  var bVit = VITESSES.map(function (v) {
    var b = el('button', '', String(v).replace('.', ',') + '×'); b.setAttribute('aria-label', 'Vitesse ' + String(v).replace('.', ','));
    b.onclick = function () { vitesse(v); memoire.vitesse = v; ecrire(); }; vit.append(b); return b;
  });
  var suivant = el('button', 'btn ec-suivant'); suivant.hidden = true;
  var erreur = el('div', 'ec-erreur'); erreur.hidden = true; erreur.setAttribute('role', 'alert');
  zone.append(titre, etat, pos, tps, cmd, vit, suivant, erreur);

  function vitesse(v) {
    if (VITESSES.indexOf(v) < 0) v = 1;
    audio.defaultPlaybackRate = v; audio.playbackRate = v;
    bVit.forEach(function (b, i) { b.setAttribute('aria-pressed', String(VITESSES[i] === v)); });
  }
  function libelle(c) { return 'le chapitre ' + c.n + ' du tome ' + tome + ' : ' + c.titre; }
  function position() { return audio.readyState > 0 && !depart ? audio.currentTime : depart; }
  function total() { return actuel ? actuel.duree : 0; }

  function afficher() {
    var joue = voulu && !audio.paused;
    chaps.forEach(function (c) {
      var ici = c === actuel;
      c.li.classList.toggle('en-cours', ici); c.btn.classList.toggle('joue', ici && joue);
      c.btn.setAttribute('aria-label', (ici && joue ? 'Mettre en pause ' : 'Écouter ') + libelle(c));
    });
    if (!actuel) return;
    gros.classList.toggle('joue', joue); gros.setAttribute('aria-label', (joue ? 'Mettre en pause ' : 'Écouter ') + libelle(actuel));
    avancer();
  }
  function avancer() {
    var p = position(), d = total();
    if (!glisse) pos.value = Math.floor(p);
    pos.max = Math.floor(d); pos.setAttribute('aria-valuetext', parle(pos.value) + ' sur ' + parle(d));
    tA.textContent = temps(pos.value); tB.textContent = temps(d);
  }
  function retenir() {
    if (!actuel) return; var p = position(); if (p < 10) return;
    memoire.tomes = memoire.tomes || {}; memoire.tomes[tome] = { c: actuel.n, p: Math.floor(p) }; ecrire();
  }

  function charger(c, p) {
    retenir(); clearTimeout(attente);
    actuel = c; depart = p || 0; erreur.hidden = true; suivant.hidden = true; reprendre.hidden = true; zone.hidden = false;
    titre.textContent = 'Chapitre ' + c.n + ' — ' + c.titre;
    audio.src = c.src; vitesse(memoire.vitesse || 1); jouer();
    if ('mediaSession' in navigator && window.MediaMetadata) {
      var img = document.querySelector('.hero img');
      navigator.mediaSession.metadata = new MediaMetadata({ title: c.n + '. ' + c.titre, artist: 'Valentin Richaud', album: titreTome + ' — Tome ' + tome, artwork: img ? [{ src: img.src }] : [] });
    }
  }
  function jouer() {
    var v = window.alphabetteAudio; if (v && v.actif) v.stop(); // une seule voix à la fois sur la page
    voulu = true; erreur.hidden = true; etat.textContent = 'Chargement…'; surveiller();
    var r = audio.play();
    if (r && r.catch) r.catch(function (e) { if (e && e.name === 'NotAllowedError') { voulu = false; etat.textContent = 'Appuyez sur lecture pour écouter.'; afficher(); } });
    afficher();
  }
  function pause() { voulu = false; clearTimeout(attente); audio.pause(); etat.textContent = 'En pause'; retenir(); afficher(); }
  function bascule(c) { if (c !== actuel) return charger(c, 0); if (voulu && !audio.paused) pause(); else if (audio.error) charger(c, position()); else jouer(); }
  function aller(p) {
    p = Math.min(Math.max(0, p), Math.max(0, total() - 1)); suivant.hidden = true;
    if (audio.readyState > 0) { depart = 0; audio.currentTime = p; } else depart = p;
    avancer(); retenir();
  }
  function surveiller() { clearTimeout(attente); attente = setTimeout(function () { if (voulu && audio.readyState < 3) panne(); }, 20000); }

  function panne() {
    if (!actuel) return; var c = actuel, p = position();
    clearTimeout(attente); voulu = false; if (p >= 10) retenir(); audio.pause(); etat.textContent = '';
    erreur.textContent = '';
    erreur.append(el('p', '', 'Ce chapitre n’arrive pas à se charger. Vérifiez votre connexion à Internet, puis réessayez. Vous pouvez aussi télécharger le fichier pour l’écouter plus tard.'));
    var rang = el('div', 'rang'), b = el('button', 'btn', 'Réessayer'), a = el('a', 'btn sec', 'Télécharger le MP3');
    b.onclick = function () { charger(c, p); }; a.href = c.src; a.setAttribute('download', c.li.querySelector('.ec-tel').getAttribute('download'));
    rang.append(b, a); erreur.append(rang); erreur.hidden = false; depart = p; afficher(); erreur.scrollIntoView({ block: 'nearest' });
  }

  audio.addEventListener('loadedmetadata', function () { if (depart) { audio.currentTime = depart; depart = 0; } avancer(); });
  audio.addEventListener('playing', function () { clearTimeout(attente); etat.textContent = 'Lecture en cours'; erreur.hidden = true; afficher(); });
  audio.addEventListener('waiting', function () { if (voulu) { etat.textContent = 'Chargement…'; surveiller(); } });
  audio.addEventListener('pause', function () { if (voulu && !audio.ended && !audio.error) { voulu = false; etat.textContent = 'En pause'; retenir(); } afficher(); });
  audio.addEventListener('error', function () { if (audio.getAttribute('src')) panne(); });
  audio.addEventListener('timeupdate', function () { avancer(); if (Math.abs(audio.currentTime - derniere) > 5) { derniere = audio.currentTime; retenir(); } });
  audio.addEventListener('ended', function () {
    voulu = false; var s = chaps[chaps.indexOf(actuel) + 1];
    memoire.tomes = memoire.tomes || {};
    if (s) {
      // Pas d'enchaînement automatique : on propose, la personne choisit.
      memoire.tomes[tome] = { c: s.n, p: 0 }; etat.textContent = 'Chapitre terminé.';
      suivant.textContent = 'Chapitre suivant : ' + s.titre; suivant.hidden = false; suivant.onclick = function () { charger(s, 0); gros.focus({ preventScroll: true }); };
    } else { delete memoire.tomes[tome]; etat.textContent = 'Ce tome est terminé. Merci de l’avoir écouté !'; }
    ecrire(); afficher();
  });

  chaps.forEach(function (c) { c.btn.hidden = false; c.btn.onclick = function () { var neuf = c !== actuel; bascule(c); if (neuf) zone.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }; });
  gros.onclick = function () { bascule(actuel); };
  moins.onclick = function () { aller(position() - 15); }; plus.onclick = function () { aller(position() + 15); };
  pos.addEventListener('input', function () { glisse = true; tA.textContent = temps(pos.value); pos.setAttribute('aria-valuetext', parle(pos.value) + ' sur ' + parle(total())); });
  pos.addEventListener('change', function () { glisse = false; aller(+pos.value); });
  addEventListener('pagehide', retenir);
  document.addEventListener('visibilitychange', function () { if (document.hidden) retenir(); });

  // Haut-parleur de la barre : il arrête d'abord notre lecture ; et si la voix Alphabette démarre, nous nous taisons.
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('#ab-lire'); if (b && voulu) { e.preventDefault(); e.stopPropagation(); pause(); } }, true);
  addEventListener('alphabette:audio', function () { var v = window.alphabetteAudio; if (v && v.actif && voulu) pause(); });

  if ('mediaSession' in navigator) [['play', function () { if (actuel) jouer(); }], ['pause', pause], ['seekbackward', function () { aller(position() - 15); }], ['seekforward', function () { aller(position() + 15); }]]
    .forEach(function (a) { try { navigator.mediaSession.setActionHandler(a[0], a[1]); } catch (e) { /* action inconnue */ } });

  var m = memoire.tomes && memoire.tomes[tome], c0 = m && chaps[m.c - 1];
  if (c0 && m.p >= 0 && m.p < c0.duree) {
    reprendre.textContent = 'Reprendre l’écoute : chapitre ' + c0.n + (m.p ? ', à ' + parle(m.p) : ''); reprendre.hidden = false;
    reprendre.onclick = function () { charger(c0, m.p); gros.focus({ preventScroll: true }); };
  }
})();
