/*! Capteur d'erreurs « privacy-first » d'Alphabette. À inclure : <script src="https://alphabette.eu/assets/alphabette-erreurs.js" data-app="mon-appli" defer></script>
 *  N'envoie que : nom de l'appli + message d'erreur nettoyé (sans e-mail, nombre, jeton, texte saisi, adresse). Pas de cookie, pas d'identifiant, pas de pile d'appels.
 *  Le serveur re-filtre tout (serveur/php/pilotage.php). Le trafic BYOK n'est jamais envoyé. */
(function () {
  'use strict';
  var s = document.currentScript, app = (s && s.getAttribute('data-app')) || '';
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(app)) return;
  var deja = {}, n = 0;
  function nettoyer(t) {
    t = String(t || '');
    return t.replace(/https?:\/\/[^\s"')]+/gi, '[url]').replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]')
      .replace(/\b[A-Za-z0-9_\-]{28,}\b/g, '[jeton]').replace(/(?:\d[\s.\-]?){6,}/g, '[nombre]').replace(/"[^"]+"|'[^']+'|`[^`]*`/g, '"…"').slice(0, 200);
  }
  function envoyer(m) {
    m = nettoyer(m);
    if (!m || deja[m] || n >= 10) return;
    deja[m] = 1; n++;
    try { fetch('https://alphabette.eu/api/pilotage.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'erreur', app: app, message: m }), keepalive: true, credentials: 'omit' }); } catch (e) {}
  }
  window.addEventListener('error', function (e) { envoyer(e && e.message); });
  window.addEventListener('unhandledrejection', function (e) { envoyer(e && e.reason && (e.reason.message || e.reason)); });
})();
