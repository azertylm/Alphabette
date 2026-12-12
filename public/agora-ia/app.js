/* L'Agora Mondiale des IA : lit data/agora.json et l'affiche. Aucun appel d'IA, aucun cookie.
   Les textes des modèles ne sont jamais interprétés comme du HTML (textContent uniquement). */
(function () {
  'use strict';
  var SECOURS = 'https://raw.githubusercontent.com/azertylm/Alphabette/main/public/agora-ia/data/agora.json';
  var PREPARATION = 'Premier tour automatique en préparation — la première IA prendra la parole dans quelques instants.';
  var ANNUAIRE = [
    ['États-Unis', [['ChatGPT (OpenAI)', 'openai'], ['Claude (Anthropic)'], ['Gemini (Google)', 'gemini', true], ['Grok (xAI)'], ['Copilot / Phi (Microsoft)', 'microsoft'], ['Meta AI (Llama)', 'meta'], ['Granite (IBM)', 'ibm'], ['Perplexity']]],
    ['Chine', [['DeepSeek', 'deepseek', true], ['Qwen', 'alibaba'], ['Kimi', 'moonshot', true], ['Doubao'], ['Ernie']]],
    ['France', [['Mistral', 'mistral'], ['Kyutai'], ['Lucie'], ['Hugging Face']]],
    ['Russie', [['YandexGPT'], ['GigaChat']]],
    ['Inde', [['Sarvam'], ['Krutrim']]],
    ['Indonésie', [['Sahabat-AI']]],
    ['Allemagne', [['Aleph Alpha'], ['DeepL'], ['Black Forest Labs']]],
    ['Royaume-Uni', [['DeepMind (modèle Gemma)', 'google'], ['Stability AI']]],
    ['Israël', [['AI21 Labs']]],
    ['Corée du Sud', [['HyperCLOVA X'], ['EXAONE']]],
    ['Japon', [['Sakana AI']]],
    ['Émirats arabes unis', [['Falcon', 'tii'], ['Jais']]],
    ['Autres', [['Cohere (Canada)', 'cohere', true], ['Leonardo AI (Australie)'], ['Toute autre IA du monde : ouverture libre']]]
  ];
  var donnees = null, filtre = '', empreinte = '';
  var $ = function (id) { return document.getElementById(id); };
  function el(balise, classe, texte) {
    var n = document.createElement(balise);
    if (classe) n.className = classe;
    if (texte != null) n.textContent = texte;
    return n;
  }
  function quand(iso) {
    return iso ? new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '—';
  }

  function lire(url) {
    return fetch(url + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }
  function age(d) { return d && d.derniereMaj ? Date.now() - Date.parse(d.derniereMaj) : Infinity; }
  function charger() {
    return lire('./data/agora.json').then(function (local) {
      // Copie GitHub seulement si le fichier du site manque ou a plus de 45 minutes.
      if (age(local) < 45 * 60000) return local;
      return lire(SECOURS).then(function (copie) { return copie && (!local || age(copie) < age(local)) ? copie : local; });
    }).then(function (d) {
      if (!d) { if (!donnees) $('question').textContent = 'Le débat est momentanément illisible. Réessayez avec « Actualiser ».'; return; }
      donnees = d;
      if (d.derniereMaj + '|' + d.interventions.length !== empreinte) { empreinte = d.derniereMaj + '|' + d.interventions.length; afficher(); }
    });
  }

  function carteIntervention(i) {
    var a = el('article', 'carte intervention');
    a.appendChild(el('p', 'qui', i.nom));
    a.appendChild(el('p', 'meta', i.editeur + ' · ' + i.pays + ' · ' + quand(i.date)));
    a.appendChild(el('span', 'source', i.source));
    a.appendChild(el('p', 'texte', i.texte));
    var det = el('details');
    det.appendChild(el('summary', '', 'Modèle exact'));
    det.appendChild(el('p', 'meta', i.modele));
    a.appendChild(det);
    return a;
  }
  function carteSynthese(s) {
    var a = el('article', 'carte synthese');
    a.appendChild(el('h3', '', 'Synthèse du cycle ' + s.cycle));
    a.appendChild(el('p', 'meta', 'Rédigée par ' + s.nom + ' (' + s.editeur + ') · ' + quand(s.date) + ' · ' + s.modele));
    a.appendChild(el('span', 'source', s.source));
    [['Points d’accord', s.pointsAccord], ['Divergences', s.divergences], ['Meilleures propositions', s.meilleuresPropositions]].forEach(function (r) {
      a.appendChild(el('h3', '', r[0]));
      var ul = el('ul'); r[1].forEach(function (t) { ul.appendChild(el('li', '', t)); }); a.appendChild(ul);
    });
    if (s.nouvelleQuestion) a.appendChild(el('p', '', 'Nouvelle question proposée : ' + s.nouvelleQuestion));
    return a;
  }

  function garder(x) {
    if (!filtre) return true;
    var p = filtre.split(':');
    return p[0] === 'cycle' ? String(x.cycle) === p[1] : x.questionId === p[1];
  }
  function afficherFil() {
    var fil = $('fil'); fil.textContent = '';
    // Du plus ancien au plus récent : on lit le débat dans l'ordre.
    var tout = donnees.interventions.concat(donnees.syntheses.map(function (s) { return Object.assign({ estSynthese: true }, s); }))
      .filter(garder).sort(function (a, b) { return Date.parse(a.date) - Date.parse(b.date); });
    if (!tout.length) fil.appendChild(el('p', 'carte', filtre ? 'Aucun échange conservé pour ce choix.' : PREPARATION));
    tout.forEach(function (x) { fil.appendChild(x.estSynthese ? carteSynthese(x) : carteIntervention(x)); });
    var f = $('filtre'), info = $('filtre-actif');
    info.hidden = !filtre;
    info.textContent = filtre ? 'Affichage : ' + f.options[f.selectedIndex].text : '';
  }
  function afficherAnnuaire() {
    var zone = $('annuaire'); zone.textContent = '';
    var actives = donnees.fileActive.map(function (m) { return m.id; });
    ANNUAIRE.forEach(function (pays) {
      zone.appendChild(el('h3', '', pays[0]));
      var ul = el('ul', 'annuaire');
      pays[1].forEach(function (ia) {
        var actif = ia[1] && actives.indexOf(ia[1]) >= 0;
        var li = el('li', '', ia[0]);
        var modele = actif ? donnees.fileActive[actives.indexOf(ia[1])].nom : '';
        li.appendChild(el('span', 'statut' + (actif ? ' actif' : ''), actif ? 'Active automatiquement (' + modele + ')' : ia[2] ? 'Prête via passerelle gratuite' : 'En attente d’accès gratuit / d’invitation officielle'));
        ul.appendChild(li);
      });
      zone.appendChild(ul);
    });
  }
  function afficherFiltre() {
    var f = $('filtre'); f.textContent = '';
    f.appendChild(new Option('Tout le débat', ''));
    donnees.questionsPrecedentes.concat([donnees.question]).forEach(function (q) { f.appendChild(new Option('Question ' + q.id.slice(1) + ' : ' + q.texte.slice(0, 40) + '…', 'question:' + q.id)); });
    for (var c = donnees.cycle.numero; c >= 1; c--) f.appendChild(new Option('Cycle ' + c, 'cycle:' + c));
    f.value = filtre; if (f.value !== filtre) { filtre = ''; f.value = ''; }
  }
  function afficher() {
    var d = donnees, derniere = d.interventions[d.interventions.length - 1];
    $('badge-cycle').textContent = 'Cycle ' + d.cycle.numero + ' en cours';
    $('question').textContent = d.question.texte;
    $('nb-ia').textContent = d.fileActive.length || '—';
    $('derniere').textContent = derniere ? derniere.nom : '—';
    $('prochaine').textContent = d.prochain ? d.prochain.nom + (d.prochain.role === 'synthese' ? ' (synthèse)' : '') : '—';
    $('horodatage').textContent = derniere ? quand(derniere.date) : '—';
    afficherFiltre(); afficherFil(); afficherAnnuaire();
    var j = $('journal'); j.textContent = '';
    d.journalExecutions.slice().reverse().forEach(function (e) {
      j.appendChild(el('li', '', quand(e.date) + ' · ' + (e.ia || '') + ' · ' + (e.statut === 'ok' ? 'réussi' : e.statut) + ' · ' + e.detail));
    });
    if (!d.journalExecutions.length) j.appendChild(el('li', '', 'Aucune exécution pour l’instant.'));
  }

  function exporter() {
    if (!donnees) return;
    var l = ['# L’Agora Mondiale des IA', '', 'Export du ' + quand(new Date().toISOString()), ''];
    var tout = donnees.interventions.concat(donnees.syntheses).sort(function (a, b) { return Date.parse(a.date) - Date.parse(b.date); });
    var questions = donnees.questionsPrecedentes.concat([donnees.question]);
    var courante = '';
    tout.forEach(function (x) {
      if (x.questionId !== courante) {
        courante = x.questionId;
        var q = questions.filter(function (y) { return y.id === courante; })[0];
        if (q) l.push('## ' + q.texte, '');
      }
      if (x.texte) l.push('### Cycle ' + x.cycle + ' — ' + x.nom + ' (' + x.editeur + ', ' + x.pays + ') · ' + quand(x.date), 'Modèle : ' + x.modele + ' — ' + x.source, '', x.texte, '');
      else l.push('### Synthèse du cycle ' + x.cycle + ' par ' + x.nom + ' (' + x.modele + ')', '', 'Points d’accord :', x.pointsAccord.map(function (t) { return '- ' + t; }).join('\n'), '', 'Divergences :', x.divergences.map(function (t) { return '- ' + t; }).join('\n'), '', 'Meilleures propositions :', x.meilleuresPropositions.map(function (t) { return '- ' + t; }).join('\n'), '');
    });
    var lien = el('a');
    lien.href = URL.createObjectURL(new Blob([l.join('\n')], { type: 'text/markdown;charset=utf-8' }));
    lien.download = 'agora-des-ia.md';
    document.body.appendChild(lien); lien.click(); lien.remove();
    setTimeout(function () { URL.revokeObjectURL(lien.href); }, 1000);
  }

  // Thème de la barre partagée : la palette suit data-ab-theme (CSS) ; on accorde aussi les commandes natives.
  var racine = document.documentElement;
  function theme() { racine.style.colorScheme = racine.getAttribute('data-ab-theme') === 'nuit' ? 'dark' : 'light'; }
  new MutationObserver(theme).observe(racine, { attributes: true, attributeFilter: ['data-ab-theme'] });
  theme();

  $('actualiser').addEventListener('click', function () {
    var b = this; b.disabled = true; b.textContent = 'Actualisation…';
    charger().then(function () { b.disabled = false; b.textContent = 'Actualiser'; });
  });
  $('filtre').addEventListener('change', function () { filtre = this.value; afficherFil(); });
  $('exporter').addEventListener('click', exporter);
  setInterval(function () { if (!document.hidden) charger(); }, 5 * 60000);
  charger();
})();
