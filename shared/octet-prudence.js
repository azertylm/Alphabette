/* Octet ne recouvre jamais un bouton, un lien ou un champ : elle s'efface le temps de passer devant,
   puis revient. Son apparence et son comportement ne changent pas ; ce qu'on ouvre soi-même n'est pas concerné. */
(function () {
  'use strict';
  var FLOTTANTS = '#octet-actor, #btn-octet-sound, #btn-octet-pause, #btn-octet-hide, .ab-octet__bouton, .ab-octet__bulle';
  var CIBLES = 'a[href], button, input, select, textarea, summary, [role="button"]';
  var A_OCTET = '[id^="octet"], [id^="btn-octet"], [class*="ab-octet"]';
  var MARGE = 16;
  var style = document.createElement('style');
  style.textContent = '.octet-efface,.octet-efface *{visibility:hidden!important;pointer-events:none!important}.octet-dust{pointer-events:none!important}';
  document.head.appendChild(style);

  function conteneur(e) {
    if (e.id && e.id.indexOf('btn-octet') === 0) return e.parentElement || e;
    return e;
  }
  function cibles() {
    return Array.prototype.filter.call(document.querySelectorAll(CIBLES), function (c) { return !c.closest(A_OCTET); })
      .map(function (c) { return c.getBoundingClientRect(); })
      .filter(function (r) { return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight; });
  }
  function croise(a, b) {
    return Math.min(a.right, b.right) - Math.max(a.left, b.left) > -MARGE && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > -MARGE;
  }
  function verifier() {
    var liste = cibles();
    Array.prototype.forEach.call(document.querySelectorAll(FLOTTANTS), function (e) {
      /* La bulle n'est effacée que si elle s'est ouverte toute seule (message de bienvenue). */
      if (e.classList.contains('ab-octet__bulle') && !/j.ai compris/i.test(e.textContent || '')) { e.classList.remove('octet-efface'); return; }
      var c = conteneur(e);
      /* Carnet ouvert par la personne sur téléphone : Octet, perchée dessus, reste visible. */
      if (e.id === 'octet-actor' && e.getAttribute('data-state') === 'MENU_OPEN' && innerWidth < 420) { c.classList.remove('octet-efface'); return; }
      /* Atteinte au clavier, Octet reste visible ; la bulle de bienvenue, qui prend le focus seule, non. */
      if (!c.classList.contains('ab-octet__bulle') && (c.matches(':focus-visible') || c.querySelector(':focus-visible'))) { c.classList.remove('octet-efface'); return; }
      var r = c.getBoundingClientRect();
      if (r.width < 1) return;
      c.classList.toggle('octet-efface', liste.some(function (t) { return croise(r, t); }));
    });
  }
  var dernier = 0;
  function boucle(t) {
    if (t - dernier > 30) { dernier = t; verifier(); }
    requestAnimationFrame(boucle);
  }
  addEventListener('scroll', verifier, { passive: true });
  requestAnimationFrame(boucle);
})();
