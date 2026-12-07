/* Le Cycle du Caillou Bleu — accent unique (data-accent de la barre) et thème jour/nuit synchronisés.
 * Aucune requête externe, aucun cookie. L'accent n'est écrit qu'une fois : sur le <script> de la barre Alphabette. */
(function () {
  'use strict';
  var r = document.documentElement;
  var s = document.querySelector('script[data-accent]');
  var a = s && s.getAttribute('data-accent');
  if (a && /^#[0-9a-f]{6}$/i.test(a)) r.style.setProperty('--accent', a);
  function sync() {
    var nuit = r.getAttribute('data-ab-theme') === 'nuit';
    r.style.colorScheme = nuit ? 'dark' : 'light';
    r.classList.toggle('nuit', nuit);
  }
  sync();
  if (window.MutationObserver) new MutationObserver(sync).observe(r, { attributes: true, attributeFilter: ['data-ab-theme'] });
  window.addEventListener('alphabette:theme', sync);
})();
