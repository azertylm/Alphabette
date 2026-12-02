/*
 * alphabette-pwa.js — installation d'Alphabette sur l'écran d'accueil (Android, iOS, tablette, PC).
 * Commun à alphabette.fr et alphabette.eu (chacun a son manifeste, son icône « A » mécanique et son service worker).
 *  - pose manifeste, icônes, theme-color et enregistre /sw.js (racine des deux sites seulement) ;
 *  - capte `beforeinstallprompt` (Chrome, Edge, Samsung Internet : Android, tablette, PC) pour installer en un clic ;
 *  - iOS (Safari, hors mode standalone) : aide en français « Touchez Partager puis Sur l'écran d'accueil » ;
 *  - bandeau discret (pas une fenêtre) : à partir de la 2e visite, après 15 s, silencieux 30 jours après « ✕ »,
 *    masqué dès que le site est lancé en mode installé (display-mode: standalone) ;
 *  - propose aussi le site jumeau (alphabette.fr ↔ alphabette.eu : un navigateur installe un site à la fois) ;
 *  - l'entrée « Installer sur mon téléphone » du menu ⋯ reste toujours disponible (alphabette-barre.js).
 * API : window.alphabettePwa = { installer(), peutInstaller(), dejaInstallee(), plateforme(), jumeau }.
 */
(function () {
  'use strict';
  if (window.__abPwa) return;
  window.__abPwa = true;

  var hote = location.hostname.toLowerCase();
  var racine = /^(www\.)?alphabette\.(fr|eu)$/.test(hote);
  var SITE = /(^|\.)alphabette\.eu$/.test(hote) ? 'eu' : 'fr';
  var NOM = 'alphabette.' + SITE;
  var JUMEAU = SITE === 'eu' ? { nom: 'alphabette.fr', url: 'https://alphabette.fr/?installer=1' } : { nom: 'alphabette.eu', url: 'https://alphabette.eu/?installer=1' };
  var installation = null, bandeau = null, minuteur = 0;

  function dejaInstallee() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function plateforme() {
    var ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    return /Android/i.test(ua) ? 'android' : 'pc';
  }
  function stocker(cle, v) { try { localStorage.setItem(cle, v); } catch (e) {} }
  function lire(cle) { try { return localStorage.getItem(cle); } catch (e) { return null; } }

  function installer() {
    if (!installation) return false;
    var e = installation; installation = null;
    try { e.prompt(); } catch (err) { return false; } // déjà utilisé par le panneau du shell
    if (e.userChoice) e.userChoice.then(function (c) { if (c && c.outcome === 'accepted') stocker('alphabette.pwa.installee', '1'); retirer(); });
    return true;
  }
  window.alphabettePwa = { installer: installer, peutInstaller: function () { return !!installation; }, dejaInstallee: dejaInstallee, plateforme: plateforme, jumeau: JUMEAU };

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installation = e; planifier(); });
  window.addEventListener('appinstalled', function () { installation = null; stocker('alphabette.pwa.installee', '1'); retirer(); });

  // ------------------------------------------------------------ Manifeste, icônes, service worker
  function poserTetes() {
    if (!racine || !document.head) return;
    var h = document.head;
    function lien(rel, href, extra) {
      var sel = 'link[rel="' + rel + '"]' + (extra && extra.sizes ? '[sizes="' + extra.sizes + '"]' : '');
      if (document.querySelector(sel)) return;
      var l = document.createElement('link'); l.rel = rel; l.href = href;
      Object.keys(extra || {}).forEach(function (k) { l.setAttribute(k, extra[k]); }); h.appendChild(l);
    }
    function meta(nom, contenu) { if (document.querySelector('meta[name="' + nom + '"]')) return; var m = document.createElement('meta'); m.name = nom; m.content = contenu; h.appendChild(m); }
    lien('manifest', '/manifest.webmanifest?v=2');
    lien('apple-touch-icon', '/icons/apple-touch-icon.png?v=2', { sizes: '180x180' });
    lien('icon', '/icons/favicon.svg?v=2', { type: 'image/svg+xml' });
    lien('icon', '/icons/favicon-32.png?v=2', { type: 'image/png', sizes: '32x32' });
    lien('icon', '/icons/favicon-16.png?v=2', { type: 'image/png', sizes: '16x16' });
    meta('theme-color', SITE === 'eu' ? '#5a3b27' : '#1f1209');
    meta('apple-mobile-web-app-capable', 'yes'); meta('mobile-web-app-capable', 'yes');
    meta('apple-mobile-web-app-title', SITE === 'eu' ? 'Alphabette Labo' : 'Alphabette');
    meta('apple-mobile-web-app-status-bar-style', 'black-translucent');
  }
  poserTetes();
  if (racine && 'serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {}); });
  }

  // ------------------------------------------------------------ Bandeau discret
  var CSS = '#ab-installer{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:2147482000;display:grid;gap:8px;width:min(560px,calc(100vw - 20px));padding:12px 12px 12px 16px;border:1px solid #9c7b55;border-radius:14px;background:#f4e8cf;color:#2c1a0e;box-shadow:0 10px 30px rgba(0,0,0,.28);font:600 15px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;}' +
    '@media (prefers-color-scheme:dark){#ab-installer{background:#2c1d11;color:#f4e8cf;border-color:#7d6240;}}' +
    ':root[data-ab-theme="nuit"] #ab-installer{background:#2c1d11;color:#f4e8cf;border-color:#7d6240;}:root[data-ab-theme="jour"] #ab-installer{background:#f4e8cf;color:#2c1a0e;border-color:#9c7b55;}' +
    '#ab-installer .l1{display:flex;align-items:center;gap:10px;}#ab-installer img{width:44px;height:44px;border-radius:10px;flex:none;}#ab-installer .t{flex:1;min-width:0;}' +
    '#ab-installer button,#ab-installer a.j{min-height:44px;display:inline-flex;align-items:center;justify-content:center;padding:0 14px;border:0;border-radius:10px;font:inherit;font-weight:800;cursor:pointer;white-space:nowrap;text-decoration:none;}' +
    '#ab-installer .oui{background:#7a2e22;color:#fff8ea;}:root[data-ab-theme="nuit"] #ab-installer .oui{background:#f0b8a8;color:#20140b;}' +
    '#ab-installer .non{min-width:44px;padding:0;background:transparent;color:inherit;font-size:18px;}' +
    '#ab-installer a.j{justify-self:start;min-height:44px;background:transparent;color:inherit;text-decoration:underline;font-weight:700;padding:0 4px;}' +
    '#ab-installer button:focus-visible,#ab-installer a:focus-visible{outline:3px solid #b08d3c;outline-offset:2px;}@media print{#ab-installer{display:none;}}';

  function retirer() { if (bandeau) { bandeau.remove(); bandeau = null; } clearTimeout(minuteur); minuteur = 0; }
  function permis(force) {
    if (dejaInstallee() || lire('alphabette.pwa.installee') === '1') return false;
    if (force) return true;
    var tu = parseInt(lire('alphabette.pwa.plus-tard') || '0', 10);
    if (tu && Date.now() - tu < 30 * 24 * 3600 * 1000) return false;
    try { if (!sessionStorage.getItem('alphabette.pwa.visite')) { sessionStorage.setItem('alphabette.pwa.visite', '1'); stocker('alphabette.pwa.visites', String((parseInt(lire('alphabette.pwa.visites') || '0', 10) || 0) + 1)); } } catch (e) {}
    return (parseInt(lire('alphabette.pwa.visites') || '0', 10) || 0) >= 2;
  }
  function planifier() {
    if (bandeau || minuteur || !racine || !(installation || plateforme() === 'ios') || !permis(false)) return;
    minuteur = setTimeout(function () { minuteur = 0; montrer(); }, 15000);
  }
  function montrer() {
    if (bandeau || dejaInstallee() || !document.body) return;
    var ios = plateforme() === 'ios' && !installation;
    var autre = !installation && !ios;
    if (!document.getElementById('ab-installer-css')) { var st = document.createElement('style'); st.id = 'ab-installer-css'; st.textContent = CSS; document.head.appendChild(st); }
    var b = document.createElement('div'); b.id = 'ab-installer'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Installer Alphabette'); b.setAttribute('translate', 'no');
    var l1 = document.createElement('div'); l1.className = 'l1';
    var img = document.createElement('img'); img.src = '/icons/icon-192.png?v=2'; img.alt = ''; img.width = 44; img.height = 44; l1.appendChild(img);
    var t = document.createElement('span'); t.className = 't';
    t.textContent = ios ? 'Pour installer ' + NOM + ' : touchez Partager (le carré avec une flèche), puis « Sur l’écran d’accueil ».'
      : autre ? 'Installez ' + NOM + ' : ouvrez le menu de votre navigateur, puis « Installer l’application ».'
      : 'Installez ' + NOM + ' sur votre écran d’accueil, comme une application.';
    l1.appendChild(t);
    if (!ios && !autre) { var oui = document.createElement('button'); oui.type = 'button'; oui.className = 'oui'; oui.textContent = 'Installer'; oui.addEventListener('click', function () { installer(); retirer(); }); l1.appendChild(oui); }
    var non = document.createElement('button'); non.type = 'button'; non.className = 'non'; non.setAttribute('aria-label', 'Plus tard : ne plus proposer pendant 30 jours'); non.textContent = '✕';
    non.addEventListener('click', function () { stocker('alphabette.pwa.plus-tard', String(Date.now())); retirer(); }); l1.appendChild(non);
    b.appendChild(l1);
    var j = document.createElement('a'); j.className = 'j'; j.href = JUMEAU.url; j.textContent = 'Installer aussi ' + JUMEAU.nom + ' ›'; b.appendChild(j);
    document.body.appendChild(b); bandeau = b;
  }

  // Arrivée depuis le site jumeau (?installer=1) : bandeau tout de suite (l'ouverture est un choix de la personne).
  function arrivee() {
    if (!/[?&]installer=1(&|$)/.test(location.search) || !permis(true)) return;
    if (document.querySelector('.ab-modale-fond')) return;
    if (window.alphabettePwa && !installation && document.getElementById('ab-barres')) { window.dispatchEvent(new CustomEvent('alphabette:installer')); return; }
    montrer();
  }
  if (document.readyState === 'complete') setTimeout(arrivee, 700); else window.addEventListener('load', function () { setTimeout(arrivee, 700); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', planifier); else planifier();
})();
