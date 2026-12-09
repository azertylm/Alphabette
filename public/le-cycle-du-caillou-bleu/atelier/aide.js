/* Aide à l'écriture de l'atelier lecteur (Tomes 4, 5 et suivants) — 100 % locale : aucun envoi réseau, aucune IA intégrée, aucun compte.
 * Fournit : relecture automatique d'un chapitre (répétitions, phrases longues, mots creux…), coups de pouce,
 * plan en 4 temps, sprint d'écriture chronométré, suivi d'objectif et « demande prête à copier » pour l'IA
 * de son choix (le lecteur la colle lui-même ailleurs). Le texte du lecteur n'est jamais injecté en HTML (textContent seulement). */
(function (racine) {
  'use strict';

  // ------------------------------------------------------------------ analyse (pure, testable sous Node)
  var VIDES = ['très', 'vraiment', 'assez', 'chose', 'choses', 'beaucoup', 'soudain', 'soudainement', 'plutôt', 'quelque'];
  var NOMS_EN_MENT = ['moment', 'comment', 'vêtement', 'mouvement', 'sentiment', 'élément', 'instrument', 'document', 'argument', 'monument',
    'segment', 'bâtiment', 'gouvernement', 'événement', 'appartement', 'changement', 'commencement', 'tremblement', 'battement',
    'frémissement', 'sifflement', 'tourment', 'serment', 'testament', 'firmament', 'ornement', 'fragment', 'logement', 'enseignement',
    'jugement', 'pansement', 'chargement', 'déplacement', 'rassemblement', 'engagement', 'environnement', 'vieillissement',
    'bruissement', 'ralentissement', 'embarquement', 'atterrissement', 'étonnement', 'emportement', 'ravissement', 'pressentiment',
    'ressentiment', 'consentement', 'hurlement', 'grondement', 'murmurement', 'bourdonnement', 'craquement', 'effondrement', 'abattement'];
  var PETITS = ('alors aucun aussi autre autres avait avaient avant avec avoir ceci cela celle celui ceux chaque comme dans depuis donc donne dont elle elles encore entre était étaient étions être eux faire fait fois furent grand grande leur leurs lors mais même mêmes moins notre nous parce pendant peut peuvent plus pour pourquoi quand quel quelle quelles quels sans sera seront serait sont sous sur tandis tant tous tout toute toutes très trop votre vous avez avons ainsi après cette ces cet ses son sa mon ma mes ton ta tes nos vos lui leur être eu eue eus ont aux des les une qui que quoi dit dont où').split(' ');
  var STOP = {}; PETITS.forEach(function (m) { STOP[m] = 1; });
  var AUXILIAIRES = {}; NOMS_EN_MENT.forEach(function (m) { AUXILIAIRES[m] = 1; });
  var VIDE = {}; VIDES.forEach(function (m) { VIDE[m] = 1; });

  function mots(t) { return (String(t || '').toLowerCase().match(/[a-zàâäçéèêëîïôöûùüÿœæ]+(?:['’-][a-zàâäçéèêëîïôöûùüÿœæ]+)*/g)) || []; }
  function phrases(t) {
    var brut = String(t || '').replace(/\r/g, '').split(/(?<=[.!?…»])\s+|\n+/);
    return brut.map(function (p) { return p.trim(); }).filter(function (p) { return /[a-zàâäçéèêëîïôöûùüÿœæ]/i.test(p); });
  }
  function premierMot(p) { var m = mots(p); return m.length ? m[0] : ''; }

  function analyser(texte) {
    var t = String(texte || ''), M = mots(t), P = phrases(t), r = { mots: M.length, phrases: P.length, longues: [], proches: [], vides: [], adverbes: [], debuts: [], dialogue: 0, minutes: 0 };
    r.minutes = M.length ? Math.max(1, Math.round(M.length / 200)) : 0; // lecture silencieuse ≈ 200 mots/minute
    P.forEach(function (p) { var n = mots(p).length; if (n > 35) r.longues.push({ extrait: p.slice(0, 90) + (p.length > 90 ? '…' : ''), mots: n }); });

    // répétitions proches : même mot (5 lettres et +) à moins de 25 mots d'écart
    var vu = {};
    M.forEach(function (m, i) {
      if (m.length < 5 || STOP[m] || VIDE[m]) return;
      for (var j = i + 1; j < Math.min(M.length, i + 26); j++) if (M[j] === m) { vu[m] = (vu[m] || 1) + 1; break; }
    });
    r.proches = Object.keys(vu).map(function (m) { return { mot: m, fois: vu[m] }; }).sort(function (a, b) { return b.fois - a.fois; }).slice(0, 6);

    // mots creux
    var cv = {};
    M.forEach(function (m) { if (VIDE[m]) cv[m] = (cv[m] || 0) + 1; });
    r.vides = Object.keys(cv).map(function (m) { return { mot: m, fois: cv[m] }; }).filter(function (x) { return x.fois >= 2; }).sort(function (a, b) { return b.fois - a.fois; });

    // adverbes en -ment (à vérifier : quelques noms finissent aussi par -ment)
    var ca = {};
    M.forEach(function (m) { if (m.length > 6 && /(?:ement|ément|emment|amment|ment)$/.test(m) && !AUXILIAIRES[m] && !/^(?:seulement)$/.test(m) && /(?:e|é|i|u|a)ment$/.test(m)) ca[m] = (ca[m] || 0) + 1; });
    var tot = 0; Object.keys(ca).forEach(function (m) { tot += ca[m]; });
    r.adverbes = tot >= 4 && M.length ? Object.keys(ca).slice(0, 8) : [];

    // phrases qui commencent trois fois de suite par le même mot
    for (var i = 2; i < P.length; i++) {
      var a = premierMot(P[i]), b = premierMot(P[i - 1]), c = premierMot(P[i - 2]);
      if (a && a === b && b === c && r.debuts.indexOf(a) < 0) r.debuts.push(a);
    }
    // part de dialogue (lignes ouvertes par « — ou »)
    var lignes = t.split('\n').filter(function (l) { return l.trim(); });
    var d = lignes.filter(function (l) { return /^\s*(?:—|–|«|")/.test(l); }).length;
    r.dialogue = lignes.length ? Math.round(100 * d / lignes.length) : 0;
    return r;
  }

  function conseils(a) {
    var c = [];
    if (!a.mots) return ['Le chapitre est encore vide : écrivez trois phrases, même imparfaites. La relecture viendra après.'];
    c.push(a.mots + ' mots, ' + a.phrases + ' phrase' + (a.phrases > 1 ? 's' : '') + ', environ ' + a.minutes + ' min de lecture.');
    if (a.longues.length) c.push(a.longues.length + ' phrase' + (a.longues.length > 1 ? 's' : '') + ' de plus de 35 mots. Exemple : « ' + a.longues[0].extrait + ' » (' + a.longues[0].mots + ' mots). Un point au bon endroit peut aider le lecteur à respirer.');
    if (a.proches.length) c.push('Mots qui reviennent de près : ' + a.proches.map(function (x) { return x.mot + ' (' + x.fois + ')'; }).join(', ') + '. Voulu ou à varier ? À vous de juger.');
    if (a.vides.length) c.push('Mots souvent creux : ' + a.vides.map(function (x) { return x.mot + ' (' + x.fois + ')'; }).join(', ') + '. Un détail précis dit plus qu’un « très ».');
    if (a.adverbes.length) c.push('Beaucoup d’adverbes en -ment (' + a.adverbes.join(', ') + '). Parfois un verbe plus fort suffit.');
    if (a.debuts.length) c.push('Trois phrases de suite commencent par « ' + a.debuts[0] + ' ». Un effet de style, ou une habitude à casser ?');
    if (a.mots > 150) c.push(a.dialogue ? 'Dialogue : ' + a.dialogue + ' % des lignes. Les paroles font aussi avancer l’histoire.' : 'Aucun dialogue dans ce chapitre. Une réplique peut donner de la vie à une scène.');
    if (c.length === 1) c.push('Rien de particulier à signaler. Relisez à voix haute : l’oreille repère ce que l’œil laisse passer.');
    return c;
  }

  // ------------------------------------------------------------------ pistes
  var COUPS_DE_POUCE = [
    'Que veut votre personnage, là, tout de suite ? Écrivez sa première phrase de dialogue ou de pensée.',
    'Décrivez le lieu avec trois sens : ce qu’on y voit, ce qu’on y entend, ce qu’on y sent.',
    'Qu’est-ce qui pourrait mal tourner dans cette scène ? Écrivez le premier petit grain de sable.',
    'Quelle peur votre personnage cache-t-il aux autres ? Montrez-la par un geste, pas par une explication.',
    'Faites parler quelqu’un d’inattendu dans la scène : que dit-il que personne n’attendait ?',
    'Que s’est-il passé juste avant ce chapitre ? Écrivez deux phrases de rappel, vous pourrez les couper ensuite.',
    'Quel objet pourrait changer de main dans ce chapitre, et que signifierait ce geste ?',
    'Écrivez la scène du point de vue de l’autre personnage. Qu’est-ce qui change ?',
    'Finissez le chapitre sur une question, pas sur une réponse. Laquelle ?',
    'Si cette scène devait tenir en une image, laquelle serait-ce ? Décrivez-la.',
    'Quelle règle de ce monde est mise à l’épreuve ici ? Qui la remet en cause ?',
    'Écrivez un silence : que se passe-t-il quand plus personne ne parle ?',
    'Qu’est-ce que vos personnages ne se disent pas ? Faites-le sentir sans le dire.',
    'Changez le rythme : trois phrases très courtes, puis une longue.',
    'Reprenez la dernière phrase écrite et prolongez-la d’un seul détail concret.'
  ];
  var PLAN = [
    ['Situation', 'Où sommes-nous, qui est là, que veut-on ?'],
    ['Obstacle', 'Qu’est-ce qui empêche d’obtenir ce que l’on veut ?'],
    ['Choix', 'Quelle décision, même petite, prend le personnage ?'],
    ['Conséquence', 'Qu’est-ce qui a changé à la fin du chapitre ?']
  ];

  // ------------------------------------------------------------------ demande prête à copier (le lecteur la colle où il veut)
  function demande(b, i, mode, portes, cfg) {
    cfg = cfg || { contexte: 'j’écris ma propre suite', origine: 'le tome précédent' };
    var p = b.porte && portes[b.porte], c = b.chapitres[i] || { titre: '', texte: '' }, L = [];
    L.push('Je suis lecteur du « Cycle du Caillou Bleu » de Valentin Richaud et ' + cfg.contexte + ' dans l’atelier du lecteur.');
    if (p) L.push('Porte choisie à la fin de ' + cfg.origine + ' : « ' + p.titre + ' ». Résumé : ' + p.resume);
    else L.push('Je n’ai pas encore choisi de porte. Les portes proposées sont : ' + portes.filter(Boolean).map(function (x) { return x.titre; }).join(' ; ') + '.');
    if (p && p.lien && /la-cle-de-lautre/.test(p.lien.href)) L.push('Pour cette porte, je dialogue avec toi à l’aide de la clé de dialogue du Tome 3 (' + p.lien.href + ').');
    if (b.titre) L.push('Titre de mon texte : ' + b.titre + '.');
    if (b.ambiance) L.push('Ambiance voulue : ' + b.ambiance + '.');
    if (b.carnet && b.carnet.trim()) L.push('Mon carnet (personnages, lieux, règles du monde) :\n' + b.carnet.trim().slice(0, 3000));
    L.push('Chapitre ' + (i + 1) + (c.titre ? ' — ' + c.titre : '') + ' :\n' + (c.texte.trim() ? c.texte.trim().slice(0, 12000) : '(pas encore écrit)'));
    if (mode === 'relecture') L.push('Consigne : relis ce chapitre en lecteur bienveillant. Dis-moi ce qui fonctionne, ce qui est confus, ce que je pourrais resserrer. Ne réécris pas à ma place et n’ajoute aucun passage : je garde la plume.');
    else if (mode === 'questions') L.push('Consigne : pose-moi cinq questions qui m’aident à avancer dans ce chapitre (motivation, obstacle, ambiance, conséquence). Ne donne pas de réponses et n’écris pas de texte à ma place.');
    else L.push('Consigne : propose-moi trois pistes différentes (deux phrases chacune) pour continuer ce chapitre. Je choisirai et j’écrirai moi-même la suite.');
    return L.join('\n\n');
  }

  // ------------------------------------------------------------------ interface
  function el(tag, attrs, texte) { var e = document.createElement(tag); if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (texte != null) e.textContent = texte; return e; }
  var idxPouce = Math.floor(Math.random() * COUPS_DE_POUCE.length);

  /* Panneau d'aide d'un chapitre. ctx : { c (chapitre), i, brouillon(), portes, inserer(texte), statut(t), copier(t) } */
  function panneau(ctx) {
    var d = el('details', { 'class': 'aide' });
    d.appendChild(el('summary', null, 'Aide à l’écriture — chapitre ' + (ctx.i + 1)));
    var corps = el('div', { 'class': 'aide-corps' });
    corps.appendChild(el('p', { 'class': 'doux' }, 'Tout se passe sur votre appareil. Ces outils proposent, vous décidez : rien n’est ajouté à votre texte sans votre clic.'));
    var rang = el('div', { 'class': 'rang' });
    var sortie = el('div', { 'class': 'aide-sortie', 'aria-live': 'polite' });

    function montrer(titre, lignes, boutonInserer) {
      sortie.textContent = '';
      sortie.appendChild(el('p', { 'class': 'aide-titre' }, titre));
      var ul = el('ul'); lignes.forEach(function (x) { ul.appendChild(el('li', null, x)); }); sortie.appendChild(ul);
      if (boutonInserer) {
        var bi = el('button', { 'class': 'btn sec', type: 'button' }, 'Ajouter cette question en note dans mon texte');
        bi.addEventListener('click', function () { ctx.inserer('\n[Note à moi-même : ' + boutonInserer + ']\n'); ctx.statut('Note ajoutée à la fin du chapitre : supprimez-la quand vous n’en avez plus besoin.'); });
        sortie.appendChild(bi);
      }
    }
    var b1 = el('button', { 'class': 'btn sec', type: 'button' }, 'Un coup de pouce');
    b1.addEventListener('click', function () { idxPouce = (idxPouce + 1) % COUPS_DE_POUCE.length; montrer('Pour débloquer l’écriture', [COUPS_DE_POUCE[idxPouce]], COUPS_DE_POUCE[idxPouce]); });
    var b2 = el('button', { 'class': 'btn sec', type: 'button' }, 'Plan en 4 temps');
    b2.addEventListener('click', function () { montrer('Un chapitre en quatre temps (facultatif)', PLAN.map(function (x) { return x[0] + ' — ' + x[1]; })); });
    var b3 = el('button', { 'class': 'btn sec', type: 'button' }, 'Relire ce chapitre');
    b3.addEventListener('click', function () { montrer('Relecture automatique (à titre indicatif)', conseils(analyser(ctx.c.texte))); });
    rang.appendChild(b1); rang.appendChild(b2); rang.appendChild(b3);
    corps.appendChild(rang);

    corps.appendChild(el('p', { 'class': 'lbl' }, 'Demander un avis à l’IA de votre choix'));
    corps.appendChild(el('p', { 'class': 'doux' }, 'Ces boutons copient une demande toute prête (avec votre porte, votre carnet et ce chapitre). Rien n’est envoyé d’ici : vous la collez vous-même dans l’IA que vous voulez. Les demandes suggèrent des pistes, vous gardez la plume.'));
    var rang2 = el('div', { 'class': 'rang' });
    [['questions', 'Copier : « pose-moi des questions »'], ['relecture', 'Copier : « relis mon chapitre »'], ['suite', 'Copier : « trois pistes pour la suite »']].forEach(function (m) {
      var b = el('button', { 'class': 'btn sec', type: 'button' }, m[1]);
      b.addEventListener('click', function () { ctx.copier(demande(ctx.brouillon(), ctx.i, m[0], ctx.portes, ctx.cfg), 'Demande copiée : collez-la dans l’IA de votre choix.'); });
      rang2.appendChild(b);
    });
    corps.appendChild(rang2);
    corps.appendChild(sortie);
    d.appendChild(corps);
    return d;
  }

  /* Bloc général : objectif de mots, avancement et sprint d'écriture. ctx : { mots(), statut(t) } */
  function global(zone, ctx) {
    zone.textContent = '';
    var etat = { fin: 0, depart: 0, timer: null, duree: 0 };
    var prog = el('p', { 'class': 'aide-prog' });
    var chrono = el('p', { 'class': 'aide-chrono' });
    var rang = el('div', { 'class': 'rang' });
    function majProg(obj) {
      var n = ctx.mots();
      prog.textContent = obj > 0 ? n + ' / ' + obj + ' mots (' + Math.min(100, Math.round(100 * n / obj)) + ' %)' : n + ' mots écrits. Vous pouvez fixer un objectif ci-dessus, pour vous encourager, jamais pour vous presser.';
    }
    function arreter(fini) {
      clearInterval(etat.timer); etat.timer = null;
      var ecrits = Math.max(0, ctx.mots() - etat.depart);
      chrono.textContent = fini ? 'Sprint terminé : ' + ecrits + ' mots en ' + etat.duree + ' min. Bravo, respirez un instant.' : 'Sprint arrêté : ' + ecrits + ' mots écrits.';
      if (fini) ctx.statut('Sprint terminé : ' + ecrits + ' mots en ' + etat.duree + ' minutes.');
      bs.forEach(function (b) { b.disabled = false; }); stop.hidden = true;
    }
    var bs = [10, 15, 25].map(function (min) {
      var b = el('button', { 'class': 'btn sec', type: 'button' }, 'Sprint ' + min + ' min');
      b.addEventListener('click', function () {
        etat.duree = min; etat.depart = ctx.mots(); etat.fin = Date.now() + min * 60000;
        bs.forEach(function (x) { x.disabled = true; }); stop.hidden = false;
        function tic() {
          var reste = Math.max(0, Math.round((etat.fin - Date.now()) / 1000));
          chrono.textContent = 'Sprint en cours : ' + Math.floor(reste / 60) + ' min ' + (reste % 60 < 10 ? '0' : '') + (reste % 60) + ' s · ' + Math.max(0, ctx.mots() - etat.depart) + ' mots écrits';
          if (reste <= 0) arreter(true);
        }
        tic(); etat.timer = setInterval(tic, 1000);
      });
      return b;
    });
    var stop = el('button', { 'class': 'btn sec', type: 'button' }, 'Arrêter le sprint'); stop.hidden = true;
    stop.addEventListener('click', function () { arreter(false); });
    rang.appendChild(el('span', { 'class': 'lbl' }, 'Sprint d’écriture : écrivez sans vous relire, sans effacer.'));
    bs.forEach(function (b) { rang.appendChild(b); }); rang.appendChild(stop);
    zone.appendChild(prog); zone.appendChild(rang); zone.appendChild(chrono);
    return { maj: majProg };
  }

  var API = { analyser: analyser, conseils: conseils, demande: demande, panneau: panneau, global: global, COUPS_DE_POUCE: COUPS_DE_POUCE };
  racine.AideEcriture = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
