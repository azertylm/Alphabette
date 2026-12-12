/* ============================================================================
   Mode « médiateur » (Vigie Publique et L'Index de l'Argent Magique) — Octet archiviste-observateur.
   Activé seulement par data-app="vigie-publique" | "index-argent-magique" : le reste du site garde le moteur ci-dessous.
   Aucune animation au hasard : Octet ne change que sur un vrai événement de l'application :
     window.dispatchEvent(new CustomEvent('octet:event', { detail: { type, … } }))
     loading {label,source} · detector-signal {selector,count,label} · empty-or-error {message} · deontology {message}
     explain {term,plainText,sourceUrl} · bridge {targetApp,targetUrl,entityName} · idle
   Au toucher d'Octet, 'octet:tap' (annulable) laisse l'application répondre par un 'explain'.
   Octet se pose sur une place libre (Range.getClientRects) ou réserve sa propre marge : il ne recouvre rien.
   Tout texte passe par textContent. Seule préférence enregistrée : localStorage ab_octet_mode (actif | calme | masque).
   ============================================================================ */
(function () {
  "use strict";
  var SCRIPT = document.currentScript;
  var APP = SCRIPT && SCRIPT.getAttribute("data-app");
  if (APP !== "vigie-publique" && APP !== "index-argent-magique") return;
  if (window.OctetMediateur || window.self !== window.top) return;

  var CLE = "ab_octet_mode", MODES = ["actif", "calme", "masque"], PROPRIO = "octet-mediateur", TAILLE = 60;
  var BASE = new URL("octet-mediateur/", SCRIPT.src).href;
  var ETATS = {
    idle: ["idle", "Octet observe"], walk: ["marche", "Octet se déplace"], jump: ["saut", "Octet saute"],
    loupe: ["loupe", "Octet examine un élément public"], balance: ["balance", "Octet rappelle la prudence"],
    dossier: ["dossier", "Octet attend une vraie réponse"], lunettes: ["lunettes", "Octet explique en clair"],
    inconnu: ["inconnu", "Octet n’a pas de réponse"]
  };
  var reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
  var mouvement = "walk", etat = "idle", cible = null, reserve = null, dernier = null;
  var el = {}, minuterie = 0, minuteriePose = 0, minuterieBulle = 0, retourFocus = null;

  function lireMode() {
    try { var m = localStorage.getItem(CLE); if (MODES.indexOf(m) >= 0) return m; } catch (e) {}
    return reduit.matches ? "calme" : "actif";
  }
  var mode = lireMode();
  function immobile() { return mode === "calme" || reduit.matches || document.documentElement.dataset.calme === "oui"; }

  function creer(nom, attrs, texte) {
    var n = document.createElement(nom);
    for (var k in attrs || {}) n.setAttribute(k, attrs[k]);
    if (texte != null) n.textContent = texte;
    return n;
  }
  function borne(t, max) { return String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, max || 600); }
  function deuxPhrases(t) { return borne(t).split(/(?<=[.!?…])\s+(?=[A-ZÀ-ÖØ-Ý«0-9])/).slice(0, 2).join(" "); }
  function lienSur(u) { return /^https?:\/\//.test(String(u || "")) ? String(u) : ""; }
  // Passerelle : adresse relative du site (../appli/?…) ou https:// ; jamais javascript:, data:, etc.
  function lienPasserelle(u) {
    var s = String(u || "").slice(0, 400);
    return /^https?:\/\//.test(s) || /^\.\.?\//.test(s) || /^\/(?!\/)/.test(s) ? s : "";
  }

  var CSS = [
    "#ab-octet-med{--om-fond:#fffdf8;--om-encre:#1c1917;--om-doux:#44403c;--om-trait:#78716c;--om-acc:" + (APP === "vigie-publique" ? "#1E3A8A" : "#991B1B") + ";--om-sur:#fff;--om-lien:var(--om-acc);position:absolute;top:0;left:0;width:0;height:0;z-index:40;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}",
    "html[data-ab-theme='nuit'] #ab-octet-med{--om-fond:#171412;--om-encre:#f5f2ee;--om-doux:#d6d0c8;--om-trait:#8f867c;--om-lien:" + (APP === "vigie-publique" ? "#aec4ff" : "#ffb4b4") + "}",
    "#ab-octet-med *{box-sizing:border-box}",
    "#ab-octet-med [hidden]{display:none!important}",
    ".om-acteur{position:absolute;width:" + TAILLE + "px;height:" + TAILLE + "px;padding:0;margin:0;border:0;background:transparent;cursor:pointer;border-radius:14px;opacity:1;transition:left .7s ease,top .7s ease,opacity .2s}",
    ".om-acteur img,.om-acteur svg{display:block;width:100%;height:100%;pointer-events:none}",
    ".om-acteur[data-sens='gauche'] img,.om-acteur[data-sens='gauche'] svg{transform:scaleX(-1)}",
    ".om-acteur[data-discret]{opacity:0;pointer-events:none}",
    "#ab-octet-med button:focus-visible,#ab-octet-med a:focus-visible,#ab-octet-med summary:focus-visible,#ab-octet-med input:focus-visible,.om-retour:focus-visible{outline:3px solid #d97706;outline-offset:2px}",
    "[data-octet-reserve]{margin-top:" + (TAILLE + 4) + "px!important}",
    ".om-carte,.om-bulle{position:fixed;right:12px;bottom:12px;width:min(360px,calc(100vw / var(--ab-zoom,1) - 24px));max-height:calc(70vh / var(--ab-zoom,1));overflow:auto;padding:14px;background:var(--om-fond);color:var(--om-encre);border:2px solid var(--om-trait);border-radius:18px;box-shadow:0 8px 28px rgba(0,0,0,.35);font-size:16px;line-height:1.5;z-index:50;text-align:left}",
    ".om-carte{z-index:60}",
    "@media (max-width:640px){.om-carte,.om-bulle{left:0;right:0;bottom:0;width:auto;border-radius:18px 18px 0 0;border-width:2px 0 0}}",
    "html[data-om-big] .om-carte,html[data-om-big] .om-bulle{left:0;right:0;bottom:0;width:auto;border-radius:18px 18px 0 0;border-width:2px 0 0}",
    ".om-carte h2{margin:0 0 8px;font-size:18px;line-height:1.3;color:var(--om-encre)}",
    ".om-carte p,.om-bulle p{margin:0 0 10px;color:var(--om-encre);overflow-wrap:anywhere}",
    ".om-rang{display:flex;flex-wrap:wrap;gap:8px}",
    "#ab-octet-med .om-btn,.om-retour{display:inline-flex;align-items:center;justify-content:center;min-width:48px;min-height:48px;padding:8px 16px;border-radius:12px;border:2px solid var(--om-acc,#44403c);background:var(--om-acc,#fff);color:var(--om-sur,#000);font:700 15px/1.25 system-ui,sans-serif;text-decoration:none;cursor:pointer;text-align:center}",
    "#ab-octet-med .om-btn--2{background:var(--om-fond);color:var(--om-encre);border-color:var(--om-trait)}",
    "#ab-octet-med .om-source{display:inline-flex;align-items:center;min-height:48px;color:var(--om-lien);font-weight:700;text-decoration:underline}",
    ".om-carte summary{min-height:48px;display:flex;align-items:center;cursor:pointer;font-weight:700;color:var(--om-doux);font-size:14px}",
    ".om-carte label{display:flex;align-items:center;gap:10px;min-height:48px;font-size:15px}",
    ".om-carte input{width:22px;height:22px;flex:none}",
    ".om-retour{display:flex;margin:12px auto;background:#fffdf8;color:#1c1917;border-color:#78716c}",
    "@media (prefers-reduced-motion:reduce){.om-acteur{transition:none!important}}",
    "@media print{#ab-octet-med,.om-retour{display:none!important}[data-octet-reserve]{margin-top:0!important}}"
  ].join("");

  /* Secours dessiné (sépia, une seule queue, rien derrière l'oreille) si une image ne charge pas. */
  function secours() {
    var NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 100 100"); s.setAttribute("aria-hidden", "true");
    [["path", { d: "M34 82C8 86 6 62 18 52", fill: "none", stroke: "#8a6242", "stroke-width": "3", "stroke-linecap": "round" }],
     ["ellipse", { cx: 46, cy: 68, rx: 18, ry: 22, fill: "#e8d3b0", stroke: "#6b4a2f", "stroke-width": 2 }],
     ["circle", { cx: 40, cy: 24, r: 12, fill: "#d9bc93", stroke: "#6b4a2f", "stroke-width": 2 }],
     ["circle", { cx: 70, cy: 26, r: 11, fill: "#d9bc93", stroke: "#6b4a2f", "stroke-width": 2 }],
     ["circle", { cx: 56, cy: 41, r: 17, fill: "#e8d3b0", stroke: "#6b4a2f", "stroke-width": 2 }],
     ["circle", { cx: 51, cy: 31, r: 6, fill: "none", stroke: "#a07c35", "stroke-width": 3 }],
     ["circle", { cx: 64, cy: 31, r: 6, fill: "none", stroke: "#a07c35", "stroke-width": 3 }],
     ["circle", { cx: 62, cy: 43, r: 2.5, fill: "#2b1a0e" }],
     ["rect", { x: 30, y: 66, width: 16, height: 14, rx: 3, fill: "#8a6242" }]].forEach(function (f) {
      var n = document.createElementNS(NS, f[0]);
      for (var k in f[1]) n.setAttribute(k, f[1][k]);
      s.appendChild(n);
    });
    return s;
  }

  function poser(nouvel) {
    var def = ETATS[nouvel] || ETATS.idle;
    etat = ETATS[nouvel] ? nouvel : "idle";
    if (!el.acteur) return;
    var img = creer("img", { src: BASE + def[0] + ".webp", alt: "", width: TAILLE, height: TAILLE, decoding: "async" });
    img.addEventListener("error", function () { if (img.parentNode) img.parentNode.replaceChild(secours(), img); });
    el.acteur.replaceChildren(img);
    el.acteur.dataset.etat = etat;
    el.acteur.setAttribute("aria-label", def[1] + ". Ouvrir son carnet.");
  }

  /* ---------------- Placement : jamais sur un bouton, un champ, un onglet ni un texte ---------------- */
  function visible(n) { return !!(n && n.isConnected && n.getClientRects().length); }
  function titre() {
    var l = document.querySelectorAll("main h2, main h1");
    for (var i = 0; i < l.length; i++) if (visible(l[i])) return l[i];
    var h = document.querySelector("h1");
    return visible(h) ? h : document.querySelector("main") || document.body;
  }
  function rectsTexte(noeud) {
    var r = document.createRange(); r.selectNodeContents(noeud);
    return Array.prototype.filter.call(r.getClientRects(), function (c) { return c.width > 1 && c.height > 1; });
  }
  function croise(a, b) { return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; }
  function placeLibre(box) {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      var p = n.parentElement;
      if (!p || !n.nodeValue.trim() || el.racine.contains(p)) continue;
      var pr = p.getBoundingClientRect();
      if (pr.bottom < box.top - 4 || pr.top > box.bottom + 4) continue;
      if (rectsTexte(n).some(function (c) { return croise(box, c); })) return false;
    }
    return Array.prototype.every.call(
      document.querySelectorAll("button,a[href],input,select,textarea,label,summary,[role='tab'],svg,img"),
      function (c) { return el.racine.contains(c) || !c.getClientRects().length || !croise(box, c.getBoundingClientRect()); });
  }
  function liberer() { if (reserve) { reserve.removeAttribute("data-octet-reserve"); reserve = null; } }
  function placer() {
    if (!el.acteur || mode === "masque") return;
    var n = !immobile() && visible(cible) ? cible : titre();
    if (!n) return;
    if (reserve && reserve !== n) liberer();
    var z = parseFloat(document.documentElement.style.zoom) || 1;
    var x = null, y = 0, sens = "droite";
    if (/^H[1-3]$/.test(n.tagName) && reserve !== n) {
      var lignes = rectsTexte(n), l = lignes[lignes.length - 1], r = n.getBoundingClientRect(), t = TAILLE * z;
      if (l && r.right - l.right >= t + 12) {
        var box = { left: r.right - t, right: r.right, top: l.bottom - t, bottom: l.bottom };
        if (placeLibre(box)) { x = box.left; y = box.top; sens = "gauche"; }
      }
    }
    if (x === null) {
      if (reserve !== n) { n.setAttribute("data-octet-reserve", ""); reserve = n; }
      var c = n.getBoundingClientRect();
      x = c.left + 8 * z; y = c.top - TAILLE * z;
    }
    var o = el.racine.getBoundingClientRect();
    el.acteur.dataset.sens = sens;
    el.acteur.style.left = Math.round((x - o.left) / z) + "px";
    el.acteur.style.top = Math.round((y - o.top) / z) + "px";
  }
  function replanifier() { clearTimeout(minuteriePose); minuteriePose = setTimeout(placer, 120); }

  /* Rejoint une cible puis prend la posture demandée (marche ou saut seulement si le mouvement est permis). */
  function rejoindre(noeud, final) {
    clearTimeout(minuterie);
    var change = noeud !== cible;
    cible = noeud || null;
    if (!el.acteur || mode === "masque") { etat = final; return; }
    if (change && !immobile()) {
      mouvement = mouvement === "walk" ? "jump" : "walk";
      poser(mouvement);
      placer();
      minuterie = setTimeout(function () { poser(final); }, 750);
    } else { poser(final); placer(); }
  }
  function chercher(selecteur) {
    if (!selecteur) return null;
    try { var l = document.querySelectorAll(selecteur); for (var i = 0; i < l.length; i++) if (visible(l[i])) return l[i]; } catch (e) {}
    return null;
  }

  /* ---------------- Micro-bulle et carnet ---------------- */
  function fermerBulle() { clearTimeout(minuterieBulle); if (el.bulle) { el.bulle.hidden = true; el.bulle.replaceChildren(); } }
  function bulle(message, lien, libelle) {
    if (!el.bulle || mode === "masque") return;
    fermerBulle();
    var p = creer("p", {}, borne(message, 320));
    var rang = creer("div", { class: "om-rang" });
    var href = lienPasserelle(lien);
    if (href) rang.appendChild(creer("a", { class: "om-btn", href: href }, borne(libelle, 80)));
    var f = creer("button", { type: "button", class: "om-btn om-btn--2" }, "Fermer");
    f.addEventListener("click", fermerBulle);
    rang.appendChild(f);
    el.bulle.append(p, rang);
    el.bulle.hidden = false;
    minuterieBulle = setTimeout(fermerBulle, 12000);
  }
  function stopVoix() { var a = window.alphabetteAudio; if (a && a.lireEtat && a.lireEtat().proprietaire === PROPRIO) a.stop(); }
  function fermer(rendreFocus) {
    if (!el.carte || el.carte.hidden) return;
    stopVoix();
    el.carte.hidden = true;
    el.acteur.setAttribute("aria-expanded", "false");
    if (rendreFocus !== false) { var f = retourFocus && retourFocus.isConnected ? retourFocus : el.acteur; f.focus({ preventScroll: true }); }
    poser("idle"); placer();
  }
  function ouvrir(info) {
    if (!el.carte || mode === "masque") return;
    fermerBulle();
    var origine = document.activeElement;
    if (el.carte.hidden) retourFocus = origine && origine !== document.body ? origine : el.acteur;
    var titreTexte = borne(info && info.term, 120) || "Octet, l’archiviste";
    var texte = deuxPhrases(info && info.plainText) ||
      "Je montre où se trouvent les faits publics et leurs sources. Je ne juge personne : à vous de vérifier.";
    var h = creer("h2", { id: "om-titre", tabindex: "-1" }, titreTexte);
    var p = creer("p", {}, texte);
    var rang = creer("div", { class: "om-rang" });
    var ecouter = creer("button", { type: "button", class: "om-btn" }, "Écouter");
    ecouter.addEventListener("click", function () {
      var a = window.alphabetteAudio;
      if (a && a.basculer) a.basculer(function () { return titreTexte + ". " + texte; }, PROPRIO);
      else ecouter.textContent = "Voix pas encore prête";
    });
    var f = creer("button", { type: "button", class: "om-btn om-btn--2" }, "Fermer");
    f.addEventListener("click", function () { fermer(); });
    rang.append(ecouter, f);
    var corps = [h, p, rang];
    var source = lienSur(info && info.sourceUrl);
    if (source) corps.push(creer("a", { class: "om-source", href: source, target: "_blank", rel: "noopener noreferrer" }, "Voir la source officielle"));
    var reglages = creer("details", {});
    reglages.appendChild(creer("summary", {}, "Réglages d’Octet"));
    [["actif", "Actif : il rejoint ce qu’il montre"], ["calme", "Calme : il ne se déplace pas"], ["masque", "Masqué : il disparaît"]].forEach(function (m) {
      var lab = creer("label", {}), r = creer("input", { type: "radio", name: "om-mode", value: m[0] });
      r.checked = mode === m[0];
      r.addEventListener("change", function () { changerMode(m[0]); });
      lab.append(r, creer("span", {}, m[1]));
      reglages.appendChild(lab);
    });
    corps.push(reglages);
    el.carte.replaceChildren.apply(el.carte, corps);
    el.carte.hidden = false;
    el.carte.scrollTop = 0;
    el.acteur.setAttribute("aria-expanded", "true");
    h.focus({ preventScroll: true });
  }

  function changerMode(m) {
    if (MODES.indexOf(m) < 0) return;
    mode = m;
    try { localStorage.setItem(CLE, m); } catch (e) {}
    appliquerMode();
  }
  function appliquerMode() {
    if (!el.acteur) return;
    if (mode === "masque") {
      stopVoix(); fermerBulle(); liberer();
      el.carte.hidden = true; el.acteur.hidden = true;
      el.retour.hidden = false;
      return;
    }
    el.retour.hidden = true; el.acteur.hidden = false;
    poser(etat === "walk" || etat === "jump" ? "idle" : etat);
    placer();
  }

  /* ---------------- Événements de l'application ---------------- */
  function traiter(d) {
    if (!d || typeof d.type !== "string") return;
    if (!el.acteur) { dernier = d; return; }
    switch (d.type) {
      case "loading": fermerBulle(); rejoindre(chercher(d.selector) || titre(), "dossier"); break;
      case "detector-signal":
        if (Number(d.count) > 0) {
          rejoindre(chercher(d.selector), "loupe");
          if (d.label) bulle(d.label);
        } else { fermerBulle(); rejoindre(null, "idle"); }
        break;
      case "empty-or-error":
        rejoindre(chercher(d.selector), "inconnu");
        bulle(d.message || "Je n’ai rien reçu : je préfère le dire plutôt qu’inventer.", d.targetUrl, d.linkLabel);
        break;
      case "deontology":
        rejoindre(chercher(d.selector), "balance");
        bulle(d.message || "Un fait public sourcé n’est pas une preuve d’infraction.");
        break;
      case "explain": rejoindre(chercher(d.selector) || cible, "lunettes"); ouvrir(d); break;
      case "bridge":
        rejoindre(chercher(d.selector), "loupe");
        if (lienPasserelle(d.targetUrl)) {
          bulle(d.entityName ? "« " + borne(d.entityName, 100) + " » figure aussi dans " + borne(d.targetApp, 60) + "." : "Continuer dans " + borne(d.targetApp, 60) + " ?",
            d.targetUrl, "Ouvrir " + borne(d.targetApp, 60));
        } else if (d.message) bulle(d.message);
        break;
      case "idle": fermerBulle(); rejoindre(chercher(d.selector), "idle"); break;
    }
  }
  window.addEventListener("octet:event", function (e) { traiter(e.detail); });

  /* La barre Alphabette pilote « Afficher / Masquer Octet » par ce même objet (et ne charge pas un second Octet). */
  window.AlphabetteOctet = window.AlphabetteOctet || {
    mode: function () { return mode; },
    basculer: function () { changerMode(mode === "masque" ? "actif" : "masque"); return mode; },
    afficher: function () { changerMode("actif"); },
    tacheTerminee: function () {}, memoriserAvis: function () {}
  };
  window.OctetMediateur = { mode: function () { return mode; }, changerMode: changerMode, etat: function () { return etat; } };

  function monter() {
    var style = creer("style", { id: "ab-octet-med-css" }, CSS);
    document.head.appendChild(style);
    el.racine = creer("div", { id: "ab-octet-med", translate: "no", "data-no-print": "" });
    el.acteur = creer("button", { type: "button", class: "om-acteur", "aria-haspopup": "dialog", "aria-expanded": "false", "aria-controls": "om-carte" });
    el.acteur.addEventListener("click", function () {
      if (!el.carte.hidden) { fermer(); return; }
      var ev = new CustomEvent("octet:tap", { cancelable: true, detail: { cible: cible, etat: etat } });
      if (window.dispatchEvent(ev)) { poser("lunettes"); ouvrir(null); }
    });
    el.bulle = creer("div", { class: "om-bulle", role: "status", "aria-live": "polite" });
    el.bulle.hidden = true;
    el.carte = creer("div", { class: "om-carte", id: "om-carte", role: "dialog", "aria-modal": "false", "aria-labelledby": "om-titre" });
    el.carte.hidden = true;
    el.racine.append(el.acteur, el.bulle, el.carte);
    el.retour = creer("button", { type: "button", class: "om-retour" }, "Afficher Octet");
    el.retour.hidden = true;
    el.retour.addEventListener("click", function () { changerMode("actif"); el.acteur.focus(); });
    document.body.append(el.racine, el.retour);
    // La barre du site masque « .ab-octet » sur le Laboratoire : notre racine porte un autre nom, rien à contourner.

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (!el.carte.hidden) { e.stopPropagation(); fermer(); } else if (!el.bulle.hidden) fermerBulle();
    });

    var dernierY = window.scrollY, dernierT = 0, fin = 0;
    window.addEventListener("scroll", function () {
      var t = performance.now(), v = Math.abs(window.scrollY - dernierY) / Math.max(16, t - dernierT);
      dernierY = window.scrollY; dernierT = t;
      if (v > 1.2) el.acteur.setAttribute("data-discret", "");
      clearTimeout(fin);
      fin = setTimeout(function () { if (!clavier()) el.acteur.removeAttribute("data-discret"); }, 260);
    }, { passive: true });

    function clavier() { var v = window.visualViewport; return !!v && window.innerHeight - v.height * v.scale > 140; }
    if (window.visualViewport) window.visualViewport.addEventListener("resize", function () {
      if (clavier()) { el.acteur.setAttribute("data-discret", ""); fermerBulle(); }
      else { el.acteur.removeAttribute("data-discret"); replanifier(); }
    });
    window.addEventListener("resize", replanifier);
    window.addEventListener("load", replanifier);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(replanifier);
    new MutationObserver(function (l) {
      for (var i = 0; i < l.length; i++) if (!el.racine.contains(l[i].target) && l[i].target !== el.retour) { replanifier(); return; }
    }).observe(document.body, { childList: true, subtree: true });
    function big() {
      var h = document.documentElement;
      h.toggleAttribute("data-om-big", (parseFloat(h.style.getPropertyValue("--ab-zoom")) || 1) > 1 || !!h.style.fontSize);
      replanifier();
    }
    new MutationObserver(big).observe(document.documentElement, { attributes: true, attributeFilter: ["data-ab-theme", "style"] });
    big();
    if (reduit.addEventListener) reduit.addEventListener("change", function () { mode = lireMode(); appliquerMode(); });

    poser("idle");
    appliquerMode();
    if (dernier) { var d = dernier; dernier = null; traiter(d); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", monter);
  else monter();
})();

/* ============================================================================
   OctetEngine v3 — Octet, la souris mécanicienne d'Alphabette
   Une seule balise suffit (le corps illustré, octet-engine-v4.js, est chargé à côté) :
     <script src="/shared/octet-widget.js" data-app="hub" data-site="auto" defer></script>
   Personnalisation par application (facultatif, avant la balise) :
     window.OCTET_APP_CONTEXT = { appName, defaultMood, tips: [...], actions: [...], feedbackEndpoint, repoIssuesUrl };
   - Aucune dépendance, aucun traceur, aucun cookie : préférences et progression dans localStorage seulement.
   - Mode Vitrine (alphabette.fr) : « concierge curieuse » sur les cartes [data-octet-card].
   - Mode Laboratoire (alphabette.eu) : « éclaireuse » pour signaler un souci ou proposer une amélioration.
   - Sieste après 35 s d'inactivité, curiosité sur le texte surligné, sons de synthèse (coupés par défaut),
     confort de lecture (taille, contraste AAA, voix Alphabette), mini-jeu « Les engrenages perdus ».
   - Humeurs d'une section : data-octet-mood="compass | wrench | flask | notebook | watering | loupe | hourglass |
     lock | shield | files | scales" (boussole, clé, fiole, carnet, arrosoir, loupe, sablier, cadenas, bouclier, dossiers, balance).
   - Immobile en Mode Calme du site et si l'appareil demande moins d'animations. Aucune fenêtre au démarrage.
   ============================================================================ */
(function () {
  "use strict";
  if (typeof window === "undefined" || window.self !== window.top) return;
  // Vigie Publique et l'Index : mode « médiateur » ci-dessus, pas le compagnon joueur.
  if (window.OctetMediateur) return;

  const SCRIPT = document.currentScript;
  const ATTR = (n, d) => (SCRIPT && SCRIPT.getAttribute(n)) || d;

  const CLE_PREFS = "alphabette_octet_pref";
  // alphabette.fr : Octet toujours affiché et actif, sans pilule Pause / Masquer (ordre de Valentin, 02/12/2026).
  const SUR_FR = /(^|\.)alphabette\.fr$/i.test(location.hostname);
  const CLE_CONFORT = "alphabette_reading_comfort";
  const CLE_ENGRENAGES = "alphabette_octet_gears";
  const CLE_CARTES = "alphabette_octet_cartes_vues";
  const CLE_SECRETS = "alphabette_octet_secrets";
  const CLE_BONJOUR = "alphabette_octet_bonjour";
  const TOTAL_ENGRENAGES = 5;
  /* Combinaisons secrètes d'accès offert (1, 2 ou 3 mois). Gestes : U ↑, D ↓, L ←, R →, O = toucher Octet (ou touche « O »).
     Au clavier : flèches + touche O. Au téléphone : glisser le doigt sur la page (lentement, c'est permis) + toucher Octet.
     La liste des combinaisons n'est JAMAIS dans ce fichier : elle vit sur le serveur (api/secrets.php), qui change à chaque
     saison. Le navigateur envoie seulement les derniers gestes ; le serveur répond oui ou non et donne la date de fin.
     Sans réseau, rien n'est validé ici : Octet ouvre son parapluie et la demande attend le retour du réseau. */
  const CLE_APPAREIL = "alphabette_appareil";             // identifiant d'appareil tiré au hasard, jamais lié à une personne
  const CLE_EN_ATTENTE = "alphabette_octet_en_attente";   // combinaison saisie hors réseau, envoyée au retour du réseau
  const GESTES_MAX = 16;
  const PAUSE_GESTES_MS = 12000;   // on peut prendre son temps entre deux gestes
  const DELAI_VERIF_MS = 2600;     // après le dernier « toucher Octet », on laisse le temps d'en faire un deuxième, un troisième
  const SECRETS_API = (() => {
    const ctx = window.OCTET_APP_CONTEXT || {};
    if (ctx.secretsEndpoint) return ctx.secretsEndpoint;
    const attr = ATTR("data-secrets", "");
    if (attr) return attr;
    return /(^|\.)alphabette\.eu$/i.test(location.hostname) ? "/api/secrets.php" : "https://alphabette.eu/api/secrets.php";
  })();
  // id → [nom une fois découvert, indice tant qu'il ne l'est pas]
  const DECOUVERTES = {
    bonjour: ["Le bonjour du jour", "Revenez un autre jour…"],
    chatouilles: ["Les chatouilles", "Passez vite la souris au-dessus d'elle, plusieurs fois"],
    tournis: ["Le tournis", "Et si on cliquait… beaucoup ?"],
    attraper: ["Attraper Octet", "Elle se laisse peut-être porter"],
    lancer: ["Le grand vol", "Lancez-la… fort"],
    pissenlit: ["Le pissenlit", "Remontez la page très vite"],
    reveil: ["Le réveil en sursaut", "Réveillez-la pendant sa sieste"],
    clicdroit: ["Le menu secret", "Un clic… de l'autre côté"],
    konami: ["Le code de l'atelier", "↑ ↑ ↓ ↓ …"],
    "secret-1-mois": ["Une combinaison secrète (1 mois offert)", "Des flèches, puis toucher Octet… (l'indice change à chaque saison)"],
    "secret-2-mois": ["Une combinaison secrète (2 mois offerts)", "Plus longue, et Octet aime qu'on le touche deux fois"],
    "secret-3-mois": ["Une combinaison secrète (3 mois offerts)", "La plus longue de la saison : la chasse au trésor vous la souffle"],
    copie: ["Le pouce levé", "Copiez un passage"],
    idee: ["L'ampoule", "Cliquez dans un champ de texte"],
    bout: ["Le drapeau", "Allez tout en bas d'une longue page"],
    remonter: ["La corde", "Remontez d'un coup tout en haut"],
    murs: ["Pousser les murs", "Changez la taille de la fenêtre"],
    cachecache: ["Cache-cache", "Masquez-la, puis faites-la revenir"],
    retour: ["Les retrouvailles", "Partez quelques minutes, puis revenez"],
    reseau: ["L'averse", "Perdez le réseau un instant"],
    avion: ["L'avion de papier", "Préparez un retour pour GitHub"],
    montre: ["La montre à gousset", "Restez 10 minutes"],
    engrenages: ["Les cinq engrenages", "Cherchez les engrenages perdus"],
    chasse: ["La chasse au trésor", "Des fragments d'indice se cachent dans les applis"]
  };
  const SIESTE_MS = 35000;

  /* Humeurs reconnues par le carnet (le corps illustré : octet-engine-v4.js). */
  const ATTITUDES = new Set(("compass wrench flask notebook hourglass loupe watering lock shield files scales walk jump climb fall slide sleep " +
    "joy carry map snack hello idea surprise peek push rope lantern spyglass tiptoe zen dizzy flag hammer paint saw toolbox spool " +
    "bigkey bell plan candle coil umbrella watch tea scarf point book plane acorns thumb shrug flute dandelion stretch gift").split(" "));
  const MOTEUR = new URL("octet-engine-v4.js", (SCRIPT && SCRIPT.src) || `${location.origin}/shared/octet-widget.js`).href;

  const lireJSON = (cle, defaut) => {
    try { const v = localStorage.getItem(cle); return v ? { ...defaut, ...JSON.parse(v) } : { ...defaut }; }
    catch { return { ...defaut }; }
  };
  const ecrireJSON = (cle, val) => { try { localStorage.setItem(cle, JSON.stringify(val)); } catch { /* navigation privée */ } };
  const echapper = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* --------------------------------------------------------------------------
     Module E — sons de synthèse (Web Audio, 0 fichier). Coupés par défaut.
     -------------------------------------------------------------------------- */
  class OctetSoundEngine {
    constructor(actif) { this.actif = actif; this.ctx = null; this.master = null; }
    _reduit() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
    activer(oui) {
      this.actif = oui;
      if (oui && !this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.07;
        this.master.connect(this.ctx.destination);
      }
      if (oui && this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    }
    _pret() { return this.actif && this.ctx && !this._reduit(); }
    _bruit(duree) {
      const n = Math.max(1, Math.floor(this.ctx.sampleRate * duree));
      const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      return src;
    }
    _enveloppe(attaque, decroissance) {
      const g = this.ctx.createGain(), t = this.ctx.currentTime;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(1, t + attaque);
      g.gain.exponentialRampToValueAtTime(0.0001, t + attaque + decroissance);
      g.connect(this.master);
      return g;
    }
    playLand() {
      if (!this._pret()) return;
      const src = this._bruit(0.06), f = this.ctx.createBiquadFilter();
      f.type = "lowpass"; f.frequency.value = 650;
      src.connect(f); f.connect(this._enveloppe(0.002, 0.028));
      src.start(); src.stop(this.ctx.currentTime + 0.06);
    }
    playWrench() {
      if (!this._pret()) return;
      const g = this._enveloppe(0.003, 0.09), t = this.ctx.currentTime;
      [[1760, "sine"], [2637, "triangle"]].forEach(([fr, type]) => {
        const o = this.ctx.createOscillator();
        o.type = type; o.frequency.value = fr; o.connect(g); o.start(t); o.stop(t + 0.11);
      });
    }
    playPaper() {
      if (!this._pret()) return;
      const src = this._bruit(0.1), f = this.ctx.createBiquadFilter();
      f.type = "bandpass"; f.frequency.value = 1800; f.Q.value = 1.8;
      src.connect(f); f.connect(this._enveloppe(0.004, 0.075));
      src.start(); src.stop(this.ctx.currentTime + 0.1);
    }
    _note(freq, debut, duree, type = "triangle", volume = 0.8) {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = this.ctx.currentTime + debut;
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(volume, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + duree + 0.02);
    }
    playBell() {
      if (!this._pret()) return;
      this._note(1318.5, 0, 0.9, "sine", 0.9); this._note(2637, 0, 0.5, "sine", 0.3);
      this._note(1318.5, 0.28, 0.9, "sine", 0.7);
    }
    playFlute() {
      if (!this._pret()) return;
      // petit air de cinq notes (do ré mi sol mi), doux
      [[523.3, 0], [587.3, 0.22], [659.3, 0.44], [784, 0.66], [659.3, 0.95]].forEach(([f, d]) => this._note(f, d, 0.3, "triangle", 0.5));
    }
    fermer() { try { this.ctx && this.ctx.close(); } catch { /* déjà fermé */ } this.ctx = null; }
  }

  class OctetEngine {
    static STYLE_ID = "octet-engine-v3-styles";

    constructor(userConfig = {}) {
      const ctx = window.OCTET_APP_CONTEXT || {};
      const site = (userConfig.site || ATTR("data-site", "auto")).toLowerCase();
      this.site = site === "eu" || site === "fr" ? site
        : (/(^|\.)alphabette\.eu$/i.test(location.hostname) || document.documentElement.dataset.univers === "labo" ? "eu" : "fr");

      this.config = {
        appName: ctx.appName || ATTR("data-app", "alphabette"),
        defaultMood: ctx.defaultMood || (this.site === "eu" ? "flask" : "compass"),
        selector: "auto",
        ignoreSelector: "[data-octet-ignore], header, nav, dialog, [role='dialog'], [aria-modal='true'], .ab-barre, .ab-shell-bar",
        autoMoods: ["compass", "wrench", "notebook", "watering", "flask", "scales", "files"],
        walkSpeed: 74,
        topSafeMargin: 112,
        bottomSafeMargin: 22,
        tips: ctx.tips || [
          "Je change d'objet selon l'endroit de la page où je me pose : boussole, clé, carnet, arrosoir, fiole…",
          ...(SUR_FR ? [] : ["Je vous gêne ? « Pause » en bas à droite m'arrête, « Masquer » me cache. Je m'en souviens à votre prochaine visite."]),
          "Surlignez un passage : j'arrive avec ma loupe, et en cliquant sur moi vous pouvez le copier ou nous en parler.",
          "Si vous ne bougez plus pendant un moment, je fais la sieste pour ne pas vous distraire.",
          "Raccourci : la touche Échap ferme ce carnet."
        ],
        actions: ctx.actions || null,
        feedbackEndpoint: ctx.feedbackEndpoint || null,
        repoIssuesUrl: ctx.repoIssuesUrl || "https://github.com/azertylm/Alphabette/issues/new",
        ...userConfig
      };

      this.moodLabels = {
        compass: "Boussole", wrench: "Clé à molette", flask: "Fiole", notebook: "Carnet", hourglass: "Sablier",
        loupe: "Loupe", watering: "Arrosoir", lock: "Cadenas", shield: "Bouclier", files: "Dossiers", scales: "Balance",
        walk: "En route", jump: "Hop !", climb: "Escalade", fall: "Oups !", slide: "Glissade", sleep: "Sieste",
        joy: "Youpi !", carry: "Engrenage", map: "Carte", snack: "Goûter",
        hello: "Bonjour", idea: "Idée", surprise: "Oh !", peek: "Coucou", push: "Pousse", rope: "Corde", lantern: "Lanterne",
        spyglass: "Longue-vue", tiptoe: "Chut…", zen: "Zen", dizzy: "Tournis", flag: "Victoire", hammer: "Marteau",
        paint: "Pinceau", saw: "Scie", toolbox: "Outils", spool: "Équilibre", bigkey: "Grande clé", bell: "Clochette",
        plan: "Plans", candle: "Bougie", coil: "Corde", umbrella: "Parapluie", watch: "Montre", tea: "Thé", scarf: "Écharpe",
        point: "Par ici", book: "Lecture", plane: "Envol", acorns: "Glands", thumb: "Bravo", shrug: "Bof", flute: "Flûte",
        dandelion: "Pissenlit", stretch: "Bâillement", gift: "Cadeau"
      };

      this.reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.prefs = lireJSON(CLE_PREFS, { paused: false, hidden: false, debug: false, sound: false });
      if (SUR_FR && (this.prefs.hidden || this.prefs.paused)) { this.prefs.hidden = false; this.prefs.paused = false; ecrireJSON(CLE_PREFS, this.prefs); }
      this.gears = lireJSON(CLE_ENGRENAGES, { ids: [], inventorMode: false });
      this.confort = lireJSON(CLE_CONFORT, { taille: 100, contraste: false });
      this.sound = new OctetSoundEngine(false);
      this.secrets = lireJSON(CLE_SECRETS, { ids: [] });
      this.champsVus = new WeakSet();
      this.caresse = []; this.caresseDir = 0;
      this.derniereReplique = 0;
      this.debutVisite = performance.now();
      this.rappels = {};
      this.largeurAvant = window.innerWidth;

      this.state = "IDLE";
      this.prevStateBeforeMenu = "IDLE";
      this.activeMood = this.config.defaultMood;
      this.sectionMood = this.config.defaultMood;
      this.menuMoodOverride = null;
      this.x = 120; this.y = 200; this.facing = 1;
      this.platforms = [];
      this.currentPlatform = null;
      this.lastPlatformId = null;
      this.walkTargetX = 120;
      this.stateTimer = 0;
      this.jump = null;
      this.attitude = null; this.course = false; this.freinage = 0; this.corps = null; this.prochainEcart = 0; this.dtImage = 0;
      this.tipIndex = 0;
      this.lastScrollY = window.scrollY;
      this.lastFrameTime = performance.now();
      this.lastActivity = performance.now();
      this.lastPointer = null;
      this.scrollHistory = [];
      this.lastSelectionText = "";
      this.timers = new Set();
      this.cardTimers = new Map();
      this.injectedGears = [];
      this.rafId = null; this.scrollRaf = null; this.rescanTimer = null; this.selectionTimer = null;
      this.destroyed = false;

      this._bound = {
        tick: this._tick.bind(this),
        onScroll: this._onScroll.bind(this),
        onResize: this._onResize.bind(this),
        onDocClick: this._onDocClick.bind(this),
        onKeyDown: this._onKeyDown.bind(this),
        onReducedMotionChange: this._onReducedMotionChange.bind(this),
        onActivity: this._onActivity.bind(this),
        onPointerMove: this._onPointerMove.bind(this),
        onSelection: this._onSelection.bind(this),
        onCardEnter: this._onCardEnter.bind(this),
        onCardLeave: this._onCardLeave.bind(this),
        onActorDown: this._onActorPointerDown.bind(this),
        onActorMove: this._onActorPointerMove.bind(this),
        onActorUp: this._onActorPointerUp.bind(this),
        onCopy: this._onCopy.bind(this),
        onReseau: this._onReseau.bind(this),
        onVisibilite: this._onVisibilite.bind(this),
        onFocusChamp: this._onFocusChamp.bind(this),
        onToucheDebut: this._onToucheDebut.bind(this),
        onToucheFin: this._onToucheFin.bind(this)
      };

      this._appliquerConfort();
      this._appliquerInventeur();
      this._injectStyles();
      this._mountDOM();
      this._bindEvents();
      this._initPositionAndState();
      this._scanGears();
      this._scanCards();
      this._chargerCorps();
      if (!this.prefs.paused && !this.prefs.hidden && !this._calme()) this._bonjourDuJour();
    }

    /* -------------------------------------------------------------------------
       Préférences, minuteries, métriques
       ------------------------------------------------------------------------- */
    _savePrefs() { ecrireJSON(CLE_PREFS, this.prefs); }
    _later(fn, ms) {
      const id = setTimeout(() => { this.timers.delete(id); if (!this.destroyed) fn(); }, ms);
      this.timers.add(id);
      return id;
    }
    _getMetrics() {
      const vw = window.innerWidth;
      const isCompact = vw < 640;
      return { size: isCompact ? 70 : 92, minPlatformWidth: isCompact ? 44 : 56, sidePadding: isCompact ? 14 : 24, isCompact, isBottomSheet: vw < 420 };
    }
    _calme() { return this.reducedMotionQuery.matches || document.documentElement.dataset.calme === "oui"; }
    _enMission() { return this.state === "REPAIRING" || !!(this.jump && this.jump.onLand); }
    _bloque() { return this.state === "CELEBRATING" || this.state === "GUIDING" || this._enMission() || this.prefs.hidden || this.state === "PAUSED" || this.state === "MENU_OPEN" || this.state === "REPAIRING"; }

    /* -------------------------------------------------------------------------
       Styles et DOM
       ------------------------------------------------------------------------- */
    _injectStyles() {
      if (document.getElementById(OctetEngine.STYLE_ID)) return;
      const style = document.createElement("style");
      style.id = OctetEngine.STYLE_ID;
      style.textContent = `
        :root { --octet-size: 80px; }
        @media (max-width: 639px) { :root { --octet-size: 60px; } }

        #octet-debug-layer {
          position: fixed; inset: 0; pointer-events: none; z-index: 9985; display: none;
        }
        #octet-debug-layer.visible { display: block; }
        .octet-debug-plat {
          position: fixed; height: 3px; background: rgba(168, 104, 41, 0.78);
          border-radius: 2px; box-shadow: 0 0 0 1px rgba(44, 26, 14, 0.25);
        }

        #octet-stage {
          position: fixed; inset: 0; pointer-events: none; z-index: 9990; overflow: hidden;
        }

        #octet-actor {
          position: fixed; left: 0; top: 0;
          width: var(--octet-size); height: var(--octet-size);
          margin-left: calc(var(--octet-size) * -0.5);
          margin-top: calc(var(--octet-size) * -0.96);
          padding: 0; border: none; background: transparent;
          cursor: pointer; pointer-events: auto; will-change: transform;
          outline: none; -webkit-tap-highlight-color: transparent;
        }
        #octet-actor:focus-visible {
          outline: 3px solid #a86829; outline-offset: 2px; border-radius: 50%;
        }
        #octet-actor.hidden-mascot { display: none; }
        #octet-actor.sur-texte { opacity: 0; visibility: hidden; pointer-events: none; }

        .octet-rig, #octet-v2-hitbox { display: block; width: 100%; height: 100%; min-width: 48px; min-height: 48px; }

        /* ================= BULLE CONTEXTUELLE + BOTTOM SHEET MOBILE ================= */
        #octet-bubble {
          position: fixed;
          width: min(326px, calc(100vw - 24px));
          background: #fdf9f0;
          border: 2px solid #2c1a0e;
          border-radius: 16px;
          box-shadow: 0 12px 30px rgba(44, 26, 14, 0.2), 0 0 0 4px rgba(247, 241, 227, 0.9);
          padding: 16px;
          pointer-events: auto;
          z-index: 9995;
          font-family: system-ui, -apple-system, sans-serif;
          color: #2c1a0e;
          display: none;
        }
        #octet-bubble.open { display: block; animation: octetPopIn 0.18s ease-out; }
        @keyframes octetPopIn {
          from { opacity: 0; transform: translateY(6px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }

        /* Mode Bottom Sheet automatique sous 420px */
        #octet-bubble[data-placement="sheet"] {
          left: 10px !important;
          right: 10px !important;
          bottom: 58px !important;
          top: auto !important;
          width: auto !important;
          border-radius: 18px;
          box-shadow: 0 -6px 28px rgba(44, 26, 14, 0.22);
        }
        #octet-bubble[data-placement="sheet"] .bubble-arrow { display: none; }

        .bubble-arrow {
          position: absolute; width: 12px; height: 12px; background: #fdf9f0;
          border-right: 2px solid #2c1a0e; border-bottom: 2px solid #2c1a0e;
          transform: rotate(45deg);
        }
        #octet-bubble[data-placement="top"] .bubble-arrow { bottom: -7px; }
        #octet-bubble[data-placement="bottom"] .bubble-arrow { top: -7px; transform: rotate(-135deg); }

        .bubble-header {
          display: flex; justify-content: space-between; align-items: flex-start;
          gap: 10px; margin-bottom: 10px; padding-bottom: 10px;
          border-bottom: 1px dashed #d3be9e;
        }
        .bubble-title { font-family: "Georgia", serif; font-size: 1.02rem; font-weight: 700; margin: 0; }
        .bubble-sub { font-size: 0.82rem; color: #5c402c; margin: 2px 0 0; }

        .bubble-close {
          background: transparent; border: 1.5px solid transparent; color: #2c1a0e;
          font-size: 1.3rem; line-height: 1; cursor: pointer; border-radius: 8px; padding: 3px 8px;
        }
        .bubble-close:hover, .bubble-close:focus-visible {
          background: #efe5d1; border-color: #2c1a0e; outline: none;
        }

        .bubble-actions { display: flex; flex-direction: column; gap: 7px; }
        .bubble-action-btn {
          width: 100%; text-align: left; background: #f7f1e3;
          border: 1.5px solid #c9b290; border-radius: 10px;
          min-height: 48px; padding: 10px 12px; font-size: 0.9rem; font-weight: 600; color: #2c1a0e;
          cursor: pointer; display: flex; align-items: center; gap: 10px;
          transition: background 0.15s, border-color 0.15s, transform 0.12s;
        }
        .bubble-action-btn:hover, .bubble-action-btn:focus-visible {
          background: #efe5d1; border-color: #2c1a0e; transform: translateX(2px); outline: none;
        }

        .bubble-panel {
          background: #f7f1e3; border: 1px solid #c9b290; border-radius: 10px;
          padding: 12px; font-size: 0.88rem; line-height: 1.48;
        }
        .bubble-panel textarea {
          width: 100%; min-height: 68px; margin-top: 8px; padding: 8px;
          border: 1.5px solid #b89d76; border-radius: 8px; font-family: inherit;
          font-size: 0.88rem; background: #fffdf8; color: #2c1a0e; resize: vertical;
        }
        .bubble-panel-footer {
          display: flex; justify-content: space-between; align-items: center;
          margin-top: 10px; gap: 8px;
        }
        .bubble-mini-btn {
          background: #2c1a0e; color: #fdf9f0; border: 1.5px solid #2c1a0e;
          border-radius: 8px; padding: 7px 12px; font-size: 0.84rem; font-weight: 700; cursor: pointer;
        }
        .bubble-mini-btn.ghost { background: transparent; color: #2c1a0e; }

        /* ================= BARRE DE CONTRÔLE DISCRÈTE ================= */
        #octet-controls {
          position: fixed; right: 12px; bottom: 12px; z-index: 9992;
          display: flex; align-items: center; gap: 4px;
          background: rgba(253, 249, 240, 0.95);
          backdrop-filter: blur(6px);
          border: 1.5px solid #c9b290; border-radius: 999px;
          padding: 4px 8px; box-shadow: 0 4px 14px rgba(44, 26, 14, 0.14);
          font-family: system-ui, -apple-system, sans-serif;
        }
        .octet-mood-pill {
          font-size: 0.74rem; font-weight: 700; color: #7d4a18;
          padding: 3px 8px; border-right: 1px solid #d3be9e; user-select: none;
        }
        @media (max-width: 480px) { .octet-mood-pill { display: none; } }

        .octet-ctrl-btn {
          border: none; background: transparent; color: #2c1a0e;
          font-size: 0.78rem; font-weight: 700; padding: 6px 9px;
          border-radius: 999px; cursor: pointer;
        }
        .octet-ctrl-btn:hover, .octet-ctrl-btn[aria-pressed="true"] {
          background: #efe5d1;
        }

        @media print { #octet-stage, #octet-controls, #octet-debug-layer { display: none !important; } }
      
        .octet-zzz { position: absolute; left: 62%; top: -6%; pointer-events: none; display: none; }
        #octet-actor[data-state="SLEEPING"] .octet-zzz { display: block; }
        .octet-zzz span { position: absolute; font: 700 13px Georgia, serif; color: #7d4a18; opacity: 0; animation: octetZ 3s ease-in-out infinite; }
        .octet-zzz span:nth-child(2) { animation-delay: 1s; font-size: 11px; }
        .octet-zzz span:nth-child(3) { animation-delay: 2s; font-size: 9px; }
        @keyframes octetZ { 0% { transform: translate(0, 0); opacity: 0; } 25% { opacity: 0.9; } 100% { transform: translate(14px, -26px); opacity: 0; } }

        .octet-spark { position: fixed; width: 4px; height: 4px; border-radius: 50%; background: #2c1a0e; pointer-events: none; z-index: 9991; animation: octetSpark 0.42s ease-out forwards; }
        @keyframes octetSpark { from { transform: translate(0, 0); opacity: 1; } to { transform: translate(var(--dx), var(--dy)); opacity: 0; } }

        .octet-toast, .octet-pill {
          position: fixed; z-index: 9993; transform: translate(-50%, -100%);
          font: 700 0.82rem system-ui, -apple-system, sans-serif; color: #2c1a0e; background: #fdf9f0;
          border: 1.5px solid #2c1a0e; border-radius: 999px; padding: 6px 12px; white-space: nowrap;
          box-shadow: 0 6px 16px rgba(44, 26, 14, 0.18);
        }
        .octet-toast { pointer-events: none; animation: octetPopIn 0.18s ease-out; }
        .octet-quip { font-family: Georgia, serif; font-style: italic; font-weight: 600; white-space: normal; max-width: min(300px, 80vw); text-align: center; border-radius: 14px; }
        #octet-actor { touch-action: none; }
        #octet-actor[data-state="DRAGGED"] { cursor: grabbing; }
        .octet-confetti { position: fixed; top: -30px; width: 22px; height: 22px; pointer-events: none; z-index: 9994;
          animation: octetConfetti var(--d, 3s) cubic-bezier(0.3, 0.6, 0.6, 1) forwards; }
        @keyframes octetConfetti { to { transform: translateY(110vh) rotate(var(--r, 360deg)); } }
        .octet-secrets { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
        .octet-secrets li { color: #75563e; font-style: italic; }
        .octet-secrets li.ok { color: #2c1a0e; font-style: normal; font-weight: 700; }
        .octet-secrets li span { display: inline-block; width: 1.2em; text-align: center; }
        .octet-pill { cursor: pointer; min-height: 32px; }
        .octet-pill:hover, .octet-pill:focus-visible { background: #efe5d1; outline: 2px solid #7d4a18; outline-offset: 2px; }

        .octet-gear-btn {
          display: inline-flex; align-items: center; justify-content: center; vertical-align: middle;
          width: 22px; height: 22px; padding: 0; margin: 0 4px; border: none; border-radius: 50%;
          background: transparent; cursor: pointer; transition: transform 0.25s ease, opacity 0.35s ease;
        }
        .octet-gear-btn:hover { transform: rotate(35deg) scale(1.12); }
        .octet-gear-btn:focus-visible { outline: 2px solid #7d4a18; outline-offset: 2px; }
        .octet-gear-btn.octet-gone { opacity: 0; transform: scale(0.2) rotate(120deg); }

        .octet-banner { background: #efe5d1; border: 1px solid #c9b290; border-radius: 10px; padding: 9px 10px; margin-bottom: 10px; font-size: 0.84rem; }
        .octet-banner q { display: block; font-style: italic; margin: 4px 0 8px; max-height: 3.2em; overflow: hidden; }
        .octet-row { display: flex; flex-wrap: wrap; gap: 6px; }
        .octet-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; padding-top: 8px; border-top: 1px dashed #d3be9e; font-size: 0.8rem; color: #4e3422; }
        .bubble-panel label, .bubble-panel legend { font-weight: 700; }
        .bubble-panel fieldset { border: 1px solid #c9b290; border-radius: 8px; margin: 0 0 10px; padding: 6px 10px 8px; }
        .bubble-panel select, .bubble-panel input[type="text"] { width: 100%; margin-top: 6px; padding: 8px; border: 1.5px solid #b89d76; border-radius: 8px; font: inherit; background: #fffdf8; color: #2c1a0e; }
        .bubble-panel details { margin-top: 8px; }
        .bubble-panel details pre { white-space: pre-wrap; font-size: 0.74rem; background: #fffdf8; border-radius: 6px; padding: 6px; }
        .octet-choice { display: inline-flex; align-items: center; gap: 4px; margin-right: 10px; min-height: 32px; }
        .octet-status { margin-top: 8px; font-weight: 700; }
        #octet-bubble .bubble-body-scroll { max-height: min(62vh, 520px); overflow-y: auto; }

        /* Module F — contraste renforcé AAA (≥ 7:1) */
        html.octet-high-contrast body, html.octet-high-contrast main, html.octet-high-contrast section,
        html.octet-high-contrast article, html.octet-high-contrast aside, html.octet-high-contrast div {
          background-color: #fffdf5 !important; color: #111111 !important; border-color: #111111 !important;
          text-shadow: none !important; box-shadow: none !important;
        }
        html.octet-high-contrast p, html.octet-high-contrast li, html.octet-high-contrast h1, html.octet-high-contrast h2,
        html.octet-high-contrast h3, html.octet-high-contrast h4, html.octet-high-contrast span, html.octet-high-contrast label { color: #111111 !important; }
        html.octet-high-contrast a { color: #003380 !important; text-decoration: underline !important; }
        html.octet-high-contrast button { background: #fffdf5 !important; color: #111111 !important; border: 2px solid #111111 !important; }
        html.octet-high-contrast img, html.octet-high-contrast video { filter: none !important; }

        /* Module G — « Mode Carnet d'inventeur » (récompense 5/5) */
        html.octet-inventor-mode body {
          background-color: #f6ecd6 !important;
          background-image:
            radial-gradient(circle at 15% 10%, rgba(168, 104, 41, 0.10), transparent 45%),
            radial-gradient(circle at 85% 90%, rgba(117, 86, 62, 0.12), transparent 50%),
            repeating-linear-gradient(0deg, rgba(125, 74, 24, 0.035) 0 1px, transparent 1px 28px) !important;
        }
        html.octet-inventor-mode main, html.octet-inventor-mode #root { filter: sepia(0.18) saturate(0.95); }

        @media (prefers-reduced-motion: reduce) {
          .octet-zzz span, .octet-spark, .octet-gear-btn { animation: none !important; transition: none !important; }
          .octet-confetti { display: none !important; }
        }
        @media print { #octet-stage, #octet-controls, #octet-debug-layer, .octet-toast, .octet-pill, .octet-gear-btn { display: none !important; } }
      `;
      document.head.appendChild(style);
    }

    _mountDOM() {
      this.debugLayer = document.createElement("div");
      this.debugLayer.id = "octet-debug-layer";
      this.debugLayer.setAttribute("data-octet-ignore", "");
      this.debugLayer.setAttribute("aria-hidden", "true");

      this.stageEl = document.createElement("div");
      this.stageEl.id = "octet-stage";
      this.stageEl.setAttribute("data-octet-ignore", "");
      this.stageEl.innerHTML = `
        <button id="octet-actor" type="button" data-state="IDLE" data-mood="${this.config.defaultMood}"
          aria-label="Octet, la mascotte d'Alphabette. Ouvrir son carnet."
          aria-haspopup="dialog" aria-expanded="false" aria-controls="octet-bubble">
          <span class="octet-rig" id="octet-rig"><span id="octet-v2-hitbox" aria-hidden="true"></span></span>
          <div class="octet-zzz" aria-hidden="true"><span>z</span><span>z</span><span>z</span></div>
        </button>
        <div id="octet-bubble" role="dialog" aria-modal="false" aria-labelledby="octet-bubble-title" data-placement="top">
          <div class="bubble-arrow" id="octet-bubble-arrow"></div>
          <div class="bubble-header">
            <div>
              <h2 class="bubble-title" id="octet-bubble-title">Coucou ! Je suis Octet</h2>
              <p class="bubble-sub" id="octet-bubble-sub">Mécanicienne d'Alphabette</p>
            </div>
            <button class="bubble-close" id="octet-bubble-close" type="button" aria-label="Fermer le carnet d'Octet">&times;</button>
          </div>
          <div class="bubble-body-scroll"><div id="octet-bubble-body"></div></div>
          <div class="octet-foot" id="octet-bubble-foot"></div>
        </div>
      `;

      this.controlsEl = document.createElement("div");
      this.controlsEl.id = "octet-controls";
      this.controlsEl.setAttribute("data-octet-ignore", "");
      this.controlsEl.setAttribute("role", "region");
      this.controlsEl.setAttribute("aria-label", "Réglages d'Octet");
      this.controlsEl.innerHTML = `
        <span class="octet-mood-pill" id="octet-mood-pill" aria-hidden="true">Boussole</span>
        <button class="octet-ctrl-btn" id="btn-octet-sound" type="button" aria-pressed="false" aria-label="Sons d'Octet">🔇</button>
        <button class="octet-ctrl-btn" id="btn-octet-pause" type="button" aria-pressed="false">Pause</button>
        <button class="octet-ctrl-btn" id="btn-octet-hide" type="button" aria-pressed="false">Masquer</button>
      `;

      document.body.append(this.debugLayer, this.stageEl, ...(SUR_FR ? [] : [this.controlsEl]));
      const q = (id) => document.getElementById(id) || this.controlsEl.querySelector("#" + id);
      this.actorEl = q("octet-actor");
      this.rigEl = q("octet-rig");
      this.bubbleEl = q("octet-bubble");
      this.bubbleArrow = q("octet-bubble-arrow");
      this.bubbleBody = q("octet-bubble-body");
      this.bubbleTitle = q("octet-bubble-title");
      this.bubbleSub = q("octet-bubble-sub");
      this.bubbleFoot = q("octet-bubble-foot");
      this.btnClose = q("octet-bubble-close");
      this.moodPillEl = q("octet-mood-pill");
      this.btnSound = q("btn-octet-sound");
      this.btnPause = q("btn-octet-pause");
      this.btnHide = q("btn-octet-hide");
    }

    /* -------------------------------------------------------------------------
       Rendu : le corps illustré (octet-engine-v4.js, planches /assets/img/octet-core.webp et octet-extras-1/-2.webp) suit ce que décide ce moteur
       ------------------------------------------------------------------------- */
    _chargerCorps() {
      const creer = () => {
        if (this.destroyed || this.corps || !window.OctetEngineV4) return;
        this.corps = new window.OctetEngineV4({
          parent: this.stageEl,
          atlas: { core: new URL("/assets/img/octet-core.webp", MOTEUR).href, extras1: new URL("/assets/img/octet-extras-1.webp", MOTEUR).href, extras2: new URL("/assets/img/octet-extras-2.webp", MOTEUR).href },
          site: this.site,
          hitbox: this.actorEl,
          onToggleMenu: () => this.openMenu(),
          onCloseMenu: () => this.closeMenu(false),
          onDebugPose: (x, y) => { this.x = x; this.y = y; this.actorEl.classList.remove("octet-efface"); this.actorEl.style.transform = `translate3d(${x}px, ${y}px, 0)`; }
        });
        window.octetInstance = this.corps;
      };
      if (window.OctetEngineV4) { creer(); return; }
      const sc = document.createElement("script");
      sc.src = MOTEUR;
      sc.onload = creer;
      document.head.appendChild(sc);
    }
    _poseCorps() {
      const s = this.state;
      if (s === "WALKING_ON_TEXT") return this.freinage > 0 ? "BRAKE" : this.course ? "RUN" : "WALK";
      if (s === "IDLE") return this.attitude === "assise" ? "SIT_EDGE" : this.attitude === "toilette" ? "GROOM" : "IDLE";
      if (s === "LANDING" && this.grimpe) return "CLIMB";
      return { ANTICIPATION: "ANTICIPATE", JUMPING: "JUMP", LANDING: "LAND", MENU_OPEN: "MENU_OPEN", GUIDING: "MENU_OPEN", SLEEPING: "SLEEP", DRAGGED: "DRAG", CELEBRATING: "CHEER", WAKING: "STRETCH", REPAIRING: "WORK" }[s] || "IDLE";
    }
    _dessinerCorps() {
      if (!this.corps) return;
      const m = this._getMetrics(), j = this.jump;
      let sol = this.y;
      if (this.state === "JUMPING" && j) sol = j.startY + (j.endY - j.startY) * Math.min(1, j.elapsed / j.duration);
      else if (this.state === "DRAGGED") sol = this.y + 64;
      const gros = { large: 1.08, xlarge: 1.15 }[document.documentElement.dataset.abDensity] || 1;
      const mood = this.activeMood;
      this.corps.frame(this.dtImage, {
        x: this.x, y: this.y, facing: this.facing, state: this._poseCorps(),
        mood: this.state === "IDLE" && this.attitude ? null : mood,
        groundY: Math.max(sol, this.y), scale: (m.isCompact ? 0.92 : 1.14) * gros,
        visible: !this.prefs.hidden && !this.actorEl.classList.contains("octet-efface") && !this.actorEl.classList.contains("sur-texte"),
        calme: this._calme() || this.state === "PAUSED",
        chute: this.state === "JUMPING" && !!this.fallJump && this.fallMood !== "dandelion",
        grandSaut: !!j && Math.hypot(j.endX - j.startX, j.endY - j.startY) > 320,
        progression: j ? Math.min(1, j.elapsed / j.duration) : 0,
        esquive: performance.now() < (this.esquiveJusqua || 0),
        surCarte: !!(this.currentPlatform && this.currentPlatform.el && this.currentPlatform.el.closest("[data-octet-card], [data-octet-perch], article, .card"))
      });
    }
    _dispo(m) { return ATTITUDES.has(m); }
    _resolveMoodForState(state) {
      const section = this.sectionMood || this.config.defaultMood;
      if (state === "PAUSED") return this._dispo("zen") ? "zen" : "hourglass";
      if (state === "DRAGGED") return this._dispo("surprise") ? "surprise" : (this._dispo("fall") ? "fall" : section);
      if (state === "WAKING" && this._dispo("stretch")) return "stretch";
      if (state === "SLEEPING") return this._dispo("sleep") ? "sleep" : "hourglass";
      if (state === "REPAIRING") return "wrench";
      if (state === "CELEBRATING") return this._dispo(this.celebMood) ? this.celebMood : "wrench";
      if (state === "MENU_OPEN") return this.menuMoodOverride || "compass";
      if (state === "GUIDING") return this._dispo("hello") ? "hello" : section;
      if (state === "JUMPING") {
        const j = this.jump;
        if (this.fallJump) return this._dispo(this.fallMood || "fall") ? (this.fallMood || "fall") : (this._dispo("fall") ? "fall" : section);
        if (j && j.startY - j.endY > 180 && this._dispo("climb")) return "climb";
        return this._dispo("jump") ? "jump" : section;
      }
      if (state === "WALKING_ON_TEXT") {
        // après 20 s sans activité, Octet marche sur la pointe des pieds pour ne pas déranger
        if (performance.now() - this.lastActivity > 20000 && this._dispo("tiptoe")) return "tiptoe";
        return this._dispo("walk") ? "walk" : section;
      }
      if (state === "LANDING" && this.landedFromFall) return this._dispo("slide") ? "slide" : section;
      return section;
    }
    _renderVisual() {
      if (!this.actorEl) return;
      const mood = this._resolveMoodForState(this.state);
      this.activeMood = mood;
      this.actorEl.dataset.mood = mood;
      this.moodPillEl.textContent = this.moodLabels[mood] || "Atelier";
    }

    /* Le titre ou la carte s'enfonce à peine quand elle atterrit (translate : la mise en page ne bouge pas) */
    _peser(p, px) {
      if (this._calme() || !p || !p.el || !p.el.animate) return;
      const cible = p.el.closest("[data-octet-card], h1, h2, h3") || p.el;
      cible.animate([{ translate: "0 0" }, { translate: `0 ${px}px`, offset: 0.3 }, { translate: "0 -1px", offset: 0.7 }, { translate: "0 0" }], { duration: 340, easing: "ease-out" });
    }

    /* Au-dessus d'un texte à ne pas masquer ([data-octet-eviter]), Octet s'efface le temps de passer. */
    _effacerSurTexte(now) {
      if (now < (this.prochainEffacement || 0) || !this.actorEl) return;
      this.prochainEffacement = now + 120;
      // Le dessin (calque canvas) déborde la zone cliquable : on contrôle un cadre plus large autour des pieds.
      const t = this._getMetrics().size * 1.3;
      const a = { left: this.x - t, right: this.x + t, top: this.y - t * 1.4, bottom: this.y + 10 };
      const gene = Array.from(document.querySelectorAll("[data-octet-eviter]")).some((e) => {
        const r = e.getBoundingClientRect();
        return a.left < r.right && a.right > r.left && a.top < r.bottom && a.bottom > r.top;
      });
      this.actorEl.classList.toggle("sur-texte", gene);
    }

    /* Octet ne se pose jamais sur un bouton, un lien ou un champ */
    _zonesInteractives() {
      return Array.from(document.querySelectorAll("a[href], button, input, select, textarea, summary, [role='button'], [data-octet-eviter]"))
        .filter((e) => !e.closest("#octet-stage, #octet-controls, .octet-gear-btn"))
        .map((e) => e.getBoundingClientRect())
        .filter((r) => r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < window.innerHeight);
    }
    _libre(x, y, zones) {
      const t = this._getMetrics().size, marge = 18;
      return !zones.some((r) => x + t / 2 + marge > r.left && x - t / 2 - marge < r.right && y + 4 + marge > r.top && y - t * 0.96 - marge < r.bottom);
    }
    _pointLibre(p, zones, essais = 7) {
      const pad = Math.min(22, p.width * 0.25);
      for (let i = 0; i < essais; i++) {
        const x = p.left + pad + (i === 0 ? Math.random() : i / essais) * Math.max(1, p.width - pad * 2);
        if (this._libre(x, p.top, zones)) return x;
      }
      return null;
    }
    _ecarterSiGene(now) {
      if (now < this.prochainEcart || this._calme()) return false;
      this.prochainEcart = now + 600;
      const zones = this._zonesInteractives();
      if (this._libre(this.x, this.y, zones)) return false;
      const refuges = this.platforms.filter((p) => this._pointLibre(p, zones) !== null);
      if (!refuges.length) return false;
      this.prochainEcart = now + 2500;
      if (this.corps) this.corps.surprise();
      this.jumpTo(refuges[Math.floor(Math.random() * refuges.length)]);
      return true;
    }

    _setState(next) {
      this.state = next;
      if (next !== "IDLE") this.attitude = null;
      if (next !== "LANDING") this.grimpe = false;
      if (next !== "WALKING_ON_TEXT") { this.freinage = 0; this.course = false; }
      if (this.actorEl) this.actorEl.dataset.state = next;
      this._renderVisual();
    }

    /* -------------------------------------------------------------------------
       Détection des écritures et physique (base v2)
       ------------------------------------------------------------------------- */
    _isElementVisible(el) {
      if (!el || el.closest(this.config.ignoreSelector)) return false;
      const r0 = el.getBoundingClientRect();
      if (r0.bottom < 0 || r0.top > window.innerHeight || r0.width === 0) return false;
      const st = window.getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width >= this._getMetrics().minPlatformWidth && r.height >= 10;
    }

    _candidateElements() {
      if (this.config.selector !== "auto") return document.querySelectorAll(this.config.selector);
      // Parents des textes visibles à l'écran (titres de cartes, paragraphes, liens…)
      const set = new Set();
      document.querySelectorAll("[data-octet-perch]").forEach((n) => { const r = n.getBoundingClientRect(); if (r.bottom >= 0 && r.top <= window.innerHeight) set.add(n); });
      const vh = window.innerHeight;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const v = node.nodeValue;
          if (!v || v.trim().length < 3) return NodeFilter.FILTER_REJECT;
          const p = node.parentElement;
          if (!p || p.closest("script, style, noscript, textarea, input, select, svg, #octet-stage, #octet-controls, [data-octet-zone='avis']")) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      let tn;
      while ((tn = walker.nextNode())) {
        const p = tn.parentElement;
        if (set.has(p)) continue;
        const r = p.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) continue;
        set.add(p);
      }
      return set;
    }

    _autoMood(el) {
      const list = this.config.autoMoods || ["wrench"];
      if (this.site === "eu") return this.config.defaultMood;
      const sec = el.closest("section, article, header, footer, main") || document.body;
      if (!this._moodCache) this._moodCache = new WeakMap();
      if (!this._moodCache.has(sec)) {
        const all = Array.from(document.querySelectorAll("section, article"));
        const idx = Math.max(0, all.indexOf(sec));
        this._moodCache.set(sec, list[idx % list.length]);
      }
      return this._moodCache.get(sec);
    }

    _extractLineRects(el) {
      const rects = [];
      if (el.matches("button, .btn, .eyebrow, [data-octet-perch='card']")) {
        const r = el.getBoundingClientRect();
        rects.push({ left: r.left + 6, right: r.right - 6, top: r.top, height: r.height });
        return rects;
      }

      const this_auto = this.config.selector === "auto";
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          if (node.parentElement !== el && (this_auto || node.parentElement.matches("button, .btn"))) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      });

      const range = document.createRange();
      let tn;
      while ((tn = walker.nextNode())) {
        range.selectNodeContents(tn);
        for (const cr of range.getClientRects()) {
          if (cr.width >= 10 && cr.height >= 8) {
            rects.push({ left: cr.left, right: cr.right, top: cr.top, height: cr.height });
          }
        }
      }
      range.detach?.();
      return rects;
    }

    _mergeLineRects(raw) {
      if (!raw.length) return [];
      const sorted = raw.slice().sort((a, b) => (Math.abs(a.top - b.top) > 6 ? a.top - b.top : a.left - b.left));
      const merged = [];
      for (const r of sorted) {
        const prev = merged[merged.length - 1];
        if (prev && Math.abs(prev.top - r.top) <= 6 && r.left <= prev.right + 28) {
          prev.left = Math.min(prev.left, r.left);
          prev.right = Math.max(prev.right, r.right);
          prev.top = Math.min(prev.top, r.top);
        } else {
          merged.push({ ...r });
        }
      }
      return merged;
    }

    scanPlatforms() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const m = this._getMetrics();
      const minY = this.config.topSafeMargin;
      const maxY = vh - this.config.bottomSafeMargin;

      const candidates = [];
      let uid = 0;

      for (const el of this._candidateElements()) {
        if (!this._isElementVisible(el)) continue;
        const moodHolder = el.closest("[data-octet-mood]");
        const mood = moodHolder ? moodHolder.getAttribute("data-octet-mood") : this._autoMood(el);

        for (const line of this._mergeLineRects(this._extractLineRects(el))) {
          const left = Math.max(m.sidePadding, line.left);
          const right = Math.min(vw - m.sidePadding, line.right);
          const width = right - left;
          if (width < m.minPlatformWidth || line.top < minY || line.top > maxY) continue;

          candidates.push({
            id: `p_${uid++}`,
            el,
            tag: el.tagName,
            big: parseFloat(getComputedStyle(el).fontSize) >= 18,
            mood,
            left,
            right,
            width,
            top: line.top
          });
        }
      }

      const deduped = [];
      for (const c of candidates) {
        const dup = deduped.find((d) => {
          if (Math.abs(d.top - c.top) > 8) return false;
          const overlap = Math.min(d.right, c.right) - Math.max(d.left, c.left);
          return overlap > Math.min(d.width, c.width) * 0.65;
        });
        if (!dup) deduped.push(c);
        else if (c.width > dup.width) Object.assign(dup, c);
      }

      this.platforms = deduped;

      if (this.currentPlatform && this.currentPlatform.el) {
        const match = deduped.find(
          (p) => p.el === this.currentPlatform.el && Math.abs(p.top - this.y) < 38
        );
        if (match) this.currentPlatform = match;
      }

      if (this.prefs.debug) this._renderDebugPlatforms();
    }

    _renderDebugPlatforms() {
      this.debugLayer.innerHTML = "";
      if (!this.prefs.debug) return;
      const frag = document.createDocumentFragment();
      for (const p of this.platforms) {
        const bar = document.createElement("div");
        bar.className = "octet-debug-plat";
        bar.style.left = `${p.left}px`;
        bar.style.top = `${p.top}px`;
        bar.style.width = `${p.width}px`;
        frag.appendChild(bar);
      }
      this.debugLayer.appendChild(frag);
    }

    _scheduleRescan(delay = 120) {
      clearTimeout(this.rescanTimer);
      this.rescanTimer = setTimeout(() => this.scanPlatforms(), delay);
    }

    /* -------------------------------------------------------------------------
       5. PHYSIQUE 2D & MACHINE À ÉTATS
       ------------------------------------------------------------------------- */
    _getFloorFallback() {
      return {
        id: "floor_virtual",
        el: null,
        tag: "FLOOR",
        mood: "compass",
        left: 36,
        right: Math.max(150, window.innerWidth - 150),
        width: Math.max(114, window.innerWidth - 186),
        top: window.innerHeight - 16
      };
    }

    _pickNextPlatform() {
      const zones = this._zonesInteractives();
      let list = this.platforms.filter((p) => p !== this.currentPlatform);
      const sures = list.filter((p) => this._pointLibre(p, zones) !== null);
      if (sures.length) list = sures;
      if (!list.length) return this._getFloorFallback();

      const scored = list.map((p) => {
        const cx = (p.left + p.right) / 2;
        const dist = Math.hypot(cx - this.x, p.top - this.y);
        let weight = 1;
        if (dist >= 80 && dist <= 450) weight += 2.3;
        else if (dist < 80) weight += 0.6;
        else weight += 0.9;
        if (/^H[1-3]$/.test(p.tag) || p.big) weight += 1.4;
        if (p.id === this.lastPlatformId) weight *= 0.25;
        return { p, weight };
      });

      const total = scored.reduce((s, it) => s + it.weight, 0);
      let r = Math.random() * total;
      for (const it of scored) {
        r -= it.weight;
        if (r <= 0) return it.p;
      }
      return scored[0].p;
    }

    jumpTo(platform) {
      const pad = Math.min(22, platform.width * 0.25);
      const libre = this._pointLibre(platform, this._zonesInteractives());
      const targetX = libre !== null ? libre : platform.left + pad + Math.random() * Math.max(1, platform.width - pad * 2);
      const targetY = platform.top;
      const dx = targetX - this.x;
      const dy = targetY - this.y;
      const dist = Math.hypot(dx, dy);

      this.facing = dx >= 0 ? 1 : -1;
      const upwardBoost = Math.max(0, this.y - targetY) * 0.35;
      const arcHeight = Math.max(56, Math.min(185, 50 + dist * 0.16 + upwardBoost));
      const duration = Math.max(0.42, Math.min(0.86, 0.34 + dist / 760));

      this.jump = {
        startX: this.x,
        startY: this.y,
        endX: targetX,
        endY: targetY,
        arcHeight,
        duration,
        elapsed: 0,
        targetPlatform: platform
      };

      this.stateTimer = 0.13;
      this._setState("ANTICIPATION");
    }

    _startWalkOnCurrentPlatform() {
      const p = this.currentPlatform;
      if (!p || p.width < 64) {
        this.stateTimer = 1.0 + Math.random() * 1.2;
        this._setState("IDLE");
        return;
      }

      const margin = Math.min(18, p.width * 0.22);
      const minX = p.left + margin;
      const maxX = p.right - margin;
      const distLeft = Math.abs(this.x - minX);
      const distRight = Math.abs(maxX - this.x);

      let targetX;
      if (distRight > distLeft && distRight > 30) {
        targetX = this.x + Math.min(distRight, 64 + Math.random() * 190);
      } else if (distLeft > 30) {
        targetX = this.x - Math.min(distLeft, 64 + Math.random() * 190);
      } else {
        targetX = Math.random() > 0.5 ? maxX : minX;
      }

      this.walkTargetX = Math.max(minX, Math.min(maxX, targetX));
      if (!this._libre(this.walkTargetX, p.top, this._zonesInteractives())) { this.jumpTo(this._pickNextPlatform()); return; }
      this.facing = this.walkTargetX >= this.x ? 1 : -1;
      this._setState("WALKING_ON_TEXT");
      this.course = Math.abs(this.walkTargetX - this.x) > 170;
    }

    _plateformeDepuisRect(r, mood, id) {
      const vw = window.innerWidth, m = this._getMetrics();
      const left = Math.max(m.sidePadding, r.left), right = Math.min(vw - m.sidePadding, Math.max(r.right, r.left + 40));
      return { id, el: null, tag: "SPECIAL", mood, left, right, width: Math.max(40, right - left), top: Math.max(this.config.topSafeMargin, r.top) };
    }

    _tick(now) {
      if (this.destroyed) return;
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;
      this.dtImage = Math.max(0, dt);
      if (document.visibilityState === "hidden") { this.rafId = requestAnimationFrame(this._bound.tick); return; }
      if (!(this.corps && this.corps.debugFrozen)) {
        if (!this.prefs.hidden) {
          this._updateFSM(dt, now);
          this._applyTransform();
          this._effacerSurTexte(now);
        }
        this._dessinerCorps();
      }
      this.rafId = requestAnimationFrame(this._bound.tick);
    }

    _updateFSM(dt, now) {
      // Module C : sieste après 35 s sans activité
      if (["IDLE", "WALKING_ON_TEXT", "LANDING"].includes(this.state) && now - this.lastActivity > SIESTE_MS) {
        this._setState("SLEEPING");
        return;
      }

      switch (this.state) {
        case "PAUSED":
        case "MENU_OPEN":
        case "GUIDING":
        case "SLEEPING":
        case "REPAIRING":
        case "DRAGGED":
          return;
        // CELEBRATING et WAKING sont gérés plus bas

        case "CELEBRATING": {
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) { this.stateTimer = 0.6; this._setState("IDLE"); }
          return;
        }

        case "WAKING": {
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) { this.stateTimer = 0.2; this._setState("IDLE"); }
          return;
        }

        case "IDLE": {
          if (this._ecarterSiGene(now)) return;
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) {
            if (this.attitude) { this.attitude = null; this.stateTimer = 0.7 + Math.random(); this._renderVisual(); break; }
            const tirage = Math.random();
            if (tirage < 0.3) {
              this.attitude = tirage < 0.19 ? "assise" : "toilette";
              this.stateTimer = this.attitude === "assise" ? 3.2 + Math.random() * 2.5 : 2 + Math.random() * 1.4;
              break;
            }
            const canWalk = this.currentPlatform && this.currentPlatform.width >= 76;
            if (canWalk && Math.random() < 0.55) this._startWalkOnCurrentPlatform();
            else this.jumpTo(this._pickNextPlatform());
          }
          break;
        }

        case "WALKING_ON_TEXT": {
          const p = this.currentPlatform;
          if (!p) { this.jumpTo(this._pickNextPlatform()); return; }
          this.y = p.top;
          const dx = this.walkTargetX - this.x;
          const dir = dx > 0 ? 1 : -1;
          const arriver = () => {
            const r = Math.random();
            const act = r < 0.2 ? this._activite(p) : null;
            this.sectionMood = act || (r < 0.36 ? "loupe" : (p.mood || this.config.defaultMood));
            this.stateTimer = act ? 2.6 + Math.random() * 1.8 : 0.8 + Math.random() * 1.4;
            if (act === "flute") this.sound.playFlute();
            this._setState("IDLE");
          };
          if (this.freinage > 0) {
            // dérapage cartoon à la fin d'une course
            this.freinage -= dt;
            const u = Math.min(1, 1 - this.freinage / 0.28);
            this.x = this.frein.x0 + this.frein.d * (1 - (1 - u) * (1 - u));
            if (this.freinage <= 0) arriver();
            break;
          }
          const step = this.config.walkSpeed * (this.course ? 2.4 : 1) * dt;
          if (Math.abs(dx) <= Math.max(step, this.course ? this.config.walkSpeed * 2.4 * 0.14 : 0)) {
            if (this.course) { this.freinage = 0.28; this.frein = { x0: this.x, d: dx }; }
            else { this.x = this.walkTargetX; arriver(); }
          } else {
            this.facing = dir;
            this.x += dir * step;
          }
          break;
        }

        case "ANTICIPATION": {
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) this._setState("JUMPING");
          break;
        }

        case "JUMPING": {
          const j = this.jump;
          j.elapsed += dt;
          const t = Math.min(1, j.elapsed / j.duration);
          this.x = j.startX + (j.endX - j.startX) * t;
          this.y = j.startY + (j.endY - j.startY) * t - 4 * j.arcHeight * t * (1 - t);
          if (t >= 1) {
            this.x = j.endX; this.y = j.endY;
            this.lastPlatformId = this.currentPlatform ? this.currentPlatform.id : null;
            this.currentPlatform = j.targetPlatform;
            this.sectionMood = j.forceMood || j.targetPlatform.mood || this.config.defaultMood;
            this.landedFromFall = this.fallJump && this.fallMood !== "dandelion";
            this._peser(j.targetPlatform, this.landedFromFall ? 5 : 3);
            this.fallJump = false;
            this.fallMood = null;
            this.stateTimer = this.landedFromFall ? 0.75 : 0.13;
            /* Saut vers un rebord plus haut : elle s'agrippe, se balance, puis se hisse. */
            this.grimpe = !this.landedFromFall && !this._calme() && j.startY - j.endY > 110 && Math.random() < 0.6;
            if (this.grimpe) this.stateTimer = 1.15;
            this.sound.playLand();
            const onLand = j.onLand;
            this.jump = null;
            this._setState("LANDING");
            if (onLand) onLand();
          }
          break;
        }

        case "LANDING": {
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) {
            if (this.landedFromFall) { this.landedFromFall = false; this._renderVisual(); }
            if (this.holdAfterLanding) { this.holdAfterLanding = false; this.stateTimer = 3 + Math.random() * 2; this._setState("IDLE"); }
            else if (Math.random() < 0.72) this._startWalkOnCurrentPlatform();
            else { this.stateTimer = 0.9 + Math.random() * 1.1; this._setState("IDLE"); }
          }
          break;
        }
      }
    }

    _applyTransform() {
      this.actorEl.style.transform = `translate3d(${this.x.toFixed(1)}px, ${this.y.toFixed(1)}px, 0)`;
      if (this.pillEl) this._placerFlottant(this.pillEl, 0);
      if (this.toastEl) this._placerFlottant(this.toastEl, this.pillEl ? 38 : 0);
    }

    _placerFlottant(el, decalage) {
      const m = this._getMetrics();
      const x = Math.max(80, Math.min(window.innerWidth - 80, this.x));
      el.style.left = `${x}px`;
      el.style.top = `${Math.max(20, this.y - m.size - 6 - decalage)}px`;
    }

    /* -------------------------------------------------------------------------
       Module C — activité, sieste, réveil, chute douce
       ------------------------------------------------------------------------- */
    _onActivity(e) {
      this.lastActivity = performance.now();
      // L'AudioContext ne naît qu'au premier geste réel (règles d'autoplay des navigateurs)
      if (this.prefs.sound && !this.sound.ctx && e && (e.type === "pointerdown" || e.type === "keydown" || e.type === "click")) this.sound.activer(true);
      if (this.state === "SLEEPING") this._wake();
    }
    _onPointerMove(e) {
      const p = this.lastPointer, now = performance.now();
      this.lastPointer = { x: e.clientX, y: e.clientY, t: now };
      if (p && p.t && e.pointerType === "mouse") this._esquiverCurseur(p, e, now);
      if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 15) return;
      this._onActivity();
    }
    /* Le curseur fonce sur elle : petit sursaut, puis elle file sur un autre support (jamais en Mode Calme). */
    _esquiverCurseur(p, e, now) {
      const dt = (now - p.t) / 1000;
      if (dt <= 0 || dt > 0.1 || now < (this.prochaineEsquive || 0) || this._calme() || !["IDLE", "WALKING_ON_TEXT"].includes(this.state)) return;
      const vx = (e.clientX - p.x) / dt, vy = (e.clientY - p.y) / dt, v = Math.hypot(vx, vy);
      const cx = this.x, cy = this.y - this._getMetrics().size * 0.5, d = Math.hypot(cx - e.clientX, cy - e.clientY);
      if (v < 1500 || d > 150 || d < 20 || ((cx - e.clientX) * vx + (cy - e.clientY) * vy) / (d * v) < 0.75) return;
      this.prochaineEsquive = now + 6000;
      this.esquiveJusqua = now + 400;
      if (this.corps) this.corps.surprise();
      this.jumpTo(this._pickNextPlatform());
    }
    _wake() {
      this.stateTimer = 1.3;
      this._setState("WAKING");
    }

    /* -------------------------------------------------------------------------
       Module D — curiosité sur le texte surligné
       ------------------------------------------------------------------------- */
    _onSelection() {
      clearTimeout(this.selectionTimer);
      this.selectionTimer = setTimeout(() => this._examinerSelection(), 350);
    }
    _examinerSelection() {
      if (this.destroyed) return;
      const sel = window.getSelection();
      const texte = sel ? sel.toString().replace(/\s+/g, " ").trim() : "";
      if (!sel || sel.rangeCount === 0 || texte.length < 3 || texte.length > 500) { this.lastSelectionText = ""; return; }
      const noeud = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
      if (!noeud || noeud.closest("[data-octet-ignore], input, textarea, [contenteditable='true'], #octet-stage, #octet-controls")) return;
      this.lastSelectionText = texte;
      if (this.prefs.hidden || this.state === "PAUSED" || this.state === "MENU_OPEN" || this.state === "GUIDING" || this._enMission()) return;
      const r = sel.getRangeAt(0).getBoundingClientRect();
      if (r.bottom < this.config.topSafeMargin || r.top > window.innerHeight - 20 || r.width === 0) return;
      if (this.state === "SLEEPING") this._wake();
      this.holdAfterLanding = true;
      this.jumpTo(this._plateformeDepuisRect(r, "loupe", "selection"), { forceMood: "loupe" });
    }

    /* -------------------------------------------------------------------------
       Module B (Vitrine) — « concierge curieuse » sur les cartes [data-octet-card]
       ------------------------------------------------------------------------- */
    _cartesVues() { try { return JSON.parse(sessionStorage.getItem(CLE_CARTES) || "[]"); } catch { return []; } }
    _marquerCarte(id) {
      const vues = this._cartesVues();
      if (!vues.includes(id)) vues.push(id);
      try { sessionStorage.setItem(CLE_CARTES, JSON.stringify(vues)); } catch { /* ignoré */ }
    }
    _idCarte(card) {
      if (!card.dataset.octetCardId) {
        const t = card.querySelector("[data-octet-title], h2, h3");
        card.dataset.octetCardId = (card.id || (t ? t.textContent : card.dataset.octetSummary || "carte")).trim().slice(0, 60);
      }
      return card.dataset.octetCardId;
    }
    _scanCards() {
      if (this.site !== "fr") return;
      if (this.cardObserver) this.cardObserver.disconnect();
      this.cardObserver = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (e.isIntersecting && e.intersectionRatio >= 0.6) this._armerCarte(e.target);
          else this._desarmerCarte(e.target);
        }
      }, { threshold: [0, 0.6] });
      document.querySelectorAll("[data-octet-card]").forEach((card) => {
        if (card.closest("[data-octet-ignore]")) return;
        this.cardObserver.observe(card);
        if (!card.dataset.octetBound) {
          card.dataset.octetBound = "1";
          card.addEventListener("mouseenter", this._bound.onCardEnter);
          card.addEventListener("mouseleave", this._bound.onCardLeave);
          card.addEventListener("focusin", this._bound.onCardEnter);
        }
      });
    }
    _onCardEnter(e) { this._armerCarte(e.currentTarget); }
    _onCardLeave(e) { this._desarmerCarte(e.currentTarget); }
    _armerCarte(card) {
      const id = this._idCarte(card);
      if (this.cardTimers.has(card) || this._cartesVues().includes(id)) return;
      this.cardTimers.set(card, this._later(() => { this.cardTimers.delete(card); this._visiterCarte(card); }, 6000));
    }
    _desarmerCarte(card) {
      const t = this.cardTimers.get(card);
      if (t) { clearTimeout(t); this.timers.delete(t); this.cardTimers.delete(card); }
    }
    _visiterCarte(card) {
      const id = this._idCarte(card);
      if (this._bloque() || this.state === "SLEEPING" || this._cartesVues().includes(id) || this.pillEl || this.visiteEnCours) return;
      const titre = card.querySelector("[data-octet-title], h2, h3") || card;
      const r = titre.getBoundingClientRect();
      if (r.bottom < this.config.topSafeMargin || r.top > window.innerHeight - 20) return;
      this._marquerCarte(id);
      this.visiteEnCours = true;
      this._later(() => { this.visiteEnCours = false; }, 4000);
      this.holdAfterLanding = true;
      const humeur = this._dispo("map") ? "map" : "compass";
      this.jumpTo(this._plateformeDepuisRect(r, humeur, `carte-${id}`), {
        forceMood: humeur,
        onLand: () => { this.visiteEnCours = false; this._montrerPastille(card); }
      });
    }
    _montrerPastille(card) {
      this._retirerPastille();
      const b = document.createElement("button");
      b.type = "button";
      b.className = "octet-pill";
      b.setAttribute("data-octet-ignore", "");
      const nom = (card.querySelector("[data-octet-title], h2, h3") || {}).textContent || "cette application";
      b.setAttribute("aria-label", `Voir ${nom.trim()} en 10 secondes`);
      b.textContent = "Voir en 10 s";
      b.addEventListener("click", (e) => { e.stopPropagation(); this._retirerPastille(); this.openMenu({ view: "card", card }); });
      document.body.appendChild(b);
      this.pillEl = b;
      this._placerFlottant(b, 0);
      this.pillTimer = this._later(() => this._retirerPastille(), 7000);
    }
    _retirerPastille() {
      if (this.pillEl) { this.pillEl.remove(); this.pillEl = null; }
      if (this.pillTimer) { clearTimeout(this.pillTimer); this.timers.delete(this.pillTimer); this.pillTimer = null; }
    }

    /* -------------------------------------------------------------------------
       Module G — « Les engrenages perdus »
       ------------------------------------------------------------------------- */
    _svgEngrenage() {
      return `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path fill="#c99352" stroke="#2c1a0e" stroke-width="1.3" stroke-linejoin="round"
          d="M10.6 2h2.8l.5 2.6 1.9.8 2.2-1.5 2 2-1.5 2.2.8 1.9 2.6.5v2.8l-2.6.5-.8 1.9 1.5 2.2-2 2-2.2-1.5-1.9.8-.5 2.6h-2.8l-.5-2.6-1.9-.8-2.2 1.5-2-2 1.5-2.2-.8-1.9L2 13.4v-2.8l2.6-.5.8-1.9-1.5-2.2 2-2 2.2 1.5 1.9-.8z"/>
        <circle cx="12" cy="12" r="3.4" fill="#fdf9f0" stroke="#2c1a0e" stroke-width="1.3"/></svg>`;
    }
    _scanGears() {
      document.querySelectorAll("[data-octet-gear]").forEach((hote) => {
        const id = hote.getAttribute("data-octet-gear");
        if (!id || this.gears.ids.includes(id) || hote.querySelector(":scope > .octet-gear-btn")) return;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "octet-gear-btn";
        b.setAttribute("aria-label", "Ramasser un engrenage perdu pour Octet");
        b.dataset.gearId = id;
        b.innerHTML = this._svgEngrenage();
        b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); this._ramasser(b); });
        hote.appendChild(b);
        this.injectedGears.push(b);
      });
    }
    _ramasser(btn) {
      if (btn.dataset.busy) return;
      btn.dataset.busy = "1";
      if (this.state === "MENU_OPEN") this.closeMenu(false);
      if (this.prefs.hidden) { this.prefs.hidden = false; this._savePrefs(); this._syncControlButtons(); }
      const r = btn.getBoundingClientRect();
      this._later(() => { if (btn.isConnected && !btn.classList.contains("octet-gone")) delete btn.dataset.busy; }, 4000);
      const fin = () => this._reparer(btn);
      if (this._calme() || this.state === "PAUSED") {
        this.x = r.left + r.width / 2; this.y = r.top; fin(); return;
      }
      this.jumpTo(this._plateformeDepuisRect({ left: r.left - 10, right: r.right + 10, top: r.top }, "wrench", `gear-${btn.dataset.gearId}`), {
        forceMood: "wrench", big: true, exactX: r.left + r.width / 2, onLand: fin
      });
    }
    _reparer(btn) {
      const etatAvant = this.state === "PAUSED" ? "PAUSED" : null;
      this._setState("REPAIRING");
      this.sound.playWrench();
      this._etincelles(this.x + 14 * this.facing, this.y - 18);
      this._later(() => { this.sound.playWrench(); this._etincelles(this.x + 14 * this.facing, this.y - 16); }, 320);
      this._later(() => {
        btn.classList.add("octet-gone");
        const id = btn.dataset.gearId;
        if (!this.gears.ids.includes(id)) this.gears.ids.push(id);
        ecrireJSON(CLE_ENGRENAGES, this.gears);
        this._later(() => btn.remove(), 380);
        const n = Math.min(TOTAL_ENGRENAGES, this.gears.ids.length);
        this._toast(n >= TOTAL_ENGRENAGES ? `⚙️ ${n}/${TOTAL_ENGRENAGES} : collection complète ! Ouvrez mon carnet.` : `⚙️ Engrenage ${n}/${TOTAL_ENGRENAGES} rangé dans la besace !`);
        if (n >= TOTAL_ENGRENAGES) this._decouvrir("engrenages");
        this.celebMood = n >= TOTAL_ENGRENAGES ? "joy" : "carry";
        this.stateTimer = n >= TOTAL_ENGRENAGES ? 2.2 : 1.5;
        this._setState(etatAvant || "CELEBRATING");
      }, 650);
    }
    _etincelles(x, y) {
      if (this._calme()) return;
      for (let i = 0; i < 6; i++) {
        const s = document.createElement("div");
        s.className = "octet-spark";
        s.style.left = `${x}px`; s.style.top = `${y}px`;
        const a = Math.random() * Math.PI * 2, d = 10 + Math.random() * 14;
        s.style.setProperty("--dx", `${Math.cos(a) * d}px`);
        s.style.setProperty("--dy", `${Math.sin(a) * d}px`);
        this.stageEl.appendChild(s);
        this._later(() => s.remove(), 450);
      }
    }
    _toast(texte) {
      if (this.toastEl) this.toastEl.remove();
      const t = document.createElement("div");
      t.className = "octet-toast";
      t.setAttribute("data-octet-ignore", "");
      t.setAttribute("role", "status");
      t.textContent = texte;
      document.body.appendChild(t);
      this.toastEl = t;
      this._placerFlottant(t, this.pillEl ? 38 : 0);
      this._later(() => { if (this.toastEl === t) { t.remove(); this.toastEl = null; } }, 3000);
    }
    _appliquerInventeur() {
      document.documentElement.classList.toggle("octet-inventor-mode", !!(this.gears.inventorMode && this.gears.ids.length >= TOTAL_ENGRENAGES));
    }
    _certificat(prenom) {
      const c = document.createElement("canvas");
      c.width = 1200; c.height = 850;
      const g = c.getContext("2d");
      const fond = g.createRadialGradient(600, 425, 100, 600, 425, 760);
      fond.addColorStop(0, "#fbf3e2"); fond.addColorStop(1, "#ead9b8");
      g.fillStyle = fond; g.fillRect(0, 0, 1200, 850);
      g.strokeStyle = "#2c1a0e"; g.lineWidth = 6; g.strokeRect(40, 40, 1120, 770);
      g.lineWidth = 2; g.strokeRect(58, 58, 1084, 734);
      g.strokeStyle = "rgba(125, 74, 24, 0.18)"; g.lineWidth = 1;
      for (let y = 90; y < 780; y += 26) { g.beginPath(); g.moveTo(80, y); g.lineTo(1120, y); g.stroke(); }
      g.fillStyle = "#2c1a0e"; g.textAlign = "center";
      g.font = "italic 30px Georgia, serif"; g.fillText("Atelier Alphabette", 600, 150);
      g.font = "bold 58px Georgia, serif"; g.fillText("Diplôme d'Apprenti Mécanicien", 600, 250);
      g.font = "26px Georgia, serif"; g.fillText("est décerné à", 600, 330);
      g.font = "bold 50px Georgia, serif"; g.fillText((prenom || "notre apprenti·e").slice(0, 40), 600, 410);
      g.font = "26px Georgia, serif";
      g.fillText("pour avoir retrouvé les cinq engrenages perdus d'Octet", 600, 480);
      g.fillText("et remis en marche les rouages de l'atelier.", 600, 520);
      const date = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
      g.textAlign = "left"; g.font = "24px Georgia, serif"; g.fillText(`Le ${date}`, 130, 700);
      g.textAlign = "right"; g.font = "italic 40px Georgia, serif"; g.fillText("Octet", 1060, 690);
      g.beginPath(); g.moveTo(860, 705); g.lineTo(1070, 705); g.lineWidth = 2; g.strokeStyle = "#2c1a0e"; g.stroke();
      g.font = "18px Georgia, serif"; g.fillText("mécanicienne en chef", 1060, 732);
      // tampon engrenage
      g.save(); g.translate(600, 660); g.strokeStyle = "#8b2e1a"; g.fillStyle = "rgba(139, 46, 26, 0.10)"; g.lineWidth = 4;
      g.beginPath();
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 70 : 82; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.arc(0, 0, 50, 0, Math.PI * 2); g.stroke();
      g.fillStyle = "#8b2e1a"; g.textAlign = "center"; g.font = "bold 16px Georgia, serif";
      g.fillText("CERTIFIÉ", 0, -4); g.fillText("5 / 5", 0, 18); g.restore();
      c.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "certificat-octet-alphabette.png";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }, "image/png");
    }

    /* -------------------------------------------------------------------------
       Module F — confort de lecture & voix Alphabette
       ------------------------------------------------------------------------- */
    _appliquerConfort() {
      const t = [100, 115, 130].includes(Number(this.confort.taille)) ? Number(this.confort.taille) : 100;
      document.documentElement.style.fontSize = t === 100 ? "" : `${t}%`;
      document.documentElement.classList.toggle("octet-high-contrast", !!this.confort.contraste);
    }
    _texteSection() {
      const p = this.currentPlatform && this.currentPlatform.el;
      const zone = (p && p.closest("section, article")) || document.querySelector("main") || document.body;
      const clone = zone.cloneNode(true);
      clone.querySelectorAll("script, style, nav, header, footer, [data-octet-ignore], .octet-gear-btn, [aria-hidden='true']").forEach((n) => n.remove());
      return clone.textContent.replace(/\s+/g, " ").trim().slice(0, 4000);
    }
    _voix() {
      return new Promise((resolve) => {
        if (window.alphabetteAudio) return resolve(window.alphabetteAudio);
        let s = document.querySelector("script[data-octet-voix]");
        if (!s) {
          s = document.createElement("script");
          s.src = "/assets/alphabette-audio.js";
          s.defer = true;
          s.dataset.octetVoix = "1";
          document.head.appendChild(s);
        }
        const fini = () => resolve(window.alphabetteAudio || null);
        window.addEventListener("alphabette:audio-pret", fini, { once: true });
        s.addEventListener("error", () => resolve(null), { once: true });
        setTimeout(fini, 4000);
      });
    }

    /* -------------------------------------------------------------------------
       Module B (Laboratoire) — rapport de souci / amélioration
       ------------------------------------------------------------------------- */
    _contexteTechnique() {
      const ua = navigator.userAgent;
      const versions = [[/Firefox\/(\d+)/, "Firefox"], [/Edg\/(\d+)/, "Edge"], [/Chrome\/(\d+)/, "Chrome"], [/Version\/(\d+).*Safari/, "Safari"]];
      const trouve = versions.map(([re, nom]) => { const m = re.exec(ua); return m ? `${nom} ${m[1]}` : null; }).find(Boolean);
      const nav = trouve || "Autre navigateur";
      const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
      const el = this.currentPlatform && this.currentPlatform.el;
      const sec = el && el.closest("section, article");
      const titre = sec && sec.querySelector("h1, h2, h3");
      return {
        url: location.origin + location.pathname,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        sectionTitle: titre ? titre.textContent.trim().slice(0, 120) : "",
        selectedText: this.lastSelectionText.slice(0, 500),
        userAgentShort: `${nav}${os ? " / " + os : ""}`,
        appName: this.config.appName
      };
    }
    _rapportTexte(type, message, c) {
      return [
        `Type : ${type === "bug" ? "Souci / bug" : "Proposition d'amélioration"}`,
        "", message, "",
        "--- Contexte technique (aucune donnée personnelle) ---",
        `Application : ${c.appName}`, `Page : ${c.url}`, `Écran : ${c.viewport}`,
        c.sectionTitle ? `Section : ${c.sectionTitle}` : "",
        c.selectedText ? `Passage cité : « ${c.selectedText} »` : "",
        `Navigateur : ${c.userAgentShort}`
      ].filter((l) => l !== null).join("\n");
    }

    /* -------------------------------------------------------------------------
       Bulle d'Octet (menu, vues)
       ------------------------------------------------------------------------- */
    _actionsParDefaut() {
      /* « Remonter l'idée » : seulement sur les pages qui chargent /shared/remonter-idee.js. */
      const idee = window.AlphabetteIdees ? [{ icon: "📮", label: "Remonter l'idée à l'atelier", run: () => {
        this.closeMenu(false);
        const nom = this.config.appName;
        window.AlphabetteIdees.ouvrir({ page: nom && !/^alphabette$/i.test(nom) ? nom : "", retour: this.actorEl });
      } }] : [];
      const commun = [
        { icon: "👁️", label: "Confort de lecture & voix", run: (api) => api.showComfortView() },
        { icon: "💡", label: "Lire une astuce", run: (api) => api.showTipView() },
        { icon: "🎩", label: "Mes petits secrets", run: () => this._vueDecouvertes() },
        { icon: "🐾", label: "Faire repartir Octet en balade", run: (api) => api.closeAndJumpNow() },
        { icon: "🧭", label: "Revoir la visite guidée", run: () => { this.closeMenu(false); revoirVisite(); } },
        { icon: "\uD83D\uDCA4", label: "Mettre Octet au repos", run: () => { try { window.AlphabetteOctet && window.AlphabetteOctet.auRepos(); } catch (e) {} } }
      ];
      if (this.site === "eu") {
        return [
          { icon: "🧪", label: "Signaler un souci / Proposer une amélioration", run: (api) => api.showFeedbackView() },
          ...idee,
          ...commun.slice(0, 2),
          { icon: "⚙️", label: "Voir les applications", run: (api) => api.goTo(["#nos-applications", "#applications"], "https://alphabette.eu/") },
          commun[2],
          commun[4],
          commun[commun.length - 1]
        ];
      }
      return [
        { icon: "⚙️", label: "Voir les applications", run: (api) => api.goTo(["#nos-applications", "#applications"], "https://alphabette.fr/#nos-applications") },
        { icon: "🧪", label: "Visiter le Laboratoire (alphabette.eu)", run: () => { window.location.href = "https://alphabette.eu/"; } },
        { icon: "🪶", label: "Proposer une idée d'application", run: (api) => api.goTo(["#idees"], "https://alphabette.eu/#idees") },
        { icon: "📝", label: "Signaler un souci sur cette page", run: (api) => api.showFeedbackView() },
        ...idee,
        ...commun
      ];
    }

    _createBubbleAPI() {
      const self = this;
      const panneau = (html) => { self.bubbleBody.innerHTML = html; self._majPied(); self._positionBubble(); };
      const retour = () => `<button type="button" class="bubble-mini-btn ghost" data-octet-back>← Menu</button>`;
      const lierRetour = () => { const b = self.bubbleBody.querySelector("[data-octet-back]"); if (b) b.addEventListener("click", () => api.showMainActions()); };
      const api = {
        scrollToAndPulse(selector) {
          const el = document.querySelector(selector);
          if (!el) return;
          el.scrollIntoView({ behavior: self._calme() ? "auto" : "smooth", block: "start" });
          el.classList.remove("octet-pulse"); void el.offsetWidth; el.classList.add("octet-pulse");
        },
        goTo(selectors, fallbackUrl) {
          const el = selectors.map((q) => document.querySelector(q)).find(Boolean);
          if (el && el.id) {
            api.scrollToAndPulse("#" + el.id); self.closeMenu(false);
            self.reagir("point", 1.3, "Par ici !", { force: true });
          }
          else window.location.href = fallbackUrl;
        },
        showMainActions() {
          self.menuMoodOverride = self.site === "eu" ? "flask" : "compass";
          self._renderVisual();
          self.bubbleTitle.textContent = "Coucou ! Je suis Octet";
          self.bubbleSub.textContent = self.site === "eu" ? "Éclaireuse du Laboratoire" : "Où allons-nous sur Alphabette ?";
          let html = "";
          if (self.lastSelectionText) {
            html += `<div class="octet-banner"><strong>Passage surligné</strong><q>${echapper(self.lastSelectionText.slice(0, 180))}</q>
              <div class="octet-row"><button type="button" class="bubble-mini-btn" data-sel-copy>Copier l'extrait</button>
              <button type="button" class="bubble-mini-btn ghost" data-sel-feedback>Envoyer un retour sur ce passage</button></div>
              <div class="octet-status" data-sel-status role="status"></div></div>`;
          }
          html += `<div class="bubble-actions"></div>`;
          panneau(html);
          const list = self.bubbleBody.querySelector(".bubble-actions");
          for (const act of (self.config.actions || self._actionsParDefaut())) {
            const btn = document.createElement(act.href ? "a" : "button");
            if (act.href) btn.href = act.href; else btn.type = "button";
            btn.className = "bubble-action-btn";
            btn.innerHTML = `<span aria-hidden="true">${echapper(act.icon || "•")}</span><span>${echapper(act.label)}</span>`;
            if (act.run) btn.addEventListener("click", () => act.run(api));
            list.appendChild(btn);
          }
          const copy = self.bubbleBody.querySelector("[data-sel-copy]");
          if (copy) {
            copy.addEventListener("click", async () => {
              const st = self.bubbleBody.querySelector("[data-sel-status]");
              try { await navigator.clipboard.writeText(self.lastSelectionText); st.textContent = "Extrait copié ✔"; }
              catch { st.textContent = "La copie n'est pas autorisée par ce navigateur."; }
            });
            self.bubbleBody.querySelector("[data-sel-feedback]").addEventListener("click", () => api.showFeedbackView({ citation: self.lastSelectionText }));
          }
        },
        showTipView() {
          self.menuMoodOverride = "loupe";
          self._renderVisual();
          const tip = self.config.tips[self.tipIndex % self.config.tips.length];
          self.tipIndex++;
          self.bubbleTitle.textContent = "Carnet d'atelier";
          self.bubbleSub.textContent = "Astuce";
          panneau(`<div class="bubble-panel"><div>${echapper(tip)}</div>
            <div class="bubble-panel-footer">${retour()}<button type="button" class="bubble-mini-btn" data-next>Autre astuce</button></div></div>`);
          lierRetour();
          self.bubbleBody.querySelector("[data-next]").addEventListener("click", () => api.showTipView());
        },
        showCardView(card) {
          self.menuMoodOverride = "compass";
          self._renderVisual();
          const titre = ((card.querySelector("[data-octet-title], h2, h3") || {}).textContent || "Application").trim();
          const resume = card.dataset.octetSummary || "";
          const url = card.dataset.octetUrl || (card.querySelector("a[href]") || {}).href || "";
          self.bubbleTitle.textContent = titre;
          self.bubbleSub.textContent = "En 10 secondes";
          panneau(`<div class="bubble-panel"><p style="margin:0">${echapper(resume || "Pas encore de résumé pour cette application.")}</p>
            <div class="bubble-panel-footer">${retour()}${url ? `<a class="bubble-mini-btn" href="${echapper(url)}">Ouvrir ${echapper(titre)}</a>` : ""}</div></div>`);
          lierRetour();
        },
        showFeedbackView(opts = {}) {
          self.menuMoodOverride = "notebook";
          self._renderVisual();
          const c = self._contexteTechnique();
          if (opts.citation) c.selectedText = opts.citation.slice(0, 500);
          self.bubbleTitle.textContent = "Signaler ou proposer";
          self.bubbleSub.textContent = `Retour sur ${c.appName}`;
          panneau(`<form class="bubble-panel" data-fb>
              <fieldset><legend>C'est…</legend>
                <label class="octet-choice"><input type="radio" name="octet-type" value="bug" checked> un souci</label>
                <label class="octet-choice"><input type="radio" name="octet-type" value="idee"> une amélioration</label>
              </fieldset>
              <label for="octet-fb-msg">Expliquez en quelques mots :</label>
              <textarea id="octet-fb-msg" required minlength="5" maxlength="2000" placeholder="Ex : le bouton « Écouter » ne répond pas sur mon téléphone…"></textarea>
              <details><summary>Informations jointes (aucune donnée personnelle)</summary><pre data-ctx></pre></details>
              <div class="bubble-panel-footer">${retour()}<button type="submit" class="bubble-mini-btn">${self.config.feedbackEndpoint ? "Envoyer" : "Préparer le rapport"}</button></div>
              <div class="octet-status" data-fb-status role="status"></div>
            </form>`);
          self.bubbleBody.querySelector("[data-ctx]").textContent = JSON.stringify(c, null, 2);
          lierRetour();
          const form = self.bubbleBody.querySelector("[data-fb]");
          const zone = form.querySelector("#octet-fb-msg");
          if (opts.citation) zone.value = `À propos du passage : « ${opts.citation.slice(0, 200)} »\n`;
          zone.focus();
          form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const message = zone.value.trim();
            const st = form.querySelector("[data-fb-status]");
            if (message.length < 5) { st.textContent = "Quelques mots de plus, s'il vous plaît."; return; }
            const type = form.querySelector("input[name='octet-type']:checked").value;
            const rapport = self._rapportTexte(type, message, c);
            if (self.config.feedbackEndpoint) {
              st.textContent = "Envoi…";
              try {
                const rep = await fetch(self.config.feedbackEndpoint, {
                  method: "POST", headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ type, message, context: c })
                });
                if (!rep.ok) throw new Error(String(rep.status));
                st.textContent = "Merci ! Votre retour a bien été reçu par l'atelier.";
                return;
              } catch {
                st.textContent = "L'envoi n'a pas abouti. Vous pouvez passer par GitHub ou copier le rapport :";
              }
            }
            api.showReportFallback(type, message, rapport, c, st.textContent);
          });
        },
        showReportFallback(type, message, rapport, c, note) {
          const titre = `[${c.appName}] ${type === "bug" ? "Souci" : "Idée"} : ${message.split("\n").pop().slice(0, 70)}`;
          const url = `${self.config.repoIssuesUrl}?title=${encodeURIComponent(titre)}&body=${encodeURIComponent(rapport)}`;
          panneau(`<div class="bubble-panel">
              <p style="margin:0 0 8px">${echapper(note || "Votre rapport est prêt. Rien n'a encore été envoyé : choisissez comment le transmettre.")}</p>
              <div class="octet-row">
                <a class="bubble-mini-btn" href="${echapper(url)}" target="_blank" rel="noopener">Ouvrir l'issue pré-remplie sur GitHub</a>
                <button type="button" class="bubble-mini-btn ghost" data-copy>Copier le rapport</button>
              </div>
              <div class="octet-status" data-st role="status"></div>
              <div class="bubble-panel-footer">${retour()}</div></div>`);
          lierRetour();
          self.bubbleBody.querySelector("a[href*='issues/new'], a[target='_blank']").addEventListener("click", () => {
            self._later(() => { self.closeMenu(false); self.reagir("plane", 2, "Votre message s'envole !", { force: true, id: "avion" }); }, 150);
          });
          self.bubbleBody.querySelector("[data-copy]").addEventListener("click", async () => {
            const st = self.bubbleBody.querySelector("[data-st]");
            try { await navigator.clipboard.writeText(rapport); st.textContent = "Rapport copié ✔ — collez-le où vous voulez (courriel, message…)."; }
            catch { st.textContent = "La copie n'est pas autorisée par ce navigateur."; }
          });
        },
        showComfortView() {
          self.menuMoodOverride = "loupe";
          self._renderVisual();
          self.bubbleTitle.textContent = "Confort de lecture";
          self.bubbleSub.textContent = "Réglages gardés sur cet appareil";
          const t = Number(self.confort.taille) || 100;
          const radio = (v, l) => `<label class="octet-choice"><input type="radio" name="octet-taille" value="${v}" ${t === v ? "checked" : ""}> ${l}</label>`;
          panneau(`<div class="bubble-panel">
              <fieldset><legend>Taille du texte</legend>${radio(100, "Normal")}${radio(115, "Grand")}${radio(130, "Très grand")}</fieldset>
              <label class="octet-choice"><input type="checkbox" data-contraste ${self.confort.contraste ? "checked" : ""}> Contraste renforcé</label>
              <fieldset style="margin-top:8px"><legend>Lecture à voix haute</legend>
                <div class="octet-row"><button type="button" class="bubble-mini-btn" data-ecouter>Écouter cette section</button>
                <button type="button" class="bubble-mini-btn ghost" data-stop>Arrêter</button></div>
                <div class="octet-status" data-voix role="status"></div>
              </fieldset>
              <div class="bubble-panel-footer">${retour()}</div></div>`);
          lierRetour();
          self.bubbleBody.querySelectorAll("input[name='octet-taille']").forEach((r) => r.addEventListener("change", () => {
            self.confort.taille = Number(r.value); ecrireJSON(CLE_CONFORT, self.confort); self._appliquerConfort(); self._scheduleRescan(200);
          }));
          self.bubbleBody.querySelector("[data-contraste]").addEventListener("change", (e) => {
            self.confort.contraste = e.target.checked; ecrireJSON(CLE_CONFORT, self.confort); self._appliquerConfort();
          });
          const st = self.bubbleBody.querySelector("[data-voix]");
          self.bubbleBody.querySelector("[data-ecouter]").addEventListener("click", async () => {
            st.textContent = "Préparation de la voix…";
            const voix = await self._voix();
            if (!voix) { st.textContent = "La voix n'est pas disponible sur cette page."; return; }
            const texte = self._texteSection();
            if (!texte) { st.textContent = "Rien à lire ici."; return; }
            voix.play(texte, "octet-voix");
            st.textContent = "Lecture en cours.";
          });
          self.bubbleBody.querySelector("[data-stop]").addEventListener("click", () => {
            if (window.alphabetteAudio) window.alphabetteAudio.stop();
            st.textContent = "Lecture arrêtée.";
          });
        },
        closeAndResume: () => self.closeMenu(false),
        closeAndJumpNow: () => self.closeMenu(true)
      };
      return api;
    }

    _majPied() {
      const n = Math.min(TOTAL_ENGRENAGES, this.gears.ids.length);
      let html = `<span>⚙️ ${n}/${TOTAL_ENGRENAGES}</span>`;
      if (n >= TOTAL_ENGRENAGES) {
        html += `<span class="octet-row">
          <label class="octet-choice"><input type="checkbox" data-inv ${this.gears.inventorMode ? "checked" : ""}> Carnet d'inventeur</label>
          <button type="button" class="bubble-mini-btn" data-cert>Mon certificat</button></span>`;
      } else if (n > 0) {
        html += `<span>Encore ${TOTAL_ENGRENAGES - n} à retrouver</span>`;
      }
      this.bubbleFoot.innerHTML = html;
      const inv = this.bubbleFoot.querySelector("[data-inv]");
      if (inv) inv.addEventListener("change", () => { this.gears.inventorMode = inv.checked; ecrireJSON(CLE_ENGRENAGES, this.gears); this._appliquerInventeur(); });
      const cert = this.bubbleFoot.querySelector("[data-cert]");
      if (cert) cert.addEventListener("click", () => this._vueCertificat());
    }
    _vueCertificat() {
      this.bubbleTitle.textContent = "Diplôme d'Apprenti Mécanicien";
      this.bubbleSub.textContent = "Fabriqué sur votre appareil, rien n'est envoyé";
      this.bubbleBody.innerHTML = `<form class="bubble-panel" data-cert-form>
          <label for="octet-prenom">Prénom à inscrire (facultatif) :</label>
          <input type="text" id="octet-prenom" maxlength="40" autocomplete="given-name">
          <div class="bubble-panel-footer"><button type="button" class="bubble-mini-btn ghost" data-octet-back>← Menu</button>
          <button type="submit" class="bubble-mini-btn">Télécharger (PNG)</button></div></form>`;
      this.bubbleBody.querySelector("[data-octet-back]").addEventListener("click", () => this._createBubbleAPI().showMainActions());
      this.bubbleBody.querySelector("[data-cert-form]").addEventListener("submit", (e) => {
        e.preventDefault();
        this._certificat(this.bubbleBody.querySelector("#octet-prenom").value.trim());
      });
      this._positionBubble();
    }

    openMenu(opts = {}) {
      if (this.guidage) { window.dispatchEvent(new CustomEvent("octet:guide-clic")); return; }
      if (this.state === "MENU_OPEN" && !opts.view) { this.closeMenu(false); return; }
      this._retirerPastille();
      if (this.repliqueEl) { this.repliqueEl.remove(); if (this.toastEl === this.repliqueEl) this.toastEl = null; this.repliqueEl = null; }
      if (this.state !== "MENU_OPEN") this.prevStateBeforeMenu = this.state === "PAUSED" ? "PAUSED" : "IDLE";
      if (this.state === "JUMPING" || this.state === "ANTICIPATION") {
        const j = this.jump;
        if (j) { this.x = j.endX; this.y = j.endY; this.currentPlatform = j.targetPlatform; this.jump = null; }
      }
      this._setState("MENU_OPEN");
      this.actorEl.setAttribute("aria-expanded", "true");
      this.bubbleEl.classList.add("open");
      this.sound.playPaper();
      const api = this._createBubbleAPI();
      if (opts.view === "card") api.showCardView(opts.card);
      else if (opts.view === "combinaison") this._vueCombinaison(opts.combinaison);
      else api.showMainActions();
      const premier = this.bubbleEl.querySelector("button, a[href], textarea, input");
      if (premier && opts.view !== "feedback" && opts.view !== "combinaison") premier.focus({ preventScroll: true });
    }

    closeMenu(forceJump = false) {
      if (this.state !== "MENU_OPEN") return;
      this.menuMoodOverride = null;
      this.bubbleEl.classList.remove("open");
      this.actorEl.setAttribute("aria-expanded", "false");
      if (this.avantCarnet && !forceJump) {
        this.x = this.avantCarnet.x;
        this.y = this.currentPlatform ? this.currentPlatform.top : this.avantCarnet.y;
      }
      this.avantCarnet = null;
      this.lastActivity = performance.now();
      if (this.prevStateBeforeMenu === "PAUSED" && !forceJump) { this._setState("PAUSED"); return; }
      this.prefs.paused = false;
      this._savePrefs();
      this._syncControlButtons();
      if (forceJump) this.jumpTo(this._pickNextPlatform());
      else { this.stateTimer = 0.65; this._setState("IDLE"); }
    }

    /* Visite guidée (octet-onboarding.js) : Octet saute près d'une zone de la page, salue, puis attend sans repartir en balade.
       rect : zone visée (coordonnées écran) ; surArrivee : appelé une fois posée. Immobile en Mode Calme, en pause ou masquée. */
    guider(rect, surArrivee) {
      if (this.destroyed) return;
      if (this.state === "MENU_OPEN") this.closeMenu(false);
      if (!this.guidage) this.guidage = { avant: this.prefs.paused || this.state === "PAUSED" ? "PAUSED" : "IDLE" };
      const arrive = () => { this.stateTimer = 0; this._setState("GUIDING"); if (surArrivee) surArrivee(); };
      if (!rect || this.prefs.hidden || this._calme() || this.guidage.avant === "PAUSED") { arrive(); return; }
      if (this.jump) { this.x = this.jump.endX; this.y = this.jump.endY; this.jump = null; }
      this._setState("IDLE");
      const l = Number(rect.left) || 0, w = Math.max(40, Number(rect.width) || 0);
      rect = { left: l, right: Number.isFinite(rect.right) ? rect.right : l + w, width: w, top: Number(rect.top) || 0 };
      const p = this._plateformeDepuisRect(rect, this.sectionMood, "visite-guidee");
      const m = this._getMetrics(), demi = m.size / 2 + 6;
      const x = Math.max(demi, Math.min(window.innerWidth - demi, rect.left + Math.min(rect.width * 0.5, 90)));
      p.top = Math.max(this.config.topSafeMargin, Math.min(window.innerHeight - 20, rect.top));
      this.jumpTo(p, { exactX: x, forceMood: "hello", onLand: arrive });
    }
    finGuidage() {
      if (!this.guidage) return;
      const avant = this.guidage.avant;
      this.guidage = null;
      if (this.jump && this.jump.onLand) this.jump.onLand = null;
      if (avant === "PAUSED") { this._setState("PAUSED"); return; }
      this.lastActivity = performance.now();
      this.stateTimer = 1.4;
      this._setState("IDLE");
    }

    /* Téléphone : le carnet monte du bas, Octet vient s'asseoir sur son bord au lieu de rester cachée derrière */
    _percher() {
      const y = window.innerHeight - parseFloat(getComputedStyle(this.bubbleEl).bottom) - this.bubbleEl.offsetHeight + 4;
      if (!(y >= 90)) return;
      if (!this.avantCarnet) this.avantCarnet = { x: this.x, y: this.y };
      this.x = window.innerWidth * 0.68;
      this.y = y;
      this._applyTransform();
      if (!this._bubbleRO && typeof ResizeObserver !== "undefined") { this._bubbleRO = new ResizeObserver(() => this._positionBubble()); this._bubbleRO.observe(this.bubbleEl); }
    }

    _positionBubble() {
      if (!this.bubbleEl.classList.contains("open")) return;
      const m = this._getMetrics();
      if (m.isBottomSheet) { this.bubbleEl.dataset.placement = "sheet"; this._percher(); return; }
      const pad = 12, vw = window.innerWidth, vh = window.innerHeight;
      this.bubbleEl.style.maxHeight = (vh - 2 * pad) + "px"; this.bubbleEl.style.overflowY = "auto";
      const bw = this.bubbleEl.offsetWidth || 310, bh = this.bubbleEl.offsetHeight || 220;
      const placement = this.y - (m.size + 6) >= bh + pad ? "top" : "bottom";
      let top = placement === "top" ? this.y - m.size - bh - 14 : this.y + 14;
      let left = this.x - bw / 2;
      left = Math.max(pad, Math.min(vw - bw - pad, left));
      top = Math.max(pad, Math.min(vh - bh - pad, top));
      this.bubbleEl.dataset.placement = placement;
      this.bubbleEl.style.left = `${left.toFixed(0)}px`;
      this.bubbleEl.style.top = `${top.toFixed(0)}px`;
      this.bubbleArrow.style.left = `${Math.max(20, Math.min(bw - 32, this.x - left - 6)).toFixed(0)}px`;
      if (!this._bubbleRO && typeof ResizeObserver !== "undefined") { this._bubbleRO = new ResizeObserver(() => this._positionBubble()); this._bubbleRO.observe(this.bubbleEl); }
    }

    /* -------------------------------------------------------------------------
       Module H — les petites folies d'Octet (réactions, secrets, saisons)
       Tout reste discret : une réaction à la fois, une réplique au plus toutes les 20 s
       (sauf quand c'est vous qui jouez avec elle), rien en Mode Calme ni en pause.
       ------------------------------------------------------------------------- */
    _peutReagir() {
      return !this.destroyed && !this.prefs.hidden && !this._calme() && this.actorEl &&
        !["PAUSED", "MENU_OPEN", "GUIDING", "REPAIRING", "DRAGGED", "SLEEPING"].includes(this.state) && !this._enMission();
    }
    _decouvrir(id) {
      if (!DECOUVERTES[id] || this.secrets.ids.includes(id)) return;
      this.secrets.ids.push(id);
      ecrireJSON(CLE_SECRETS, this.secrets);
    }
    /** Pose une réaction (pose + réplique) pendant `duree` secondes. `force` : déclenchée par l'utilisateur. */
    reagir(mood, duree, replique, { force = false, id = null, son = null } = {}) {
      if (!this._peutReagir() || !this._dispo(mood)) return false;
      const now = performance.now();
      if (!force && now - this.derniereReplique < 20000) return false;
      if (this.jump && !this.jump.onLand) { this.x = this.jump.endX; this.y = this.jump.endY; this.currentPlatform = this.jump.targetPlatform; this.jump = null; }
      this.celebMood = mood;
      this.stateTimer = duree;
      this._setState("CELEBRATING");
      if (replique) { this._replique(replique); this.derniereReplique = now; }
      if (id) this._decouvrir(id);
      if (son && this.sound[son]) this.sound[son]();
      return true;
    }
    _replique(texte) {
      if (this.repliqueEl) this.repliqueEl.remove();
      const b = document.createElement("div");
      b.className = "octet-toast octet-quip";
      b.setAttribute("data-octet-ignore", "");
      b.setAttribute("aria-hidden", "true");
      b.textContent = texte;
      document.body.appendChild(b);
      this.repliqueEl = b;
      this.toastEl = b;
      this._placerFlottant(b, this.pillEl ? 38 : 0);
      this._later(() => { if (this.repliqueEl === b) { b.remove(); this.repliqueEl = null; if (this.toastEl === b) this.toastEl = null; } }, 2800);
    }

    /* Activités d'atelier quand Octet s'arrête sur un texte : selon l'heure, la saison, la page */
    _activite(p) {
      const h = new Date().getHours(), mois = new Date().getMonth() + 1, jour = new Date().getDate();
      const sombre = document.documentElement.dataset.theme === "dark" || document.documentElement.classList.contains("dark") ||
        window.matchMedia("(prefers-color-scheme: dark)").matches;
      const pool = ["hammer", "paint", "saw", "toolbox", "bigkey", "coil", "plan", "spyglass", "idea", "snack"];
      if (p && p.el && (p.el.textContent || "").length > 400) pool.push("book", "book");
      if (p && p.width < 110) pool.push("spool", "spool", "spool");
      if (this.prefs.sound) pool.push("flute");
      if (h >= 22 || h < 6) pool.push("candle", "candle", "stretch");
      else if (h < 10) pool.push("tea", "tea");
      if (sombre) pool.push("lantern", "lantern");
      if (mois >= 9 && mois <= 11) pool.push("acorns", "acorns");
      if (mois === 12 || mois <= 2) pool.push("scarf", "scarf");
      if (mois === 12 && jour >= 20) pool.push("gift");
      const dispo = pool.filter((m) => this._dispo(m));
      return dispo.length ? dispo[Math.floor(Math.random() * dispo.length)] : null;
    }

    /* Attraper Octet et le lancer */
    _onActorPointerDown(e) {
      if (e.button !== 0 || this.prefs.hidden || this.state === "MENU_OPEN" || this.state === "GUIDING") return;
      if (!this._calme() && this.corps) this.corps.squash(1.14, 0.86);
      this.prise = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t: performance.now(), hist: [] };
    }
    _onActorPointerMove(e) {
      const pr = this.prise;
      if (!pr || pr.id !== e.pointerId) {
        // caresse : aller-retour rapide de la souris au-dessus d'Octet
        if (e.pointerType !== "mouse") return;
        const now = performance.now();
        const dir = Math.sign(e.movementX || 0);
        if (!dir) return;
        if (dir !== this.caresseDir) { this.caresse.push(now); this.caresseDir = dir; }
        this.caresse = this.caresse.filter((t) => now - t < 1200);
        if (this.caresse.length >= 6) {
          this.caresse = [];
          this.reagir("joy", 1.6, ["Hihi, ça chatouille !", "Encore ! Encore !", "Arrête, je suis chatouilleuse !"][Math.floor(Math.random() * 3)], { force: true, id: "chatouilles" });
        }
        return;
      }
      const now = performance.now();
      pr.hist.push({ x: e.clientX, y: e.clientY, t: now });
      while (pr.hist.length > 6) pr.hist.shift();
      if (!this.traine && Math.hypot(e.clientX - pr.x0, e.clientY - pr.y0) > 8 && !this._calme() && this.state !== "PAUSED") {
        this.traine = true;
        try { this.actorEl.setPointerCapture(e.pointerId); } catch { /* ignoré */ }
        this.jump = null;
        this.celebMood = "surprise";
        this._setState("DRAGGED");
        this._retirerPastille();
        this._decouvrir("attraper");
      }
      if (this.traine) {
        const m = this._getMetrics();
        this.x = e.clientX;
        this.y = e.clientY + m.size * 0.45;
      }
    }
    _onActorPointerUp(e) {
      const pr = this.prise;
      this.prise = null;
      if (!pr || !this.traine) return;
      this.traine = false;
      this.ignorerClic = true;
      setTimeout(() => { this.ignorerClic = false; }, 50);
      const h = pr.hist, a = h[0], b = h[h.length - 1];
      const vitesse = a && b && b.t > a.t ? Math.hypot(b.x - a.x, b.y - a.y) / ((b.t - a.t) / 1000) : 0;
      // texte le plus proche sous le point de lâcher
      this.scanPlatforms();
      const sous = this.platforms
        .filter((p) => p.left - 10 <= this.x && this.x <= p.right + 10 && p.top >= this.y - 4)
        .sort((p, q) => p.top - q.top)[0];
      const cible = sous || this._pickNextPlatform();
      this.fallJump = true;
      this.fallMood = "fall";
      this.jumpTo(cible, {
        onLand: () => {
          if (vitesse > 1400) this._later(() => this.reagir("dizzy", 1.8, "Quel vol… tout tourne !", { force: true, id: "lancer" }), 200);
        }
      });
      if (this.jump) {
        this.jump.arcHeight = Math.max(8, Math.min(60, vitesse / 40));
        this.jump.endX = Math.max(cible.left + 10, Math.min(cible.right - 10, this.x + Math.max(-120, Math.min(120, (b && a ? (b.x - a.x) : 0)))));
        this.jump.duration = Math.max(0.35, Math.min(0.9, Math.abs(cible.top - this.y) / 900 + 0.3));
        this.stateTimer = 0.01;
      }
    }

    /* Clics répétés : la tête lui tourne */
    _compterClics() {
      const now = performance.now();
      this.clics = (this.clics || []).filter((t) => now - t < 1600);
      this.clics.push(now);
      if (this.clics.length >= 5) {
        this.clics = [];
        if (this.state === "MENU_OPEN") this.closeMenu(false);
        this.reagir("dizzy", 2, "Ouh là… arrêtez de me cliquer, la tête me tourne !", { force: true, id: "tournis" });
        return true;
      }
      return false;
    }

    /* Code secret ↑ ↑ ↓ ↓ ← → ← → B A */
    /* -------------------------------------------------------------------------
       Combinaisons secrètes : 1, 2 ou 3 mois d'accès offert à toutes les applications
       ------------------------------------------------------------------------- */
    _geste(g) {
      const now = performance.now();
      if (now - (this.dernierGeste || 0) > PAUSE_GESTES_MS) this.gestes = [];
      this.dernierGeste = now;
      this.gestes = (this.gestes || []).concat(g).slice(-GESTES_MAX);
      clearTimeout(this.verifTimer);
      const fleches = this.gestes.filter((x) => x !== "O").length;
      // Une combinaison se termine toujours en touchant Octet : on demande alors au serveur (une seule fois par saisie).
      if (g === "O" && fleches >= 4) {
        const saisie = this.gestes.join("");
        this.verifTimer = setTimeout(() => this._verifierGestes(saisie), DELAI_VERIF_MS);
        return true; // pendant une combinaison, toucher Octet n'ouvre pas son carnet
      }
      return false;
    }
    _appareil() {
      let id = null;
      try { id = JSON.parse(localStorage.getItem(CLE_APPAREIL) || "null"); } catch { id = null; }
      if (typeof id !== "string" || !/^[a-f0-9]{32}$/.test(id)) {
        const o = new Uint8Array(16);
        crypto.getRandomValues(o);
        id = Array.from(o, (b) => b.toString(16).padStart(2, "0")).join("");
        try { localStorage.setItem(CLE_APPAREIL, JSON.stringify(id)); } catch { /* navigation privée */ }
      }
      return id;
    }
    /* Demande au serveur si les derniers gestes forment une combinaison en service. Jamais de validation locale. */
    async _verifierGestes(saisie, { reprise = false } = {}) {
      if (this.destroyed || this.verifEnCours === saisie) return;
      const m = this._membreActuel();
      if (m && !m.jusquau && !reprise) return; // déjà membre : l'accès est déjà ouvert, rien à demander
      this.verifEnCours = saisie;
      const ctrl = new AbortController();
      const minuteur = setTimeout(() => ctrl.abort(), 9000);
      let rep = null, statut = 0;
      try {
        const r = await fetch(SECRETS_API, {
          method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", credentials: "omit", signal: ctrl.signal,
          body: JSON.stringify({ action: "essayer", appareil: this._appareil(), gestes: saisie })
        });
        statut = r.status;
        if (r.ok) rep = await r.json();
      } catch { statut = 0; }
      clearTimeout(minuteur);
      this.verifEnCours = null;
      if (this.destroyed) return;
      if (statut === 0 || statut >= 500) {
        // Réseau coupé ou serveur absent : parapluie, et on garde la saisie au sec pour plus tard.
        ecrireJSON(CLE_EN_ATTENTE, { gestes: saisie, le: Date.now() });
        this.reagir("umbrella", 3.4, "Le réseau fait des siennes… Je garde votre combinaison au sec et je la vérifie dès qu'il revient.", { force: true });
        return;
      }
      try { localStorage.removeItem(CLE_EN_ATTENTE); } catch { /* rien */ }
      if (statut === 429) { this.reagir("tea", 2.6, "Doucement… Je reprends mon souffle, réessayez dans quelques minutes.", { force: true }); return; }
      if (!rep || !rep.ok) { if (reprise) this.reagir("shrug", 2.2, "J'ai vérifié votre combinaison mise à l'abri : ce n'était pas la bonne.", { force: true }); return; }
      this.gestes = [];
      const niveau = Math.max(1, Math.min(3, Number(rep.niveau) || 1));
      this._combinaisonTrouvee({ id: `secret-${niveau}-mois`, mois: niveau, nom: String(rep.nom || "Combinaison secrète"), jusquau: rep.jusquau || null, deja: !!rep.deja });
    }
    /* Au chargement et au retour du réseau : une combinaison saisie hors ligne (moins de 7 jours) est enfin vérifiée. */
    _reprendreEnAttente() {
      if (!navigator.onLine) return;
      let a = null;
      try { a = JSON.parse(localStorage.getItem(CLE_EN_ATTENTE) || "null"); } catch { a = null; }
      if (!a || typeof a.gestes !== "string") return;
      if (!(Date.now() - Number(a.le) < 7 * 86400000)) { try { localStorage.removeItem(CLE_EN_ATTENTE); } catch { /* rien */ } return; }
      this._verifierGestes(a.gestes, { reprise: true });
    }
    _onToucheDebut(e) {
      if (e.touches.length !== 1) { this.glisse = null; return; }
      const t = e.touches[0];
      this.glisse = { x: t.clientX, y: t.clientY, t: performance.now(), surOctet: this.actorEl.contains(e.target) };
    }
    _onToucheFin(e) {
      const d = this.glisse; this.glisse = null;
      if (!d || d.surOctet || !e.changedTouches.length) return;
      const t = e.changedTouches[0], dx = t.clientX - d.x, dy = t.clientY - d.y;
      if (performance.now() - d.t > 1500 || Math.max(Math.abs(dx), Math.abs(dy)) < 45) return;
      this._geste(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "R" : "L") : (dy > 0 ? "D" : "U"));
    }
    _membreActuel() {
      let m = null;
      try { const c = document.cookie.match(/(?:^|; )ab_membre=([^;]*)/); if (c) m = JSON.parse(decodeURIComponent(c[1])); } catch { m = null; }
      if (!m) { try { m = JSON.parse(localStorage.getItem("alphabette.membre") || "null"); } catch { m = null; } }
      return m && typeof m.prenom === "string" ? m : null;
    }
    _ecrireMembre(m) {
      const json = JSON.stringify(m);
      try { localStorage.setItem("alphabette.membre", json); } catch { /* navigation privée */ }
      const dom = (location.hostname.match(/(?:^|\.)(alphabette\.(?:fr|eu))$/) || [])[1];
      document.cookie = `ab_membre=${encodeURIComponent(json)}; Path=/; Max-Age=${400 * 24 * 3600}; SameSite=Lax` +
        (location.protocol === "https:" ? "; Secure" : "") + (dom ? `; Domain=.${dom}` : "");
      window.dispatchEvent(new Event("alphabette:membre"));
    }
    _combinaisonTrouvee(c) {
      if (this.prefs.hidden) { this.prefs.hidden = false; this._savePrefs(); this._syncControlButtons(); }
      if (this.state === "MENU_OPEN") this.closeMenu(false);
      this._decouvrir(c.id);
      const m = this._membreActuel();
      if (m && !m.jusquau) {
        this.reagir("thumb", 2.4, `« ${c.nom} » trouvée ! Vous êtes déjà membre : l'accès vous est déjà offert.`, { force: true });
        return;
      }
      if (c.deja || !c.jusquau) {
        this.reagir("shrug", 2.4, `« ${c.nom} » a déjà servi sur cet appareil. Essayez une autre combinaison…`, { force: true });
        return;
      }
      this.sound.playBell();
      this._confettis();
      this.reagir("gift", 1.4, null, { force: true });
      this._later(() => this.openMenu({ view: "combinaison", combinaison: c }), 900);
    }
    _vueCombinaison(c) {
      const m = this._membreActuel();
      this.menuMoodOverride = "gift";
      this._renderVisual();
      this.bubbleTitle.textContent = `Bravo : « ${c.nom} » !`;
      this.bubbleSub.textContent = `${c.mois} mois d'accès offert à toutes les applications`;
      this.bubbleBody.innerHTML = `<form class="bubble-panel" data-combi>
          <p style="margin:0 0 8px">Vous avez trouvé une combinaison secrète de l'atelier. Indiquez votre prénom : toutes les applications alphabette vous reconnaîtront sur cet appareil.</p>
          <label for="octet-combi-prenom">Votre prénom ou pseudo :</label>
          <input type="text" id="octet-combi-prenom" maxlength="24" autocomplete="given-name" required value="${echapper((m && m.prenom) || "")}">
          <div class="bubble-panel-footer"><span></span><button type="submit" class="bubble-mini-btn">Activer mon accès</button></div>
          <div class="octet-status" data-combi-st role="status"></div>
        </form>`;
      const form = this.bubbleBody.querySelector("[data-combi]");
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const prenom = form.querySelector("input").value.replace(/[<>"]/g, "").replace(/\s+/g, " ").trim().slice(0, 24);
        const st = form.querySelector("[data-combi-st]");
        if (prenom.length < 2) { st.textContent = "Indiquez un prénom (2 lettres au moins)."; return; }
        const fin = new Date(c.jusquau); // date de fin donnée par le serveur, jamais calculée ici
        const actuel = this._membreActuel();
        // on ne raccourcit jamais un accès déjà ouvert plus long
        const jusquau = actuel && actuel.jusquau && Date.parse(actuel.jusquau) > fin.getTime() ? actuel.jusquau : fin.toISOString();
        this._ecrireMembre({ prenom, role: actuel && actuel.role && actuel.jusquau ? actuel.role : "invite", depuis: (actuel && actuel.depuis) || new Date().toISOString(), code: c.id, jusquau });
        const date = new Date(jusquau).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
        this.bubbleBody.innerHTML = `<div class="bubble-panel"><p style="margin:0"><strong>C'est fait, ${echapper(prenom)} !</strong><br>
          Accès offert jusqu'au ${echapper(date)}, sur cet appareil. Chut… gardez le secret (ou pas).</p></div>`;
        this._positionBubble();
      });
      this._positionBubble();
      form.querySelector("input").focus({ preventScroll: true });
    }

    _konami(e) {
      const code = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      this.konamiPos = k === code[this.konamiPos || 0] ? (this.konamiPos || 0) + 1 : (k === code[0] ? 1 : 0);
      if (this.konamiPos === code.length) {
        this.konamiPos = 0;
        if (this.state === "MENU_OPEN") this.closeMenu(false);
        if (this.reagir("bell", 1.2, "Ding ! Le code secret de l'atelier !", { force: true, id: "konami", son: "playBell" })) {
          this._later(() => { this.reagir("gift", 2.6, "Un cadeau pour vous : une pluie d'engrenages !", { force: true }); this._confettis(); }, 1250);
        }
      }
    }
    _confettis() {
      if (this._calme()) return;
      for (let i = 0; i < 36; i++) {
        const c = document.createElement("div");
        c.className = "octet-confetti";
        c.setAttribute("aria-hidden", "true");
        c.innerHTML = this._svgEngrenage();
        c.style.left = `${Math.random() * 100}vw`;
        c.style.setProperty("--d", `${2.2 + Math.random() * 2.2}s`);
        c.style.setProperty("--r", `${(Math.random() < 0.5 ? -1 : 1) * (180 + Math.random() * 540)}deg`);
        c.style.animationDelay = `${Math.random() * 0.8}s`;
        this.stageEl.appendChild(c);
        this._later(() => c.remove(), 5200);
      }
    }

    /* Événements de la page qui font réagir Octet */
    _onCopy(e) {
      if (e.target && e.target.closest && e.target.closest("#octet-stage")) return;
      this._later(() => this.reagir("thumb", 1.4, "Bien copié !", { id: "copie" }), 150);
    }
    _onReseau() {
      if (navigator.onLine) { this.reagir("thumb", 1.6, "Le réseau est revenu !", { force: true, id: "reseau" }); this._later(() => this._reprendreEnAttente(), 2500); }
      else this.reagir("umbrella", 3, "Plus de réseau… je m'abrite en attendant.", { force: true, id: "reseau" });
    }
    _onVisibilite() {
      if (document.hidden) { this.partiA = performance.now(); return; }
      if (this.partiA && performance.now() - this.partiA > 120000) {
        this.lastActivity = performance.now();
        if (this.state === "SLEEPING") this._wake();
        this._later(() => this.reagir("hello", 1.8, "Re-bonjour ! Je vous ai gardé la place.", { force: true, id: "retour" }), 900);
      }
      this.partiA = 0;
    }
    _onFocusChamp(e) {
      const c = e.target;
      if (!c || !c.matches || !c.matches("input[type='search'], input[type='text'], input:not([type]), textarea") || c.closest("#octet-stage, [data-octet-ignore]")) return;
      if (this.champsVus.has(c)) return;
      this.champsVus.add(c);
      this.reagir("idea", 1.6, "Une idée ? Je suis tout ouïe.", { id: "idee" });
    }
    _surveillerDefilement() {
      const bas = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 6;
      if (bas && !this.basAtteint && document.documentElement.scrollHeight > window.innerHeight * 1.6) {
        this.basAtteint = true;
        this._later(() => this.reagir("flag", 2.2, "Bout de la page atteint, bravo l'explorateur !", { id: "bout" }), 700);
      }
      if (window.scrollY > Math.max(900, window.innerHeight * 1.2)) this.etaitLoin = true;
      if (window.scrollY < 40 && this.etaitLoin) {
        this.etaitLoin = false;
        // après l'éventuelle descente en pissenlit
        this._later(() => this.reagir("rope", 1.8, "Hop, je remonte tout ça !", { id: "remonter" }), 1800);
      }
    }
    _onResizeFin() {
      const w = window.innerWidth;
      if (Math.abs(w - (this.largeurAvant || w)) > 80) this.reagir("push", 1.8, "Je pousse les murs, ne bougez pas !", { force: true, id: "murs" });
      this.largeurAvant = w;
    }
    _horloge() {
      const minutes = (performance.now() - this.debutVisite) / 60000;
      if (minutes >= 10 && !this.rappels.dix) {
        this.rappels.dix = true;
        this.reagir("watch", 2.6, "Déjà 10 minutes ici. Une petite pause pour les yeux ?", { id: "montre" });
      }
      if (minutes >= 25 && !this.rappels.the) {
        this.rappels.the = true;
        this.reagir("tea", 2.6, "Et si on faisait une pause thé ?", { id: "the" });
      }
    }
    _bonjourDuJour() {
      const auj = new Date().toISOString().slice(0, 10);
      const jour = new Date().getDate(), mois = new Date().getMonth() + 1;
      let dernier = "";
      try { dernier = localStorage.getItem(CLE_BONJOUR) || ""; } catch { /* ignoré */ }
      if (dernier === auj) { this._later(() => this.reagir("hello", 1.4, null, { force: true }), 900); return; }
      try { localStorage.setItem(CLE_BONJOUR, auj); } catch { /* ignoré */ }
      const h = new Date().getHours();
      let texte = h < 12 ? "Bonjour ! Belle matinée à l'atelier." : h < 18 ? "Bonjour ! Bienvenue à l'atelier." : "Bonsoir ! L'atelier est encore ouvert.";
      let mood = "hello";
      if (mois === 1 && jour === 1) { texte = "Bonne année ! Que vos idées tournent rond."; mood = "flag"; }
      else if (mois === 12 && jour >= 24 && jour <= 26) { texte = "Joyeuses fêtes ! J'ai un petit paquet pour vous."; mood = "gift"; }
      else if (mois === 4 && jour === 1) texte = "Bonjour ! Vérifiez votre dos… (c'est le 1er avril)";
      this._later(() => this.reagir(mood, 2.2, texte, { force: true, id: "bonjour" }), 1800);
    }

    _vueDecouvertes() {
      const api = this._createBubbleAPI();
      this.menuMoodOverride = "spyglass";
      this._renderVisual();
      const ids = Object.keys(DECOUVERTES);
      const n = ids.filter((id) => this.secrets.ids.includes(id)).length;
      this.bubbleTitle.textContent = "Mes petits secrets";
      this.bubbleSub.textContent = `${n} découverte${n > 1 ? "s" : ""} sur ${ids.length}`;
      this.bubbleBody.innerHTML = `<div class="bubble-panel"><ul class="octet-secrets">${ids.map((id) => {
        const ok = this.secrets.ids.includes(id);
        return `<li class="${ok ? "ok" : ""}" data-secret="${id}"><span aria-hidden="true">${ok ? "✔" : "?"}</span> <em>${echapper(ok ? DECOUVERTES[id][0] : DECOUVERTES[id][1])}</em></li>`;
      }).join("")}</ul>
        <p class="octet-transparence" data-octet-transparence style="margin:8px 0 0;font-size:.92em"></p>
        <div data-octet-chasse></div>
        <div class="bubble-panel-footer"><button type="button" class="bubble-mini-btn ghost" data-octet-back>← Menu</button></div></div>`;
      this.bubbleBody.querySelector("[data-octet-back]").addEventListener("click", () => api.showMainActions());
      this._positionBubble();
      this._carnetCombinaisons();
      this._carnetChasse();
    }
    /* Indices de la saison donnés par le serveur (jamais les gestes) + mention du nombre de combinaisons en jeu. */
    async _carnetCombinaisons() {
      const zone = this.bubbleBody.querySelector("[data-octet-transparence]");
      if (!zone) return;
      let infos = null;
      try { const r = await fetch(`${SECRETS_API}?infos`, { credentials: "omit" }); if (r.ok) infos = await r.json(); } catch { infos = null; }
      if (!infos || !zone.isConnected) return;
      for (const c of infos.combinaisons || []) {
        const li = this.bubbleBody.querySelector(`[data-secret="secret-${Number(c.niveau)}-mois"]:not(.ok) em`);
        if (li && c.indice) li.textContent = c.indice;
      }
      const nb = Number(infos.nombre) || 0;
      zone.textContent = nb
        ? `Cette saison, ${nb} combinaison${nb > 1 ? "s" : ""} secrète${nb > 1 ? "s" : ""} offre${nb > 1 ? "nt" : ""} 1 à 3 mois d'accès. Chacune ne sert qu'une fois par appareil. C'est un cadeau du créateur, sans achat ni tirage au sort.`
        : "Aucune combinaison secrète en jeu pour le moment : patience, la prochaine saison arrive.";
      this._positionBubble();
    }
    /* Chasse au trésor entre les applis : fragments trouvés (stockage local, voir /shared/octet-chasse.js). */
    _chargerChasse() {
      if (window.OctetChasse) return Promise.resolve(window.OctetChasse);
      if (!this.chassePromesse) this.chassePromesse = new Promise((ok) => {
        const sc = document.createElement("script");
        sc.id = "octet-chasse-js";
        sc.src = new URL("octet-chasse.js", (SCRIPT && SCRIPT.src) || `${location.origin}/shared/octet-widget.js`).href;
        sc.async = true;
        sc.onload = () => ok(window.OctetChasse || null);
        sc.onerror = () => ok(null);
        document.head.appendChild(sc);
        setTimeout(() => ok(window.OctetChasse || null), 5000);
      });
      return this.chassePromesse;
    }
    async _carnetChasse() {
      const zone = this.bubbleBody.querySelector("[data-octet-chasse]");
      const outil = await this._chargerChasse();
      if (!outil || !zone || !zone.isConnected) return;
      const { chasse, trouves } = await outil.etat();
      if (!chasse || !zone.isConnected) return;
      const total = chasse.indices.length, n = trouves.length, tout = n >= total;
      const phrase = chasse.indices.map((i) => (trouves.includes(i.id) ? i.fragment : "…")).join(" ");
      zone.innerHTML = `<h3 style="margin:12px 0 4px;font-size:1.05em">🗺️ ${echapper(chasse.titre || "La chasse au trésor")} : ${n} fragment${n > 1 ? "s" : ""} sur ${total}</h3>
        <ul class="octet-secrets">${chasse.indices.map((i) => {
          const ok = trouves.includes(i.id);
          return `<li class="${ok ? "ok" : ""}"><span aria-hidden="true">${ok ? "📜" : "?"}</span> ${ok ? `« ${echapper(i.fragment)} » <small>(${echapper(i.app || "")})</small>` : echapper(i.ou || "Quelque part dans une appli…")}</li>`;
        }).join("")}</ul>
        <p style="margin:6px 0 0"><strong>La phrase :</strong> <em>${echapper(phrase)}</em></p>
        ${tout && chasse.recompense ? `<p style="margin:6px 0 0"><strong>${echapper(chasse.recompense.titre || "Bravo !")}</strong> — ${echapper(chasse.recompense.texte || "")}</p>` : ""}`;
      if (tout) this._decouvrir("chasse");
      this._positionBubble();
    }

    /* -------------------------------------------------------------------------
       Événements, contrôles, nettoyage
       ------------------------------------------------------------------------- */
    _syncControlButtons() {
      this.btnPause.setAttribute("aria-pressed", String(this.prefs.paused));
      this.btnPause.textContent = this.prefs.paused ? "Reprendre" : "Pause";
      this.btnHide.setAttribute("aria-pressed", String(this.prefs.hidden));
      this.btnHide.textContent = this.prefs.hidden ? "Afficher" : "Masquer";
      this.actorEl.classList.toggle("hidden-mascot", this.prefs.hidden);
      this.btnSound.setAttribute("aria-pressed", String(this.prefs.sound));
      this.btnSound.textContent = this.prefs.sound ? "🔊" : "🔇";
      this.btnSound.setAttribute("aria-label", this.prefs.sound ? "Couper les sons d'Octet" : "Activer les sons d'Octet");
      this.debugLayer.classList.toggle("visible", !!this.prefs.debug);
    }

    _onScroll() {
      const dy = this.lastScrollY - window.scrollY;
      this.lastScrollY = window.scrollY;
      const now = performance.now();
      this.scrollHistory.push({ t: now, dy });
      while (this.scrollHistory.length && now - this.scrollHistory[0].t > 180) this.scrollHistory.shift();
      const rapide = Math.abs(this.scrollHistory.reduce((s, h) => s + h.dy, 0)) > 420;
      this._onActivity();

      this.y += dy;
      if (this.jump) { this.jump.startY += dy; this.jump.endY += dy; }
      // le texte sous ses pattes a bougé avec la page (sauf le « sol » virtuel, fixe à l'écran)
      if (this.currentPlatform && this.currentPlatform.tag !== "FLOOR") this.currentPlatform.top += dy;
      const cible = this.jump && this.jump.targetPlatform;
      if (cible && cible !== this.currentPlatform && cible.tag !== "FLOOR") cible.top += dy;
      if (this.state === "MENU_OPEN" || this.state === "GUIDING") {
        this.y = Math.max(this.config.topSafeMargin, Math.min(window.innerHeight - 28, this.y));
        this._positionBubble();
      }
      this._retirerPastille();
      if (!this.scrollRaf) {
        this.scrollRaf = requestAnimationFrame(() => {
          this.scrollRaf = null;
          this.scanPlatforms();
          this._scanGears();
          this._surveillerDefilement();
          const mission = this.jump && (this.jump.onLand || this.jump.forceMood);
          if (!mission && !["MENU_OPEN", "GUIDING", "PAUSED", "JUMPING", "REPAIRING"].includes(this.state) &&
              (this.y < this.config.topSafeMargin - 10 || this.y > window.innerHeight - 10)) {
            this.y = Math.max(this.config.topSafeMargin, Math.min(window.innerHeight - 20, this.y));
            this.fallJump = rapide && !this._calme();
            const versLeHaut = this.scrollHistory.reduce((t, h) => t + h.dy, 0) > 0;
            this.fallMood = this.fallJump && versLeHaut && this._dispo("dandelion") ? "dandelion" : "fall";
            this.jumpTo(this._pickNextPlatform());
            if (this.fallMood === "dandelion" && this.jump) {
              this.jump.duration = 1.5; this.jump.arcHeight = 20; this._decouvrir("pissenlit");
            }
          }
        });
      }
    }

    _onResize() {
      this._scheduleRescan(90);
      clearTimeout(this.resizeFinTimer);
      this.resizeFinTimer = setTimeout(() => { if (!this.destroyed) this._onResizeFin(); }, 450);
      this.x = Math.max(30, Math.min(window.innerWidth - 30, this.x));
      if (this.state === "MENU_OPEN") this._positionBubble();
    }
    _onDocClick(e) {
      this._onActivity(e);
      // composedPath : le bouton cliqué peut avoir été remplacé pendant le clic (changement de vue du carnet)
      const chemin = e.composedPath ? e.composedPath() : [e.target];
      const dedans = chemin.includes(this.bubbleEl) || chemin.includes(this.actorEl) || (e.target && !e.target.isConnected);
      if (this.state === "MENU_OPEN" && !dedans) this.closeMenu(false);
      /* Laboratoire : un avis ou un vote, Octet applaudit ou lève le pouce. */
      const b = !dedans && e.target && e.target.closest && e.target.closest("button, [role='button']");
      if (this.site === "eu" && b && !b.closest("[data-octet-ignore], #octet-controls") && /avis|vote|j.aime|merci|envoyer|👍|❤/i.test((b.getAttribute("aria-label") || "") + " " + b.textContent)) {
        this._later(() => this.reagir(Math.random() < 0.5 ? "thumb" : "bell", 1.6, null, { force: true }), 250);
      }
    }
    _onKeyDown(e) {
      this._onActivity(e);
      if (!e.target.closest || !e.target.closest("input, textarea, [contenteditable='true']")) {
        const g = { ArrowUp: "U", ArrowDown: "D", ArrowLeft: "L", ArrowRight: "R", o: "O", O: "O" }[e.key];
        if (g && this._geste(g)) return;
        this._konami(e);
      }
      if (e.key === "Escape" && this.state === "MENU_OPEN") { this.closeMenu(false); this.actorEl.focus(); }
    }
    _onReducedMotionChange(e) {
      if (e.matches && this.state !== "MENU_OPEN") {
        this.prefs.paused = true;
        this._syncControlButtons();
        this._setState("PAUSED");
      }
    }

    _bindEvents() {
      this.actorEl.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this.ignorerClic) return;
        if (this.guidage) { window.dispatchEvent(new CustomEvent("octet:guide-clic")); return; }
        const dormait = this.state === "SLEEPING";
        this._onActivity(e);
        if (this._geste("O")) return;
        if (this._compterClics()) return;
        if (dormait) {
          this._replique("Hein ? Je ne dormais pas, je réfléchissais !");
          this.derniereReplique = performance.now();
          this._decouvrir("reveil");
          return;
        }
        this.openMenu();
      });
      this.actorEl.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        this.reagir("shrug", 2.2, "Pas de menu secret ici… quoique : ↑ ↑ ↓ ↓ ← → ← → B A", { force: true, id: "clicdroit" });
      });
      this.actorEl.addEventListener("pointerdown", this._bound.onActorDown);
      this.actorEl.addEventListener("pointermove", this._bound.onActorMove);
      this.actorEl.addEventListener("pointerup", this._bound.onActorUp);
      this.actorEl.addEventListener("pointercancel", this._bound.onActorUp);
      this.btnClose.addEventListener("click", () => { this.closeMenu(false); this.actorEl.focus(); });
      this.btnPause.addEventListener("click", () => {
        if (this.state === "MENU_OPEN") this.closeMenu(false);
        this.prefs.paused = !this.prefs.paused;
        this._savePrefs(); this._syncControlButtons();
        if (this.prefs.paused) this._setState("PAUSED");
        else { this.lastActivity = performance.now(); this.stateTimer = 0.25; this._setState("IDLE"); }
      });
      this.btnHide.addEventListener("click", () => {
        this.prefs.hidden = !this.prefs.hidden;
        if (this.prefs.hidden && this.state === "MENU_OPEN") this.closeMenu(false);
        if (this.prefs.hidden) this._retirerPastille();
        this._savePrefs(); this._syncControlButtons();
        if (!this.prefs.hidden) this._later(() => this.reagir("peek", 1.8, "Coucou, c'est re-moi !", { force: true, id: "cachecache" }), 100);
      });
      this.btnSound.addEventListener("click", () => {
        this.prefs.sound = !this.prefs.sound;
        this.sound.activer(this.prefs.sound);
        this._savePrefs(); this._syncControlButtons();
        if (this.prefs.sound) this.sound.playPaper();
      });

      const passif = { passive: true };
      window.addEventListener("scroll", this._bound.onScroll, passif);
      window.addEventListener("resize", this._bound.onResize);
      window.addEventListener("pointermove", this._bound.onPointerMove, passif);
      window.addEventListener("pointerdown", this._bound.onActivity, passif);
      window.addEventListener("touchstart", this._bound.onActivity, passif);
      document.addEventListener("click", this._bound.onDocClick);
      document.addEventListener("keydown", this._bound.onKeyDown);
      document.addEventListener("selectionchange", this._bound.onSelection);
      this.reducedMotionQuery.addEventListener?.("change", this._bound.onReducedMotionChange);
      document.addEventListener("copy", this._bound.onCopy);
      document.addEventListener("touchstart", this._bound.onToucheDebut, { passive: true });
      document.addEventListener("touchend", this._bound.onToucheFin, { passive: true });
      document.addEventListener("visibilitychange", this._bound.onVisibilite);
      document.addEventListener("focusin", this._bound.onFocusChamp);
      window.addEventListener("online", this._bound.onReseau);
      window.addEventListener("offline", this._bound.onReseau);
      this._later(() => this._reprendreEnAttente(), 5000);
      this.horlogeId = setInterval(() => this._horloge(), 30000);

      this.mutationObserver = new MutationObserver((muts) => {
        if (muts.every((m) => this.stageEl.contains(m.target) || this.controlsEl.contains(m.target) || this.debugLayer.contains(m.target) ||
          (m.target.classList && (m.target.classList.contains("octet-gear-btn") || m.target.classList.contains("octet-toast") || m.target.classList.contains("octet-pill"))))) return;
        this._scheduleRescan(180);
        clearTimeout(this.structTimer);
        this.structTimer = setTimeout(() => { if (!this.destroyed) { this._scanGears(); this._scanCards(); } }, 400);
      });
      this.mutationObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
      this.resizeObserver = new ResizeObserver(() => this._scheduleRescan(150));
      this.resizeObserver.observe(document.body);
    }

    _initPositionAndState() {
      this.scanPlatforms();
      const startPlat = this.platforms.find((p) => p.tag === "H1") || this.platforms[0] || this._getFloorFallback();
      this.currentPlatform = startPlat;
      this.sectionMood = startPlat.mood || this.config.defaultMood;
      this.x = startPlat.left + Math.min(76, startPlat.width * 0.35);
      this.y = startPlat.top;
      if (this._calme()) this.prefs.paused = true;
      this._syncControlButtons();
      if (this.prefs.paused) this._setState("PAUSED");
      else { this.stateTimer = 0.9; this._setState("IDLE"); }
      this._applyTransform();
      this.rafId = requestAnimationFrame(this._bound.tick);
    }

    destroy() {
      this.destroyed = true;
      cancelAnimationFrame(this.rafId);
      cancelAnimationFrame(this.scrollRaf);
      clearTimeout(this.rescanTimer); clearTimeout(this.selectionTimer); clearTimeout(this.structTimer); clearTimeout(this.verifTimer);
      if (this.idleId && window.cancelIdleCallback) window.cancelIdleCallback(this.idleId);
      this.timers.forEach((t) => clearTimeout(t)); this.timers.clear();
      window.removeEventListener("scroll", this._bound.onScroll);
      window.removeEventListener("resize", this._bound.onResize);
      window.removeEventListener("pointermove", this._bound.onPointerMove);
      window.removeEventListener("pointerdown", this._bound.onActivity);
      window.removeEventListener("touchstart", this._bound.onActivity);
      document.removeEventListener("click", this._bound.onDocClick);
      document.removeEventListener("keydown", this._bound.onKeyDown);
      document.removeEventListener("selectionchange", this._bound.onSelection);
      document.removeEventListener("copy", this._bound.onCopy);
      document.removeEventListener("touchstart", this._bound.onToucheDebut);
      document.removeEventListener("touchend", this._bound.onToucheFin);
      document.removeEventListener("visibilitychange", this._bound.onVisibilite);
      document.removeEventListener("focusin", this._bound.onFocusChamp);
      window.removeEventListener("online", this._bound.onReseau);
      window.removeEventListener("offline", this._bound.onReseau);
      clearInterval(this.horlogeId);
      clearTimeout(this.resizeFinTimer);
      this.repliqueEl?.remove();
      this.reducedMotionQuery.removeEventListener?.("change", this._bound.onReducedMotionChange);
      this.mutationObserver?.disconnect();
      this.resizeObserver?.disconnect();
      this.cardObserver?.disconnect();
      document.querySelectorAll("[data-octet-bound]").forEach((card) => {
        card.removeEventListener("mouseenter", this._bound.onCardEnter);
        card.removeEventListener("mouseleave", this._bound.onCardLeave);
        card.removeEventListener("focusin", this._bound.onCardEnter);
        delete card.dataset.octetBound;
      });
      this.injectedGears.forEach((b) => b.remove());
      this.injectedGears = [];
      this._retirerPastille();
      this.toastEl?.remove();
      this.sound.fermer();
      this.corps?.destroy();
      if (window.octetInstance === this.corps) window.octetInstance = null;
      this.stageEl?.remove(); this.debugLayer?.remove(); this.controlsEl?.remove();
      document.getElementById(OctetEngine.STYLE_ID)?.remove();
      if (window.octet === this) window.octet = null;
    }
  }

  // jumpTo accepte des options (humeur forcée, rappel à l'atterrissage, point d'arrivée exact)
  const jumpToBase = OctetEngine.prototype.jumpTo;
  OctetEngine.prototype.jumpTo = function (platform, opts = {}) {
    jumpToBase.call(this, platform);
    if (opts.exactX != null && this.jump) this.jump.endX = opts.exactX;
    if (opts.big && this.jump) { this.jump.arcHeight = Math.max(this.jump.arcHeight, 150); this.jump.duration = Math.max(this.jump.duration, 0.75); }
    if (this.jump) { this.jump.forceMood = opts.forceMood || null; this.jump.onLand = opts.onLand || null; }
  };

  /* Visite guidée en 3 étapes : module séparé, chargé à côté de ce script (aucune dépendance externe). */
  const VISITE_SRC = SCRIPT && SCRIPT.src ? SCRIPT.src.replace(/octet-widget\.js(\?.*)?$/, "octet-onboarding.js") : "/shared/octet-onboarding.js";
  function chargerVisite(puis) {
    if (window.AlphabetteVisite) { if (puis) puis(); return; }
    let s = document.getElementById("octet-onboarding-js");
    if (!s) {
      s = document.createElement("script");
      s.id = "octet-onboarding-js"; s.src = VISITE_SRC; s.defer = true;
      document.head.appendChild(s);
    }
    if (puis) s.addEventListener("load", () => { if (window.AlphabetteVisite) puis(); }, { once: true });
  }
  function revoirVisite() { chargerVisite(() => window.AlphabetteVisite.revoir()); }

  window.OctetEngine = OctetEngine;
  window.OctetSoundEngine = OctetSoundEngine;
  const lancer = () => { if (!window.octet && document.body) { window.octet = new OctetEngine(); chargerVisite(); } };
  if (SCRIPT && SCRIPT.hasAttribute("data-no-autostart")) return;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", lancer);
  else lancer();
})();
