/*
 * « Remonter l'idée » : note une idée pour l'atelier, depuis alphabette.fr et alphabette.eu.
 * Zéro connaissance : tout reste dans localStorage (clé alphabette_idees_atelier), aucun appel réseau.
 * Ouverture : tout élément portant data-remonter-idee="<application ou page>" (vide = écosystème),
 * ou window.AlphabetteIdees.ouvrir({ page, retour }). Fermeture : Échap, ×, ou clic à côté.
 */
(function () {
  "use strict";
  if (window.AlphabetteIdees) return;

  var CLE = "alphabette_idees_atelier";
  var DEFAUT = "Écosystème Alphabette";
  var CATEGORIES = ["Nouvelle idée d'app", "Amélioration fonctionnelle", "Ergonomie / Mobile / Accessibilité"];

  var CSS = [
    ".ri-entree{margin:12px 0 0;display:flex;justify-content:center}",
    ".ri-bouton{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;min-height:48px;min-width:48px;padding:.55rem 1.1rem;border:2px solid #064e3b;border-radius:999px;background:#064e3b;color:#fff;font:inherit;font-weight:800;line-height:1.25;cursor:pointer}",
    ".ri-bouton--second{background:#fff;color:#064e3b}",
    ".ri-bouton:focus-visible,.ri-dialogue :focus-visible{outline:3px solid #b45309;outline-offset:2px}",
    ".ri-dialogue{box-sizing:border-box;width:min(36rem,calc(100vw / var(--ab-zoom,1) - 16px));max-width:none;max-height:calc(100vh / var(--ab-zoom,1) - 16px);max-height:calc(100dvh / var(--ab-zoom,1) - 16px);margin:auto;padding:16px;border:2px solid #4b5563;border-radius:16px;background:#fff;color:#14110f;overflow:auto;overscroll-behavior:contain;text-align:left;font-size:1rem;line-height:1.45}",
    ".ri-dialogue::backdrop{background:rgba(2,6,23,.75)}",
    ".ri-dialogue *{box-sizing:border-box;min-width:0}",
    ".ri-tete{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}",
    ".ri-tete h2{margin:0;font-size:1.3rem;line-height:1.2}",
    ".ri-fermer{flex:0 0 48px;width:48px;height:48px;border:2px solid #4b5563;border-radius:12px;background:transparent;color:inherit;font-size:1.6rem;line-height:1;cursor:pointer}",
    ".ri-dialogue label{display:block;margin:12px 0 4px;font-weight:700}",
    ".ri-dialogue input,.ri-dialogue select,.ri-dialogue textarea{display:block;width:100%;min-height:48px;padding:.6rem .7rem;border:2px solid #4b5563;border-radius:10px;background:#fff;color:#14110f;font:inherit;font-size:max(16px,1rem)}",
    ".ri-dialogue textarea{min-height:7rem;resize:vertical}",
    ".ri-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}",
    ".ri-actions .ri-bouton{flex:1 1 12rem}",
    ".ri-bouton:disabled{opacity:1;border-style:dashed;background:#e5e7eb;border-color:#374151;color:#1f2937;cursor:default}",
    ".ri-etat{margin:8px 0 0;min-height:1.45em;font-weight:700}",
    ".ri-liste{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:8px}",
    ".ri-liste li{padding:10px;border:1px solid #4b5563;border-radius:10px;overflow-wrap:anywhere}",
    ".ri-liste p{margin:4px 0 0;white-space:pre-wrap}",
    ".ri-dialogue h3{margin:18px 0 0;font-size:1.1rem}",
    ".ri-dialogue textarea.ri-copie{margin-top:8px}",
    "html[data-ab-theme='nuit'] .ri-bouton{background:#5eead4;border-color:#5eead4;color:#062a24}",
    "html[data-ab-theme='nuit'] .ri-bouton--second{background:#111a2e;color:#5eead4}",
    "html[data-ab-theme='nuit'] .ri-bouton:disabled{background:#24324d;border-color:#cbd5e1;color:#f1f5f9}",
    "html[data-ab-theme='nuit'] .ri-dialogue,html[data-ab-theme='nuit'] .ri-dialogue input,html[data-ab-theme='nuit'] .ri-dialogue select,html[data-ab-theme='nuit'] .ri-dialogue textarea{background:#111a2e;color:#f1f5f9;border-color:#94a3b8}",
    "html[data-ab-theme='nuit'] .ri-dialogue :focus-visible{outline-color:#fbbf24}"
  ].join("\n");

  var style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  var dialogue = null;
  var retourFocus = null;

  function brut() { try { return localStorage.getItem(CLE); } catch (e) { return null; } }
  function lire() {
    try {
      var l = JSON.parse(brut() || "[]");
      return Array.isArray(l) ? l.filter(function (i) { return i && typeof i.texte === "string"; }) : [];
    } catch (e) { return []; }
  }
  function enregistrer(idee) {
    var avant = brut();
    if (avant) {
      /* Contenu illisible : on le met de côté au lieu de l'écraser. */
      var lisible = false;
      try { lisible = Array.isArray(JSON.parse(avant)); } catch (e) {}
      if (!lisible) localStorage.setItem(CLE + "_illisible", avant);
    }
    var liste = lire();
    liste.push(idee);
    localStorage.setItem(CLE, JSON.stringify(liste));
  }
  function date(iso) {
    var d = new Date(iso);
    return isNaN(d.getTime()) ? "" : d.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
  }
  function bloc(liste) {
    return "Idées pour l'atelier Alphabette (" + liste.length + ")\n\n" + liste.map(function (i, n) {
      return (n + 1) + ". [" + i.categorie + "] " + i.page + " — " + date(i.horodatage) + "\n" + i.texte;
    }).join("\n\n") + "\n";
  }
  function el(nom, attributs, texte) {
    var e = document.createElement(nom);
    Object.keys(attributs || {}).forEach(function (k) { e.setAttribute(k, attributs[k]); });
    if (texte) e.textContent = texte;
    return e;
  }
  function q(s) { return dialogue.querySelector(s); }

  function afficherListe() {
    var liste = lire();
    var ul = q(".ri-liste");
    ul.textContent = "";
    liste.slice().reverse().forEach(function (i) {
      var li = el("li");
      li.appendChild(el("strong", {}, i.page));
      li.appendChild(el("div", {}, i.categorie + " · " + date(i.horodatage)));
      li.appendChild(el("p", {}, i.texte));
      ul.appendChild(li);
    });
    q("#ri-titre-liste").textContent = "Mes idées sur cet appareil (" + liste.length + ")";
    q("[data-ri-copier]").disabled = !liste.length;
    q("[data-ri-exporter]").disabled = !liste.length;
    q("[data-ri-vide]").hidden = !!liste.length;
  }

  function copier() {
    var texte = bloc(lire());
    var etat = q("[data-ri-etat-liste]");
    var zone = q(".ri-copie");
    function aLaMain() {
      zone.hidden = false;
      zone.value = texte;
      zone.focus();
      zone.select();
      etat.textContent = "Copie automatique refusée : le texte est sélectionné, copiez-le à la main.";
    }
    if (!navigator.clipboard || !navigator.clipboard.writeText) return aLaMain();
    navigator.clipboard.writeText(texte).then(function () {
      zone.hidden = true;
      etat.textContent = "Copié ✓ Collez-le dans un message à contact@alphabette.fr.";
    }, aLaMain);
  }

  function exporter() {
    var url = URL.createObjectURL(new Blob([JSON.stringify(lire(), null, 2)], { type: "application/json" }));
    var a = el("a", { href: url, download: "alphabette-idees-atelier-" + new Date().toISOString().slice(0, 10) + ".json" });
    dialogue.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    q("[data-ri-etat-liste]").textContent = "Fichier .json préparé.";
  }

  function construire() {
    dialogue = el("dialog", { "class": "ri-dialogue", role: "dialog", "aria-modal": "true", "aria-labelledby": "ri-titre", "aria-describedby": "ri-aide", "data-octet-ignore": "" });
    dialogue.innerHTML =
      '<div class="ri-tete"><h2 id="ri-titre">Remonter l\'idée</h2><button type="button" class="ri-fermer" aria-label="Fermer">&times;</button></div>' +
      '<p id="ri-aide">Votre idée reste sur cet appareil. Pour la transmettre à l\'atelier, copiez-la ou exportez-la.</p>' +
      '<form novalidate>' +
      '<label for="ri-page">Application / Page</label><input id="ri-page" type="text" maxlength="120" autocomplete="off">' +
      '<label for="ri-categorie">Catégorie</label><select id="ri-categorie"></select>' +
      '<label for="ri-texte">Ton idée ou besoin</label><textarea id="ri-texte" maxlength="2000" required aria-describedby="ri-etat"></textarea>' +
      '<div class="ri-actions"><button type="submit" class="ri-bouton">Enregistrer l\'idée</button></div>' +
      '<p class="ri-etat" id="ri-etat" role="status"></p></form>' +
      '<h3 id="ri-titre-liste"></h3><p data-ri-vide>Aucune idée enregistrée pour l\'instant.</p>' +
      '<ul class="ri-liste" aria-labelledby="ri-titre-liste"></ul>' +
      '<div class="ri-actions"><button type="button" class="ri-bouton ri-bouton--second" data-ri-copier>Copier pour l\'atelier</button>' +
      '<button type="button" class="ri-bouton ri-bouton--second" data-ri-exporter>Exporter (.json)</button></div>' +
      '<p class="ri-etat" data-ri-etat-liste role="status"></p>' +
      '<textarea class="ri-copie" aria-label="Texte à copier pour l\'atelier" readonly hidden></textarea>';
    CATEGORIES.forEach(function (c) { q("#ri-categorie").appendChild(el("option", { value: c }, c)); });

    q(".ri-fermer").addEventListener("click", function () { dialogue.close(); });
    /* Clic à côté de la fenêtre (commencé et fini sur le fond, pour ne pas perdre une sélection de texte). */
    var surLeFond = false;
    dialogue.addEventListener("pointerdown", function (e) { surLeFond = e.target === dialogue && horsCadre(e); });
    dialogue.addEventListener("click", function (e) { if (surLeFond && e.target === dialogue && horsCadre(e)) dialogue.close(); });
    function horsCadre(e) {
      var r = dialogue.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    }
    /* Les raccourcis de la page (Octet…) ne doivent pas réagir aux touches tapées ici. */
    dialogue.addEventListener("keydown", function (e) { e.stopPropagation(); });
    dialogue.addEventListener("close", function () {
      if (retourFocus && retourFocus.isConnected) retourFocus.focus({ preventScroll: true });
    });
    q("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var champ = q("#ri-texte");
      var etat = q("#ri-etat");
      var texte = champ.value.trim();
      if (texte.length < 5) {
        champ.setAttribute("aria-invalid", "true");
        etat.textContent = "Écrivez au moins quelques mots (5 caractères).";
        champ.focus();
        return;
      }
      try {
        enregistrer({
          id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
          horodatage: new Date().toISOString(),
          page: q("#ri-page").value.trim() || DEFAUT,
          categorie: q("#ri-categorie").value,
          texte: texte
        });
      } catch (err) {
        etat.textContent = "Impossible d'enregistrer : le navigateur refuse ou manque de place. Votre texte est toujours là.";
        return;
      }
      champ.value = "";
      champ.removeAttribute("aria-invalid");
      etat.textContent = "Idée enregistrée ✓";
      afficherListe();
    });
    q("[data-ri-copier]").addEventListener("click", copier);
    q("[data-ri-exporter]").addEventListener("click", exporter);
    document.body.appendChild(dialogue);
  }

  function ouvrir(options) {
    options = options || {};
    if (!dialogue) construire();
    if (dialogue.open) return;
    retourFocus = options.retour || document.activeElement;
    q("#ri-page").value = options.page || DEFAUT;
    q("#ri-etat").textContent = "";
    q("[data-ri-etat-liste]").textContent = "";
    q(".ri-copie").hidden = true;
    q("#ri-texte").removeAttribute("aria-invalid");
    afficherListe();
    dialogue.showModal();
    dialogue.scrollTop = 0;
    q("#ri-texte").focus({ preventScroll: true });
  }

  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("[data-remonter-idee]") : null;
    if (!b) return;
    e.preventDefault();
    ouvrir({ page: b.getAttribute("data-remonter-idee"), retour: b });
  });

  window.AlphabetteIdees = { ouvrir: ouvrir };
})();
