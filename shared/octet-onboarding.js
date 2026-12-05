/* ============================================================================
   Visite guidée d'Octet — 3 étapes, une seule fois par appareil
   Chargé automatiquement par octet-widget.js (aucune balise à ajouter).
   - Zéro dépendance, zéro cookie, zéro requête : un seul repère dans localStorage
     (« alphabette_octet_onboarding_done »).
   - Démarre seule 800 ms après l'arrivée d'Octet à la première visite (ordre de Valentin
     du 05/12/2026, exception à la règle d'or n° 1), puis plus jamais.
     On la revoit par le carnet d'Octet : « Revoir la visite guidée ».
   - Bulle parchemin (contraste AAA), flèche vers Octet, jamais coupée à 360 px.
   - Clavier : Échap ferme, Entrée ou → avance, ← recule. Boutons ≥ 48 px.
   - Lecture à voix haute par la voix unique d'Alphabette (alphabetteAudio), jamais speechSynthesis.
   ============================================================================ */
(function () {
  "use strict";
  if (typeof window === "undefined" || window.self !== window.top || window.AlphabetteVisite) return;

  const CLE = "alphabette_octet_onboarding_done";
  const DELAI_MS = 800;
  const PROPRIO_VOIX = "octet-visite";
  const ETAPES = [
    {
      texte: "Bienvenue dans l'atelier Alphabette ! Ici, zéro pub, zéro pistage : toutes tes données restent uniquement sur ton appareil.",
      cible: ["main h1", "h1"],
      mobile: 0.22,
      gauche: "Passer",
      droite: "Suivant 1/3"
    },
    {
      texte: "Teste chaque outil gratuitement pendant 7 jours, ou branche ta propre clé IA (Mistral, Gemini…) pour un usage illimité.",
      cible: ["#tarifs", "#nos-applications", "#applications", "main h2"],
      mobile: 0.62,
      gauche: "Précédent",
      droite: "Suivant 2/3"
    },
    {
      texte: "Besoin d'aide, envie d'explorer le labo (.eu) ou de proposer une idée ? Clique sur moi à tout moment !",
      cible: ["#idees", "#nos-applications", "#applications", "main h1", "h1"],
      mobile: 0.4,
      gauche: "Précédent",
      droite: "C'est parti !"
    }
  ];

  const lire = () => { try { return localStorage.getItem(CLE); } catch { return "1"; } };
  const ecrire = () => { try { localStorage.setItem(CLE, new Date().toISOString().slice(0, 10)); } catch { /* navigation privée */ } };
  const effacer = () => { try { localStorage.removeItem(CLE); } catch { /* navigation privée */ } };
  const calme = () => {
    try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.calme === "oui"; }
    catch { return false; }
  };
  const mobile = () => window.innerWidth < 640;

  const CSS = `
#octet-visite{position:fixed;left:12px;top:12px;z-index:9996;box-sizing:border-box;width:min(22rem,calc(100vw - 24px));
  max-height:calc(100vh - 24px);overflow:visible;padding:16px 16px 14px;background:#FAF6EE;color:#1E1810;border:3px solid #5C4328;
  border-radius:16px;box-shadow:0 10px 28px rgba(30,24,16,.22);font-family:Georgia,'Iowan Old Style','Palatino Linotype',serif;
  font-size:1.0625rem;line-height:1.5;opacity:1;transition:opacity .18s ease}
#octet-visite *{box-sizing:border-box}
#octet-visite[hidden]{display:none!important}
#octet-visite[data-vol="oui"]{opacity:.12}
#octet-visite .ov-defile{max-height:calc(100vh - 60px);overflow:auto}
#octet-visite .ov-fleche{position:absolute;left:var(--ov-fleche,50%);width:18px;height:18px;margin-left:-9px;background:#FAF6EE;
  border:3px solid #5C4328;transform:rotate(45deg)}
#octet-visite[data-placement="dessus"] .ov-fleche{bottom:-11px;border-top:0;border-left:0}
#octet-visite[data-placement="dessous"] .ov-fleche{top:-11px;border-bottom:0;border-right:0}
#octet-visite[data-placement="aucune"] .ov-fleche{display:none}
#octet-visite .ov-tete{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin:0 0 6px}
#octet-visite .ov-titre{margin:0;font-size:1rem;font-weight:700;letter-spacing:.02em;color:#5C4328}
#octet-visite .ov-titre:focus{outline:none}
#octet-visite .ov-texte{margin:0 0 12px;color:#1E1810}
#octet-visite button{display:inline-flex;align-items:center;justify-content:center;gap:.35em;min-width:48px;min-height:48px;
  margin:0;padding:.45em 1em;border-radius:12px;font:inherit;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;
  font-size:1rem;font-weight:700;line-height:1.2;cursor:pointer;-webkit-tap-highlight-color:transparent}
#octet-visite button:focus-visible{outline:3px solid #1E1810;outline-offset:3px}
#octet-visite .ov-fermer{flex:none;width:48px;padding:0;background:transparent;color:#1E1810;border:2px solid transparent;font-size:1.6rem}
#octet-visite .ov-fermer:hover{border-color:#5C4328}
#octet-visite .ov-rang{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
#octet-visite .ov-nav{display:flex;flex-wrap:wrap;gap:8px;margin-left:auto}
#octet-visite .ov-2{background:#FAF6EE;color:#1E1810;border:2px solid #5C4328}
#octet-visite .ov-2:hover{background:#F0E7D6}
#octet-visite .ov-1{background:#5C4328;color:#FAF6EE;border:2px solid #5C4328}
#octet-visite .ov-1:hover{background:#4A3520}
#octet-visite .ov-voix{background:transparent;color:#1E1810;border:2px solid #5C4328;padding:0 .7em;font-weight:600}
#octet-visite .ov-voix[aria-pressed="true"]{background:#F0E7D6}
#octet-visite .ov-points{display:flex;gap:6px;margin:0 0 10px;padding:0;list-style:none}
#octet-visite .ov-points li{width:10px;height:10px;border-radius:50%;border:2px solid #5C4328}
#octet-visite .ov-points li[aria-current="step"]{background:#5C4328}
@media (max-width:380px){#octet-visite{padding:14px 12px 12px;font-size:1rem}#octet-visite .ov-nav{width:100%}#octet-visite .ov-nav button{flex:1 1 0}}
@media (prefers-reduced-motion:reduce){#octet-visite{transition:none}}
@media print{#octet-visite{display:none!important}}
@media (forced-colors:active){#octet-visite,#octet-visite .ov-fleche,#octet-visite button{border-color:CanvasText}}
`;

  let bulle = null, etape = 0, ouverte = false, focusAvant = null, minuteur = null, suivi = null, desabonner = null;

  function injecterStyle() {
    if (document.getElementById("octet-visite-css")) return;
    const s = document.createElement("style");
    s.id = "octet-visite-css";
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function el(tag, attrs = {}, texte) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (texte != null) e.textContent = texte;
    return e;
  }

  function construire() {
    if (bulle) return bulle;
    injecterStyle();
    bulle = el("div", {
      id: "octet-visite", role: "dialog", "aria-modal": "false", "aria-labelledby": "octet-visite-titre",
      "aria-describedby": "octet-visite-texte", "data-octet-ignore": "", "data-no-print": "", translate: "no", hidden: ""
    });
    const defile = el("div", { class: "ov-defile" });
    const tete = el("div", { class: "ov-tete" });
    const titre = el("h2", { class: "ov-titre", id: "octet-visite-titre", tabindex: "-1" }, "Visite guidée");
    const fermer = el("button", { type: "button", class: "ov-fermer", "aria-label": "Fermer la visite guidée", title: "Fermer (Échap)" }, "×");
    fermer.addEventListener("click", () => terminer());
    tete.append(titre, fermer);
    const points = el("ol", { class: "ov-points", "aria-hidden": "true" });
    ETAPES.forEach(() => points.append(el("li")));
    const texte = el("p", { class: "ov-texte", id: "octet-visite-texte", "aria-live": "polite", "aria-atomic": "true" });
    const rang = el("div", { class: "ov-rang" });
    const voix = el("button", { type: "button", class: "ov-voix", "aria-pressed": "false", "aria-label": "Écouter ce message à voix haute" }, "🔈 Écouter");
    voix.addEventListener("click", basculerVoix);
    const nav = el("div", { class: "ov-nav" });
    const gauche = el("button", { type: "button", class: "ov-2", "data-ov": "gauche" });
    const droite = el("button", { type: "button", class: "ov-1", "data-ov": "droite" });
    gauche.addEventListener("click", () => (etape === 0 ? terminer() : aller(etape - 1)));
    droite.addEventListener("click", () => (etape === ETAPES.length - 1 ? terminer() : aller(etape + 1)));
    nav.append(gauche, droite);
    rang.append(voix, nav);
    defile.append(tete, points, texte, rang);
    bulle.append(el("span", { class: "ov-fleche", "aria-hidden": "true" }), defile);
    bulle.addEventListener("keydown", clavier);
    document.body.appendChild(bulle);
    return bulle;
  }

  function clavier(e) {
    if (!ouverte) return;
    const surBouton = e.target && e.target.closest && e.target.closest("button");
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); terminer(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); e.stopPropagation(); etape < ETAPES.length - 1 ? aller(etape + 1) : terminer(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); e.stopPropagation(); if (etape > 0) aller(etape - 1); }
    else if (e.key === "Enter" && !surBouton) { e.preventDefault(); e.stopPropagation(); etape < ETAPES.length - 1 ? aller(etape + 1) : terminer(); }
    else if (e.key === "Tab") {
      /* La bulle n'est pas modale, mais Tab reste dans la visite tant qu'elle est ouverte (Échap pour en sortir). */
      const f = Array.from(bulle.querySelectorAll("button")).filter((b) => b.offsetParent !== null);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  }
  /* Échap fonctionne même si le focus est ailleurs dans la page */
  function echapGlobal(e) { if (ouverte && e.key === "Escape" && !bulle.contains(e.target)) terminer(); }

  /* ---------- Voix (alphabetteAudio, voix unique d'Alphabette) ---------- */
  function majVoix() {
    if (!bulle) return;
    const b = bulle.querySelector(".ov-voix");
    const a = window.alphabetteAudio;
    const st = a && a.lireEtat ? a.lireEtat() : null;
    const etat = st && st.proprietaire === PROPRIO_VOIX ? st.etat : "repos";
    b.textContent = etat === "preparation" ? "⏳ Préparation…" : etat === "lecture" ? "⏹ Arrêter" : "🔈 Écouter";
    b.setAttribute("aria-pressed", String(etat !== "repos"));
    b.setAttribute("aria-label", etat === "repos" ? "Écouter ce message à voix haute" : "Arrêter la lecture");
  }
  function arreterVoix() {
    const a = window.alphabetteAudio;
    try { if (a && a.lireEtat && a.lireEtat().proprietaire === PROPRIO_VOIX) a.stop(); } catch { /* ignoré */ }
  }
  async function obtenirVoix() {
    if (window.alphabetteAudio) return window.alphabetteAudio;
    if (window.octet && typeof window.octet._voix === "function") return window.octet._voix();
    return null;
  }
  async function basculerVoix() {
    const b = bulle.querySelector(".ov-voix");
    b.textContent = "⏳ Préparation…";
    const a = await obtenirVoix();
    if (!a) { b.textContent = "🔇 Voix indisponible"; b.disabled = true; return; }
    if (!desabonner && a.abonner) desabonner = a.abonner(majVoix);
    const st = a.lireEtat ? a.lireEtat() : {};
    if (st.proprietaire === PROPRIO_VOIX && st.etat !== "repos") a.stop();
    else a.play(ETAPES[etape].texte, PROPRIO_VOIX);
    majVoix();
  }

  /* ---------- Placement de la bulle près d'Octet ---------- */
  function rectOctet() {
    const a = document.getElementById("octet-actor");
    if (!a || a.classList.contains("hidden-mascot")) return null;
    const r = a.getBoundingClientRect();
    return r.width > 1 ? r : null;
  }
  function placer() {
    if (!bulle || !ouverte) return;
    const pad = 12, vw = document.documentElement.clientWidth || window.innerWidth, vh = window.innerHeight;
    const bw = bulle.offsetWidth, bh = bulle.offsetHeight;
    const o = rectOctet();
    let left, top, placement;
    if (!o) {
      placement = "aucune";
      left = (vw - bw) / 2;
      top = vh - bh - pad - 8;
    } else {
      const cx = o.left + o.width / 2;
      const placeDessus = o.top - pad - 14, placeDessous = vh - o.bottom - pad - 14;
      placement = placeDessus >= bh || placeDessus > placeDessous ? "dessus" : "dessous";
      top = placement === "dessus" ? o.top - bh - 14 : o.bottom + 14;
      left = cx - bw / 2;
      left = Math.max(pad, Math.min(vw - bw - pad, left));
      bulle.style.setProperty("--ov-fleche", `${Math.max(22, Math.min(bw - 22, cx - left)).toFixed(0)}px`);
    }
    top = Math.max(pad, Math.min(vh - bh - pad, top));
    bulle.dataset.placement = placement;
    bulle.style.left = `${Math.round(left)}px`;
    bulle.style.top = `${Math.round(top)}px`;
  }
  /* Suivre Octet tant que la visite est ouverte (rAF léger, arrêté à la fermeture) */
  function suivre() {
    let avant = "";
    const boucle = () => {
      if (!ouverte) { suivi = null; return; }
      const o = rectOctet();
      const cle = o ? `${o.left | 0},${o.top | 0}` : "x";
      if (cle !== avant && bulle.dataset.vol !== "oui") { avant = cle; placer(); }
      suivi = requestAnimationFrame(boucle);
    };
    if (!suivi) suivi = requestAnimationFrame(boucle);
  }

  /* ---------- Zone visée et déplacement d'Octet ---------- */
  function cibleBureau(selecteurs) {
    for (const q of selecteurs) {
      const e = Array.from(document.querySelectorAll(q)).find((n) => {
        if (n.closest("header, nav, dialog, [role='dialog'], #octet-stage, #octet-visite")) return false;
        const r = n.getBoundingClientRect();
        return r.width > 20 && r.height > 6;
      });
      if (e) return e;
    }
    return null;
  }
  function zoneEtape(i, puis) {
    const vw = window.innerWidth, vh = window.innerHeight;
    if (mobile()) {
      /* Téléphone : rien ne défile, Octet se pose bien visible, au-dessus de la ligne de flottaison */
      const x = vw * ETAPES[i].mobile;
      const top = Math.round(vh * 0.38);
      puis({ left: x - 50, right: x + 50, width: 100, top, bottom: top + 10, height: 10 });
      return;
    }
    const e = cibleBureau(ETAPES[i].cible);
    if (!e) { puis(null); return; }
    const r = e.getBoundingClientRect();
    if (r.top < 140 || r.top > vh - 300) {
      e.scrollIntoView({ behavior: calme() ? "auto" : "smooth", block: "center" });
      setTimeout(() => { if (ouverte) puis(e.getBoundingClientRect()); }, calme() ? 60 : 520);
    } else puis(r);
  }

  function aller(i) {
    if (!bulle) return;
    etape = Math.max(0, Math.min(ETAPES.length - 1, i));
    arreterVoix();
    const E = ETAPES[etape];
    bulle.querySelector(".ov-texte").textContent = E.texte;
    bulle.querySelector("#octet-visite-titre").textContent = `Visite guidée · étape ${etape + 1} sur ${ETAPES.length}`;
    const g = bulle.querySelector("[data-ov='gauche']"), d = bulle.querySelector("[data-ov='droite']");
    g.textContent = E.gauche; d.textContent = E.droite;
    g.setAttribute("aria-label", etape === 0 ? "Passer la visite guidée" : "Étape précédente");
    d.setAttribute("aria-label", etape === ETAPES.length - 1 ? "Terminer la visite : c'est parti !" : `Étape suivante (${etape + 1} sur ${ETAPES.length})`);
    bulle.querySelectorAll(".ov-points li").forEach((li, k) => { if (k === etape) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); });
    majVoix();
    const actif = document.activeElement;
    if (!bulle.contains(actif) || actif === g || actif === d) d.focus({ preventScroll: true });
    placer();

    const o = window.octet;
    if (!o || typeof o.guider !== "function") return;
    bulle.dataset.vol = calme() ? "non" : "oui";
    let fini = false;
    const arrivee = () => { if (fini) return; fini = true; bulle.dataset.vol = "non"; placer(); };
    setTimeout(arrivee, 1800); // filet : la bulle réapparaît même si Octet ne se pose pas
    zoneEtape(etape, (rect) => { if (ouverte) o.guider(rect, arrivee); });
  }

  function ouvrir() {
    if (ouverte) return;
    if (!document.body) return;
    construire();
    ouverte = true;
    focusAvant = document.activeElement;
    bulle.removeAttribute("hidden");
    document.addEventListener("keydown", echapGlobal);
    window.addEventListener("resize", placer);
    window.addEventListener("octet:guide-clic", focusBulle);
    suivre();
    aller(0);
  }
  function focusBulle() { if (ouverte) bulle.querySelector("[data-ov='droite']").focus({ preventScroll: true }); }

  function terminer() {
    if (!ouverte) return;
    ouverte = false;
    ecrire();
    arreterVoix();
    if (desabonner) { try { desabonner(); } catch { /* ignoré */ } desabonner = null; }
    if (suivi) { cancelAnimationFrame(suivi); suivi = null; }
    document.removeEventListener("keydown", echapGlobal);
    window.removeEventListener("resize", placer);
    window.removeEventListener("octet:guide-clic", focusBulle);
    bulle.setAttribute("hidden", "");
    bulle.dataset.vol = "non";
    if (window.octet && typeof window.octet.finGuidage === "function") window.octet.finGuidage();
    const retour = focusAvant && focusAvant.isConnected && focusAvant !== document.body ? focusAvant : document.getElementById("octet-actor");
    if (retour && retour.focus) retour.focus({ preventScroll: true });
    focusAvant = null;
  }

  /* Démarrage automatique : une seule fois, 800 ms après l'arrivée d'Octet (s'il est affiché) */
  function demarrageAuto() {
    if (lire()) return;
    let essais = 0;
    const attendre = () => {
      const o = window.octet;
      if (o && o.actorEl) {
        if (o.prefs && o.prefs.hidden) return; // Octet masqué : on ne s'impose pas
        minuteur = setTimeout(() => { if (!lire()) ouvrir(); }, DELAI_MS);
        return;
      }
      if (++essais < 40) setTimeout(attendre, 150);
    };
    attendre();
  }

  window.AlphabetteVisite = {
    lancer: ouvrir,
    revoir() { clearTimeout(minuteur); effacer(); if (ouverte) aller(0); else ouvrir(); },
    fermer: terminer,
    estFaite: () => !!lire(),
    CLE
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrageAuto, { once: true });
  else demarrageAuto();
})();
