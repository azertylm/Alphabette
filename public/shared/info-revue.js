/* InfoPerso — Revue du jour audio (Alphabette). Zéro tracking, tout reste sur l'appareil.
   Branché sur la page info.html : lit state / allArticles / loadLive existants. */
(function () {
  'use strict';
  var CLE = 'alphabette_info_audio_v1';
  var VITESSES = [0.85, 1, 1.2, 1.4];
  var prefs = { vitesse: 1, voix: '', minuteur: 0, duree: 'express', themes: [] };
  try { var p = JSON.parse(localStorage.getItem(CLE) || 'null'); if (p) for (var k in p) prefs[k] = p[k]; } catch (e) {}
  function sauver() { try { localStorage.setItem(CLE, JSON.stringify(prefs)); } catch (e) {} }

  var P = window.__infoPont || { state: { live: [], liveNote: '' }, allArticles: function () { return []; }, loadLive: function () {} };
  var synth = window.speechSynthesis;
  var file = [], idx = 0, morceaux = [], ci = 0, lecture = false, pause = false, jeton = 0, minuteurId = 0, totalCar = 1, faitCar = 0;
  var IA_TEXTE = null;

  function css() {
    var s = document.createElement('style');
    s.textContent =
      '#revue{border:1px solid var(--line);border-radius:14px;padding:16px;margin:0 0 18px;background:var(--bg-card,transparent);}' +
      '#revue h2{font-size:1.25rem;margin:0 0 4px;line-height:1.25;}' +
      '#revue .rv-sous{margin:0 0 12px;color:var(--text-dim);font-size:.95rem;line-height:1.45;}' +
      '#revue button,#revue select,#revue summary{min-height:48px;min-width:48px;font:inherit;cursor:pointer;}' +
      '#revue .rv-gros{width:100%;border-radius:14px;border:2px solid var(--signal);background:var(--signal);color:#fff;font-size:1.2rem;font-weight:700;padding:12px 18px;}' +
      '#revue .rv-btn{border-radius:12px;border:1px solid var(--line);background:transparent;color:var(--text);padding:8px 12px;font-size:1rem;}' +
      '#revue .rv-btn[aria-pressed=true],#revue .rv-btn.on{border-color:var(--signal);outline:2px solid var(--signal);}' +
      '#revue button:focus-visible,#revue select:focus-visible,#revue summary:focus-visible,#revue input:focus-visible{outline:3px solid var(--signal);outline-offset:2px;}' +
      '#revue .rv-barre{display:none;margin-top:14px;}#revue.rv-actif .rv-barre{display:block;}' +
      '#revue .rv-ctrl{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:10px 0;}' +
      '#revue .rv-prog{width:100%;height:10px;border-radius:6px;background:var(--line);overflow:hidden;}' +
      '#revue .rv-prog>span{display:block;height:100%;width:0;background:var(--signal);}' +
      '#revue .rv-sujets{list-style:none;margin:10px 0 0;padding:0;}' +
      '#revue .rv-sujets li{padding:10px 12px;border-radius:10px;font-size:1rem;line-height:1.4;border:1px solid transparent;}' +
      '#revue .rv-sujets li.en-cours{border-color:var(--signal);background:rgba(120,140,255,.14);font-weight:700;}' +
      '#revue details{margin-top:12px;border-top:1px solid var(--line);padding-top:6px;}' +
      '#revue summary{display:flex;align-items:center;font-weight:600;}' +
      '#revue .rv-ligne{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0;}' +
      '#revue label{font-size:.95rem;}' +
      '#revue .rv-note{font-size:.9rem;color:var(--text-dim);line-height:1.45;margin:8px 0 0;}' +
      '#revue input[type=password],#revue input[type=text]{min-height:48px;border-radius:10px;border:1px solid var(--line);background:transparent;color:var(--text);padding:0 10px;font:inherit;max-width:100%;}' +
      '@media (prefers-reduced-motion:reduce){#revue *{transition:none!important;scroll-behavior:auto!important;}}';
    document.head.appendChild(s);
  }

  function themesDispo() {
    var vus = {}, out = [];
    try { P.state.live.forEach(function (a) { if (!vus[a.category]) { vus[a.category] = 1; out.push(a.category); } }); } catch (e) {}
    return out;
  }
  function articlesDuJour() {
    var pool = [];
    try { pool = P.allArticles().filter(function (a) { return a.une !== false && a.title; }); } catch (e) {}
    if (prefs.themes.length) { var f = pool.filter(function (a) { return prefs.themes.indexOf(a.category) >= 0; }); if (f.length) pool = f; }
    pool.sort(function (x, y) { return (x.rang || 0) - (y.rang || 0); });
    return pool.slice(0, prefs.duree === 'complete' ? 12 : 5);
  }
  function phrases(t) {
    var m = String(t).replace(/\s+/g, ' ').trim().match(/[^.!?…]+[.!?…]*\s*/g) || [t];
    return m.map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function texteArticle(a) {
    var r = (IA_TEXTE && IA_TEXTE[a.id]) || a.snippet || '';
    return a.title.replace(/\.$/, '') + '. ' + String(r).slice(0, 700);
  }

  function meilleureVoix() {
    var vs = synth ? synth.getVoices().filter(function (v) { return /^fr/i.test(v.lang); }) : [];
    if (!vs.length) return null;
    if (prefs.voix) { var c = vs.filter(function (v) { return v.name === prefs.voix; })[0]; if (c) return c; }
    function score(v) { var s = 0; if (/fr-FR|fr_FR/i.test(v.lang)) s += 4; if (/natural|online|neural|premium|enhanced/i.test(v.name)) s += 6; if (/google|amelie|am[ée]lie|thomas|audrey|denise|henri|vivienne|remy|eloise/i.test(v.name)) s += 3; if (!v.localService) s += 1; return s; }
    return vs.sort(function (a, b) { return score(b) - score(a); })[0];
  }

  var R, $ = function (s) { return R.querySelector(s); };

  function majListe() {
    var ul = $('.rv-sujets'); ul.innerHTML = '';
    file.forEach(function (a, i) {
      var li = document.createElement('li');
      li.textContent = (i + 1) + '. ' + a.title; li.className = i === idx ? 'en-cours' : '';
      if (i === idx) li.setAttribute('aria-current', 'true');
      ul.appendChild(li);
    });
  }
  function majProg() {
    $('.rv-prog>span').style.width = Math.min(100, Math.round(100 * faitCar / totalCar)) + '%';
    $('.rv-prog').setAttribute('aria-valuenow', String(Math.min(100, Math.round(100 * faitCar / totalCar))));
    $('.rv-etat').textContent = file.length ? 'Sujet ' + (idx + 1) + ' sur ' + file.length : '';
    var b = $('.rv-pp'); b.textContent = lecture && !pause ? '⏸ Pause' : '▶ Lecture';
    b.setAttribute('aria-label', lecture && !pause ? 'Mettre en pause' : 'Lire la revue');
  }

  function parler() {
    if (!synth) return;
    var mon = ++jeton;
    if (idx >= file.length) { arreter(true); return; }
    if (!morceaux.length) { morceaux = phrases(texteArticle(file[idx])); ci = 0; }
    if (ci >= morceaux.length) { idx++; morceaux = []; ci = 0; majListe(); parler(); return; }
    var u = new SpeechSynthesisUtterance(morceaux[ci]);
    u.lang = 'fr-FR'; u.rate = prefs.vitesse;
    var v = meilleureVoix(); if (v) { u.voice = v; u.lang = v.lang; }
    u.onend = function () { if (mon !== jeton) return; faitCar += morceaux[ci].length; ci++; majProg(); parler(); };
    u.onerror = function (e) { if (mon !== jeton) return; if (e && (e.error === 'canceled' || e.error === 'interrupted')) return; ci++; parler(); };
    try { synth.cancel(); synth.speak(u); } catch (e) {}
    majProg();
  }

  function demarrer() {
    if (!synth) { $('.rv-msg').textContent = "La lecture à voix haute n'est pas disponible sur cet appareil : vous pouvez lire la revue ci-dessous."; $('.rv-msg').hidden = false; return; }
    file = articlesDuJour();
    if (!file.length) { $('.rv-msg').textContent = "Aucun sujet à lire pour le moment. Réessayez dans un instant."; $('.rv-msg').hidden = false; return; }
    $('.rv-msg').hidden = true;
    idx = 0; morceaux = []; ci = 0; faitCar = 0;
    totalCar = file.reduce(function (s, a) { return s + texteArticle(a).length; }, 0) || 1;
    lecture = true; pause = false; R.classList.add('rv-actif');
    majListe(); armerMinuteur(); parler();
  }
  function basculer() {
    if (!lecture) { demarrer(); return; }
    if (pause) { pause = false; try { synth.resume(); } catch (e) {} if (!synth.speaking) parler(); }
    else { pause = true; try { synth.pause(); } catch (e) {} }
    majProg();
  }
  function arreter(fin) {
    jeton++; try { synth && synth.cancel(); } catch (e) {}
    lecture = false; pause = false; clearTimeout(minuteurId);
    if (fin) { $('.rv-msg').textContent = 'La revue du jour est terminée.'; $('.rv-msg').hidden = false; }
    majProg();
  }
  function sujet(delta) {
    if (!lecture) return;
    idx = Math.max(0, Math.min(file.length - 1, idx + delta)); morceaux = []; ci = 0; pause = false;
    var avant = 0; for (var i = 0; i < idx; i++) avant += texteArticle(file[i]).length; faitCar = avant;
    majListe(); parler();
  }
  function saut(sec) {
    if (!lecture || !morceaux.length) return;
    var cps = 15 * prefs.vitesse, reste = Math.abs(sec) * cps, pas = sec > 0 ? 1 : -1, n = ci;
    while (reste > 0) { var cible = n + (pas > 0 ? 0 : -1); if (cible < 0 || cible >= morceaux.length) break; reste -= morceaux[cible].length; n += pas; }
    n = Math.max(0, Math.min(morceaux.length, n));
    if (n >= morceaux.length) { sujet(1); return; }
    for (var j = ci; j < n; j++) faitCar += morceaux[j].length;
    for (var j2 = ci - 1; j2 >= n; j2--) faitCar -= morceaux[j2].length;
    ci = n; parler();
  }
  function armerMinuteur() {
    clearTimeout(minuteurId);
    if (prefs.minuteur > 0) minuteurId = setTimeout(function () { arreter(false); $('.rv-msg').textContent = "Écoute terminée : arrêt automatique après " + prefs.minuteur + " minutes."; $('.rv-msg').hidden = false; }, prefs.minuteur * 60000);
  }

  /* ---- Synthèse IA optionnelle, via le coffre partagé alphabette_byok_v1 ---- */
  async function reformuler() {
    var msg = $('.rv-ia-msg'), B = window.AlphabetteByok, c = B && B.getActiveKey && B.getActiveKey();
    if (!c) { msg.textContent = "Aucune clé enregistrée : la revue locale reste complète. Vous pouvez en ajouter une dans « Confort, sauvegarde et avis »."; return; }
    var arts = articlesDuJour(); if (!arts.length) return;
    msg.textContent = 'Reformulation en cours…';
    var prompt = "Reformule chaque actualité en 2 phrases claires, posées, sans sensationnalisme, en français, pour une écoute audio. Réponds uniquement par un JSON de la forme {\"id\":\"texte\"}.\n" + JSON.stringify(arts.map(function (a) { return { id: a.id, titre: a.title, resume: a.snippet }; }));
    try {
      var txt = await appelIA(c, prompt), m = txt.match(/\{[\s\S]*\}/);
      IA_TEXTE = JSON.parse(m ? m[0] : txt);
      msg.textContent = 'Revue reformulée : elle sera lue dans ce style.';
    } catch (e) { IA_TEXTE = null; msg.textContent = "La reformulation n'a pas abouti. La revue locale est conservée."; }
  }
  async function appelIA(c, prompt) {
    var f = c.fournisseur, r, j;
    if (f === 'anthropic') {
      r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': c.cle, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: 'claude-3-5-haiku-latest', max_tokens: 1500, messages: [{ role: 'user', content: prompt }] }) });
      j = await r.json(); return j.content[0].text;
    }
    if (f === 'gemini') {
      r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=' + encodeURIComponent(c.cle), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) });
      j = await r.json(); return j.candidates[0].content.parts[0].text;
    }
    var url = { mistral: 'https://api.mistral.ai/v1/chat/completions', openai: 'https://api.openai.com/v1/chat/completions', openrouter: 'https://openrouter.ai/api/v1/chat/completions' }[f] || c.url;
    var modele = { mistral: 'mistral-small-latest', openai: 'gpt-4o-mini', openrouter: 'mistralai/mistral-small' }[f] || c.modele || 'llama3';
    var h = { 'content-type': 'application/json' }; if (c.cle) h.authorization = 'Bearer ' + c.cle;
    r = await fetch(url, { method: 'POST', headers: h, body: JSON.stringify({ model: modele, messages: [{ role: 'user', content: prompt }] }) });
    j = await r.json(); return j.choices[0].message.content;
  }

  function construire() {
    var main = document.querySelector('main.feed-wrap'); if (!main || document.getElementById('revue')) return;
    css();
    R = document.createElement('section'); R.id = 'revue'; R.setAttribute('aria-label', 'Revue du jour en audio');
    R.innerHTML =
      '<h2>Ma revue du jour</h2><p class="rv-sous">Écoutez les actualités du jour en quelques minutes, sans compte ni clé.</p>' +
      '<button type="button" class="rv-gros rv-lancer">▶ Lancer ma revue du jour</button>' +
      '<p class="rv-msg rv-note" role="status" hidden></p>' +
      '<div class="rv-barre" aria-label="Lecteur">' +
      '<div class="rv-prog" role="progressbar" aria-label="Progression de la revue" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div>' +
      '<p class="rv-note rv-etat" aria-live="polite"></p>' +
      '<div class="rv-ctrl"><button type="button" class="rv-btn rv-prec" aria-label="Sujet précédent">⏮</button><button type="button" class="rv-btn rv-m15" aria-label="Reculer de 15 secondes">↺ 15 s</button><button type="button" class="rv-btn rv-pp">⏸ Pause</button><button type="button" class="rv-btn rv-p15" aria-label="Avancer de 15 secondes">15 s ↻</button><button type="button" class="rv-btn rv-suiv" aria-label="Sujet suivant">⏭</button></div>' +
      '<div class="rv-ctrl rv-vit" role="group" aria-label="Vitesse de lecture"></div><ol class="rv-sujets"></ol></div>' +
      '<p class="rv-note rv-live" hidden></p>' +
      '<details><summary>Mes thèmes et sources</summary><div class="rv-ligne rv-themes" role="group" aria-label="Thèmes"></div><div class="rv-ligne"><button type="button" class="rv-btn rv-d1">Express · 3 min</button><button type="button" class="rv-btn rv-d2">Complète · 8 min</button></div><p class="rv-note">Pour ajouter vos propres flux RSS, utilisez le bouton « ? » en haut du fil.</p></details>' +
      '<details><summary>Audio et minuteur</summary><div class="rv-ligne"><label for="rv-voix">Voix</label><select id="rv-voix"></select></div><div class="rv-ligne"><label for="rv-min">Arrêt automatique</label><select id="rv-min"><option value="0">Aucun</option><option value="10">10 minutes</option><option value="20">20 minutes</option></select></div></details>' +
      '<details><summary>Synthèse IA (clé libre, optionnelle)</summary><p class="rv-note">Sans clé, la revue locale fonctionne très bien. Avec une clé (Mistral recommandé, OpenAI, Claude, Gemini, OpenRouter ou serveur local), la revue peut être reformulée dans un style plus posé. La clé reste sur cet appareil.</p><div class="rv-ligne"><button type="button" class="rv-btn rv-ia">Reformuler ma revue</button></div><p class="rv-note rv-ia-msg" role="status"></p></details>';
    main.insertBefore(R, main.firstChild);

    VITESSES.forEach(function (v) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'rv-btn'; b.textContent = v + '×'; b.setAttribute('aria-pressed', String(prefs.vitesse === v)); b.setAttribute('aria-label', 'Vitesse ' + v);
      b.onclick = function () { prefs.vitesse = v; sauver(); [].forEach.call(R.querySelectorAll('.rv-vit button'), function (x) { x.setAttribute('aria-pressed', String(x === b)); }); if (lecture && !pause) parler(); };
      $('.rv-vit').appendChild(b);
    });
    function dureeUI() { $('.rv-d1').classList.toggle('on', prefs.duree !== 'complete'); $('.rv-d2').classList.toggle('on', prefs.duree === 'complete'); }
    $('.rv-d1').onclick = function () { prefs.duree = 'express'; sauver(); dureeUI(); }; $('.rv-d2').onclick = function () { prefs.duree = 'complete'; sauver(); dureeUI(); }; dureeUI();
    $('#rv-min').value = String(prefs.minuteur); $('#rv-min').onchange = function () { prefs.minuteur = +this.value; sauver(); if (lecture) armerMinuteur(); };
    function voixUI() {
      var s = $('#rv-voix'), vs = synth ? synth.getVoices().filter(function (v) { return /^fr/i.test(v.lang); }) : [];
      s.innerHTML = '<option value="">Automatique (la plus naturelle)</option>'; vs.forEach(function (v) { var o = document.createElement('option'); o.value = v.name; o.textContent = v.name; s.appendChild(o); }); s.value = prefs.voix;
    }
    voixUI(); if (synth) synth.onvoiceschanged = voixUI;
    $('#rv-voix').onchange = function () { prefs.voix = this.value; sauver(); };
    function themesUI() {
      var box = $('.rv-themes'); box.innerHTML = '';
      themesDispo().forEach(function (t) { var b = document.createElement('button'); b.type = 'button'; b.className = 'rv-btn'; b.textContent = t; b.setAttribute('aria-pressed', String(prefs.themes.indexOf(t) >= 0));
        b.onclick = function () { var i = prefs.themes.indexOf(t); if (i >= 0) prefs.themes.splice(i, 1); else prefs.themes.push(t); sauver(); themesUI(); }; box.appendChild(b); });
    }
    themesUI();
    function noteLive() {
      var n = $('.rv-live'), txt = P.state.liveNote || '';
      n.hidden = !txt; n.innerHTML = ''; if (txt) { n.appendChild(document.createTextNode(txt + ' ')); var b = document.createElement('button'); b.type = 'button'; b.className = 'rv-btn'; b.textContent = 'Réessayer'; b.onclick = function () { P.loadLive(); }; n.appendChild(b); }
      themesUI();
    }
    window.addEventListener('alphabette:info-live', noteLive); noteLive();
    $('.rv-lancer').onclick = demarrer; $('.rv-pp').onclick = basculer; $('.rv-prec').onclick = function () { sujet(-1); }; $('.rv-suiv').onclick = function () { sujet(1); };
    $('.rv-m15').onclick = function () { saut(-15); }; $('.rv-p15').onclick = function () { saut(15); }; $('.rv-ia').onclick = reformuler;
    window.addEventListener('pagehide', function () { try { synth && synth.cancel(); } catch (e) {} });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', construire); else construire();
})();
