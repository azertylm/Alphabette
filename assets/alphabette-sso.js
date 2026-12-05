/*
 * alphabette-sso.js — connexion partagée entre alphabette.fr, alphabette.eu et les applications de l'écosystème.
 * Chargé dans <head> du hub (sync) et par alphabette-barre.js sur toutes les autres pages. Voir /sso/index.html.
 */
(function () {
  'use strict';
  if (window.__abSso) return;
  window.__abSso = true;
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  (function sso() {
    var CLE_M = 'alphabette.membre', COOKIE_M = 'ab_membre', ESSAI = 'alphabette.sso.essai', NONCE = 'alphabette.sso.nonce';
    var hote = location.hostname.toLowerCase();
    var dom = (hote.match(/(?:^|\.)(alphabette\.(?:fr|eu))$/) || [])[1];
    function ecrireMembre(m) {
      var json = JSON.stringify(m);
      try { localStorage.setItem(CLE_M, json); } catch (e) {}
      try { document.cookie = COOKIE_M + '=' + encodeURIComponent(json) + '; Path=/; Max-Age=' + (400 * 24 * 3600) + '; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '') + (dom ? '; Domain=.' + dom : ''); } catch (e) {}
    }
    function membreLocal() {
      var m = null;
      try { var c = document.cookie.match(/(?:^|; )ab_membre=([^;]*)/); if (c) m = JSON.parse(decodeURIComponent(c[1])); } catch (e) { m = null; }
      if (!m) { try { m = JSON.parse(localStorage.getItem(CLE_M) || 'null'); } catch (e) { m = null; } }
      return m && typeof m.prenom === 'string' && m.prenom.trim() && !(m.jusquau && Date.parse(m.jusquau) < Date.now()) ? m : null;
    }
    function decoder(b64) { b64 = b64.replace(/-/g, '+').replace(/_/g, '/'); while (b64.length % 4) b64 += '='; return JSON.parse(decodeURIComponent(escape(atob(b64)))); }
    function assainir(m) {
      if (!m || typeof m !== 'object' || typeof m.prenom !== 'string') return null;
      var prenom = m.prenom.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 40);
      if (!prenom || ['fondateur', 'ami', 'invite'].indexOf(m.role) < 0) return null;
      var propre = { prenom: prenom, role: m.role, depuis: String(m.depuis || '').slice(0, 40), code: String(m.code || '').slice(0, 40) };
      if (typeof m.jusquau === 'string' && !isNaN(Date.parse(m.jusquau))) propre.jusquau = m.jusquau.slice(0, 40);
      return propre;
    }
    // Pass 12 mois partagé entre alphabette.fr et alphabette.eu (voir /sso/index.html) : un Pass reçu n'est
    // gardé qu'après vérification de son jeton signé par api/paiement.php, et n'écrase jamais le Pass encore
    // actif d'une autre application.
    function passLocal() {
      var p = null;
      try { var c = document.cookie.match(/(?:^|; )ab_pass=([^;]*)/); if (c) p = JSON.parse(decodeURIComponent(c[1])); } catch (e) { p = null; }
      if (!p) { try { p = JSON.parse(localStorage.getItem('alphabette_pass') || 'null'); } catch (e) { p = null; } }
      return p && typeof p.jeton === 'string' && typeof p.fin === 'number' && p.fin > Date.now() ? p : null;
    }
    function recevoirPass(p) {
      if (!p || typeof p.jeton !== 'string' || p.jeton.length > 600 || !/^[\w-]+\.[\w-]+$/.test(p.jeton)) return;
      var actuel = passLocal();
      if (actuel && actuel.jeton === p.jeton) return;
      fetch('https://alphabette.eu/api/paiement.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit', body: JSON.stringify({ action: 'verifier', jeton: p.jeton }) })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d || d.valide !== true || typeof d.fin !== 'number' || d.fin <= Date.now() || d.offre === 'decouverte') return;
          var v = { jeton: p.jeton, offre: String(d.offre || 'app'), app: d.app || null, app_nom: typeof p.app_nom === 'string' ? p.app_nom.replace(/[<>\u0000-\u001f]/g, '').slice(0, 60) : null, debut: Number(p.debut) || null, fin: d.fin };
          if (actuel && actuel.app && v.app && actuel.app !== v.app) return;
          var json = JSON.stringify(v);
          try { localStorage.setItem('alphabette_pass', json); } catch (e) {}
          try { document.cookie = 'ab_pass=' + encodeURIComponent(json) + '; Path=/; Max-Age=' + Math.max(60, Math.floor((v.fin - Date.now()) / 1000)) + '; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '') + (dom ? '; Domain=.' + dom : ''); } catch (e) {}
          window.dispatchEvent(new CustomEvent('alphabette:pass'));
        })
        .catch(function () {});
    }
    // 1) Retour de https://alphabette.fr/sso/ : #ab_sso=<inscription>&ab_n=<jeton>[&ab_pass=<Pass>][&ab_x=<ancre>]
    if (/[#&]ab_sso=/.test(location.hash)) {
      try {
        var f = new URLSearchParams(location.hash.slice(1));
        var attendu = sessionStorage.getItem(NONCE);
        sessionStorage.removeItem(NONCE);
        var m = f.get('ab_sso') && f.get('ab_sso') !== 'none' ? assainir(decoder(f.get('ab_sso'))) : null;
        if (attendu && f.get('ab_n') === attendu && m) { ecrireMembre(m); window.dispatchEvent(new CustomEvent('alphabette:membre')); }
        if (f.get('ab_pass')) { try { recevoirPass(decoder(f.get('ab_pass'))); } catch (e) {} }
        var x = f.get('ab_x') || '';
        history.replaceState(null, '', location.pathname + location.search + (/^#[\w\-\/.%=&]*$/.test(x) ? x : ''));
      } catch (e) {}
      return;
    }
    // 2) Personne d'inscrit ici : une seule demande à alphabette.fr (au plus tous les 30 jours).
    if (dom === 'fr' || local || window.top !== window.self || membreLocal()) return;
    if (/[?&]ab_sso=0/.test(location.search) || navigator.webdriver || /bot|crawl|spider|slurp|lighthouse|headless|prerender/i.test(navigator.userAgent)) return;
    try {
      var dernier = parseInt(localStorage.getItem(ESSAI) || '0', 10);
      if (dernier && Date.now() - dernier < 30 * 24 * 3600 * 1000) return;
      var n = ''; var a = new Uint8Array(12); (window.crypto || window.msCrypto).getRandomValues(a); for (var i = 0; i < a.length; i++) n += ('0' + a[i].toString(16)).slice(-2);
      sessionStorage.setItem(NONCE, n);
      localStorage.setItem(ESSAI, String(Date.now())); // posé avant de partir : jamais de boucle, même si le retour échoue
      location.replace('https://alphabette.fr/sso/?r=' + encodeURIComponent(location.origin + location.pathname + location.search) + '&n=' + n + (location.hash ? '&x=' + encodeURIComponent(location.hash) : ''));
    } catch (e) {}
  })();
})();
