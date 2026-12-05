/**
 * scripts/labo/premier-visiteur.mjs — outils du « Jury Premier Visiteur » (docs/labo/JURY-PREMIER-VISITEUR.md).
 *
 *   node scripts/labo/premier-visiteur.mjs preparer [https://alphabette.eu] [--max 3] [--apps id,id] [--essai]
 *       → choisit 3 applis par rotation, les ouvre sur un téléphone VIERGE (320×568, aucun stockage, aucune connexion),
 *         range 2 captures + des mesures brutes + une mini-fiche de contexte dans /tmp/premier-visiteur/<date>/<id>/
 *         et écrit /tmp/premier-visiteur/lot.json (lu par la commande /jury-premier-visiteur).
 *   node scripts/labo/premier-visiteur.mjs verdict <verdict.json…> [--essai]
 *       → valide le verdict d'une appli (format strict), applique la période de calme de 7 jours,
 *         journalise, et range le ticket (TICKET) ou le renvoi à Valentin (A_VOIR_VALENTIN).
 *   node scripts/labo/premier-visiteur.mjs etat
 *       → rotation et derniers verdicts.
 *   node scripts/labo/premier-visiteur.mjs mode [observation|actif]
 *       → affiche ou règle le mode (défaut : observation, 3 nuits à blanc sur le vrai alphabette.eu : aucun ticket envoyé).
 *   node scripts/labo/premier-visiteur.mjs apres-liste [--tout]
 *   node scripts/labo/premier-visiteur.mjs apres-preparer <suivi_id…> [--base https://alphabette.eu] [--essai]
 *   node scripts/labo/premier-visiteur.mjs apres-verdict <fichier…>
 *       → contrôle « Avant / Après » d'un ticket traité (l'Arbitre seul : REGLE, TOUJOURS_LA ou PIRE_QU_AVANT).
 *   node scripts/labo/premier-visiteur.mjs debloquer <app_id> <critere>
 *       → Valentin seulement : lève le blocage posé par un PIRE_QU_AVANT.
 *   node scripts/labo/premier-visiteur.mjs bilan [AAAA-MM] [--ecrire]
 *       → mini-bilan cumulatif du mois (5 à 8 lignes).
 *
 * Ce script ne juge rien : il mesure et il garde les garde-fous. Le débat est mené par les 3 agents du Jury
 * (.claude/agents/premier-visiteur.md, avocat-ne-touche-a-rien.md, arbitre-jury.md). Il ne modifie ni Chaos
 * (scripts/labo/chaos.mjs), ni l'Atelier qualité, ni le Conseil des Agents, ni alphabette.fr.
 * Aucune clé, aucun cookie, aucune requête tierce (les hôtes hors alphabette.eu / .fr sont refusés pendant la visite).
 *
 * Variables : JURY_SORTIE (dossier de travail, défaut /tmp/premier-visiteur), JURY_DONNEES (défaut data/labo),
 * CHROME_PATH (navigateur à utiliser si Playwright n'a pas le sien).
 */
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { brouillonDepuisJury, ficheBrouillon, modeDe } from './evolution.mjs';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ARGV = process.argv.slice(2);
const ESSAI = ARGV.includes('--essai');
export const SORTIE = process.env.JURY_SORTIE || '/tmp/premier-visiteur';
export const DONNEES = process.env.JURY_DONNEES || (ESSAI ? path.join(SORTIE, 'essai-donnees') : path.join(RACINE, 'data/labo'));
export const F_ROTATION = path.join(DONNEES, 'premier-visiteur-rotation.json');
export const F_HISTORIQUE = path.join(DONNEES, 'premier-visiteur-historique.json');

export const F_CONFIG = path.join(DONNEES, 'jury-config.json');
export const F_SUIVI = path.join(DONNEES, 'premier-visiteur-suivi.json');
export const F_BLOCAGES = path.join(DONNEES, 'premier-visiteur-blocages.json');
export const DIR_CAPTURES = path.join(DONNEES, 'jury-captures');
export const DELAI_CHARGEMENT_MS = Number(process.env.JURY_DELAI_CHARGEMENT_MS) || 20000;
export const RESULTATS_APRES = ['REGLE', 'TOUJOURS_LA', 'PIRE_QU_AVANT'];
const CONFIG_DEFAUT = { mode: 'observation', nuits_observation: 3, nuits_observees: 0, derniere_nuit_observee: null };

export const ECRAN = { largeur: 320, hauteur: 568 };
export const MAX_APPS = 3;
export const CALME_JOURS = 7;
export const CRITERES = ['but', 'contenu', 'premier_geste', 'impasse'];
export const VERDICTS = ['RIEN_A_FAIRE', 'TICKET', 'A_VOIR_VALENTIN'];
const CONSERVER_JOURS = 90;

const lireJson = (p, defaut) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return defaut; } };
const ecrireJson = (p, v) => { mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, JSON.stringify(v, null, 2) + '\n'); };
export const aujourdhui = (d = new Date()) => d.toISOString().slice(0, 10);
const jours = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const masquer = (t) => String(t ?? '').replace(/\b((?:https?|wss?):\/\/[^\s?#"'<>)]+)[?#][^\s"'<>)]*/gi, '$1?…').replace(/\b[A-Za-z0-9_\-+/=]{32,}\b/g, '[masqué]').slice(0, 300);

/* ------------------------------------------------------------------ rotation */

/** Les `max` applis inspectées le moins récemment (jamais vues d'abord), à égalité dans l'ordre de la liste. */
export function choisirApps(apps, rotation, max = MAX_APPS) {
  const vu = rotation?.passages ?? {};
  return apps
    .map((a, i) => ({ a, i, dernier: vu[a.id] ?? '' }))
    .sort((x, y) => (x.dernier < y.dernier ? -1 : x.dernier > y.dernier ? 1 : x.i - y.i))
    .slice(0, max)
    .map((x) => x.a);
}

/* ------------------------------------------------------------------ historique et période de calme */

const lireHistorique = () => lireJson(F_HISTORIQUE, { entrees: [] });

/** Réglage du Jury. Par défaut : « observation » (le Jury juge et consigne, mais n'envoie aucun ticket). */
export function lireConfig() {
  const reel = lireJson(path.join(RACINE, 'data/labo/jury-config.json'), {});
  return { ...CONFIG_DEFAUT, ...reel, ...lireJson(F_CONFIG, {}) };
}
export const observationTerminee = (c) => c.nuits_observees >= c.nuits_observation;

/** Sujets (appli + critère) où une régression a été constatée : plus de modification automatique tant que Valentin n'a pas levé le blocage. */
export const estBloque = (blocages, appId, critere) => (blocages?.blocages ?? []).some((b) => b.app_id === appId && b.critere === critere);

/** Critères déjà réglés (TICKET ou RIEN_A_FAIRE) pour cette appli dans les 7 derniers jours. */
export function sujetsAuCalme(historique, appId, date = aujourdhui()) {
  return [...new Set((historique.entrees ?? [])
    .filter((e) => !e.observation && e.app_id === appId && ['TICKET', 'RIEN_A_FAIRE'].includes(e.verdict) && jours(e.date, date) < CALME_JOURS)
    .map((e) => e.critere))];
}

/* ------------------------------------------------------------------ mini-fiche de contexte */

const NATURES = [
  ['jeu', /\b(jeu|jeux|quiz|puzzle|jouer|partie|score|pyramide|classez|élisez|elisez|devin|mots|échecs|echecs)\b/i],
  ['info', /\b(actualit|info|infos|journal|presse|article|lecture|vidéo|video|magazine|veille|news|fil)\b/i],
];

/** 2 à 3 lignes sur la nature de l'appli (info, outil, jeu) et son but, tirées du registre du dépôt puis de la page. */
export function ficheContexte(app, registre, page = {}) {
  const r = (registre?.apps ?? []).find((x) => x.id === app.id) ?? {};
  const description = (r.description || app.description || page.meta_description || '').trim();
  const brut = [r.groupe, app.groupe, r.name || app.name, description].filter(Boolean).join(' ');
  let nature = 'outil';
  if (/jeux/i.test(r.groupe ?? app.groupe ?? '')) nature = 'jeu';
  else for (const [n, re] of NATURES) if (re.test(brut)) { nature = n; break; }
  const lignes = [
    `Nature : ${nature === 'info' ? "appli d'information (contenu à lire)" : nature === 'jeu' ? 'jeu (on joue, on ne lit pas)' : 'outil (on accomplit une tâche, pas un fil de contenu)'}.`,
    `But principal : ${description || page.h1 || page.titre || 'non précisé dans le dépôt'}`.slice(0, 220),
  ];
  if (nature !== 'info') lignes.push("Un outil ou un jeu n'a pas à afficher de longues listes : ne pas le juger comme un fil d'actualité.");
  return { nature, source: r.id ? 'data/apps-registry.json' : page.meta_description ? 'page' : 'aucune', lignes };
}

/* ------------------------------------------------------------------ inspection (Playwright) */

/** Exécutée dans la page : mesures brutes du premier écran, sans aucun jugement. */
function mesurerPage() {
  const L = window.innerWidth, H = window.innerHeight;
  const IGNORE = 'header, nav, footer, script, style, noscript, [data-ab-barre], [id*="barre" i], [class*="alphabette-barre" i], [class*="ab-barre" i]';
  const visible = (e) => {
    const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return null;
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= L) return null;
    return r;
  };
  // Bas des bandeaux collés en haut (double barre) : on ne juge que ce qui est dessous.
  let bas = 0;
  for (const e of document.querySelectorAll('body *')) {
    const s = getComputedStyle(e);
    if (!['fixed', 'sticky'].includes(s.position)) continue;
    const r = e.getBoundingClientRect();
    if (r.top <= 1 && r.height > 20 && r.height < 160 && r.width >= L * 0.9) bas = Math.max(bas, r.bottom);
  }
  const ok = (e) => !e.closest(IGNORE);
  let texte = 0;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    const t = n.nodeValue.replace(/\s+/g, ' ').trim(); const p = n.parentElement;
    if (!t || !p || !ok(p) || p.closest('button, [role=button], a[class*="btn" i], option, label')) continue;
    const r = visible(p); if (r && r.bottom > bas) texte += t.length;
  }
  const SEL_CONTENU = 'article, li, [role=listitem], [role=article], [class*="card" i], [class*="carte" i], [class*="tile" i], [class*="item" i]';
  const contenu = [...document.querySelectorAll(SEL_CONTENU)].filter((e) => {
    if (!ok(e) || e.querySelector(SEL_CONTENU)) return false;
    const r = visible(e); return r && r.width >= 40 && r.height >= 30 && r.bottom > bas;
  });
  const interactifs = [...document.querySelectorAll('button, [role=button], a[href], input:not([type=hidden]), select, textarea, summary')].filter((e) => ok(e) && visible(e));
  const nom = (e) => (e.innerText || e.getAttribute('aria-label') || e.value || e.placeholder || e.title || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const boutons = interactifs.filter((e) => e.matches('button, [role=button], input[type=submit], input[type=button]') || (e.matches('a[href]') && /btn|button|bouton/i.test(e.className)));
  const champs = interactifs.filter((e) => e.matches('input, select, textarea'));
  const medias = [...document.querySelectorAll('img, canvas, video, svg')].filter((e) => { const r = ok(e) && visible(e); return r && r.width >= 48 && r.height >= 48 && r.bottom > bas; });
  // Zones vides : 8 colonnes × 10 lignes sous la double barre ; une case est « occupée » si l'élément du dessus porte
  // du texte, un média, un contrôle ou un fond propre qui n'est pas celui de toute la page.
  let vides = 0, total = 0;
  const hauteurUtile = H - bas;
  for (let ligne = 0; ligne < 10; ligne++) for (let col = 0; col < 8; col++) {
    const x = Math.min(L - 1, Math.round((col + 0.5) * L / 8)), y = Math.round(bas + (ligne + 0.5) * hauteurUtile / 10);
    total++;
    const e = document.elementFromPoint(x, y);
    if (!e || e === document.documentElement || e === document.body) { vides++; continue; }
    const s = getComputedStyle(e), r = e.getBoundingClientRect();
    const propre = [...e.childNodes].some((c) => c.nodeType === 3 && c.nodeValue.trim());
    const media = e.matches('img, canvas, video, svg, svg *, input, textarea, select, button, iframe');
    const fond = (s.backgroundImage !== 'none' || !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor)) && r.width * r.height < 0.6 * L * H;
    if (!(propre || media || fond)) vides++;
  }
  const grands = [...document.querySelectorAll('[role=dialog], [aria-modal=true], dialog[open], [class*="modal" i], [class*="popup" i], [class*="overlay" i], [class*="cookie" i], [class*="intro" i]')].filter((e) => {
    const r = visible(e); return r && getComputedStyle(e).position === 'fixed' && r.width * r.height > 0.3 * L * H;
  });
  return {
    barre_haute_px: Math.round(bas),
    texte_utile_car: texte,
    elements_contenu: contenu.length,
    medias_visibles: medias.length,
    boutons_action: boutons.length,
    boutons_noms: boutons.map(nom).filter(Boolean).slice(0, 6),
    liens_visibles: interactifs.filter((e) => e.matches('a[href]')).length,
    champs_saisie: champs.length,
    interactifs_visibles: interactifs.length,
    zones_vides_pct: Math.round((vides / total) * 100),
    modale_au_chargement: grands.length > 0,
    modale_exemple: grands[0] ? (grands[0].innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80) : null,
    page_defilable: document.documentElement.scrollHeight > H + 20,
    hauteur_page_px: document.documentElement.scrollHeight,
    titre: document.title, h1: (document.querySelector('h1')?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 120),
    meta_description: document.querySelector('meta[name=description]')?.content?.slice(0, 220) ?? '',
    stockage_au_depart: window.__jury_stockage0 ?? null,
  };
}

/** Suit les requêtes en cours (à brancher AVANT la navigation). */
function suivreReseau(page) {
  const etat = { enVol: 0, dernier: Date.now() };
  page.on('request', () => { etat.enVol++; etat.dernier = Date.now(); });
  const fin = () => { etat.enVol = Math.max(0, etat.enVol - 1); etat.dernier = Date.now(); };
  page.on('requestfinished', fin); page.on('requestfailed', fin);
  return etat;
}

/**
 * Attend un chargement RÉEL : réseau calme depuis 700 ms, plus d'indicateur de chargement visible, texte de la page stable.
 * Un indicateur qui reste affiché alors que rien ne bouge depuis 4 s est un constat (spinner_persistant), pas une attente sans fin.
 * Délai de sécurité : DELAI_CHARGEMENT_MS (20 s). Au-delà, `stable: false` : le Jury ne peut pas ouvrir de ticket sur cette capture.
 */
export async function attendreChargement(page, reseau, max = DELAI_CHARGEMENT_MS) {
  const debut = Date.now();
  const lire = () => page.evaluate(() => ({
    longueur: (document.body?.innerText || '').trim().length,
    indicateurs: [...document.querySelectorAll('[aria-busy="true"], [role="progressbar"], [class*="spinner" i], [class*="loader" i], [class*="loading" i], [class*="skeleton" i]')].filter((e) => {
      const st = getComputedStyle(e), r = e.getBoundingClientRect(); return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    }).length,
  })).catch(() => ({ longueur: 0, indicateurs: 0 }));
  await page.waitForLoadState('load', { timeout: max }).catch(() => {});
  let avant = await lire(), immobileDepuis = Date.now();
  while (Date.now() - debut < max) {
    await page.waitForTimeout(250);
    const cour = await lire();
    if (cour.longueur !== avant.longueur) immobileDepuis = Date.now();
    avant = cour;
    const calme = reseau.enVol === 0 && Date.now() - reseau.dernier >= 700;
    const immobile = Date.now() - immobileDepuis;
    if (calme && immobile >= 500 && cour.indicateurs === 0) return { stable: true, duree_ms: Date.now() - debut, indicateurs_restants: 0, spinner_persistant: false };
    if (calme && immobile >= 4000) return { stable: true, duree_ms: Date.now() - debut, indicateurs_restants: cour.indicateurs, spinner_persistant: cour.indicateurs > 0 };
  }
  return { stable: false, duree_ms: Date.now() - debut, indicateurs_restants: avant.indicateurs, spinner_persistant: false, requetes_en_vol: reseau.enVol };
}

/** Capture du premier écran avec le zoom « BIG » activé par le vrai bouton de la barre Alphabette (rien n'est forcé). */
async function capturerBig(page, dossier) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const bouton = page.locator('button[aria-label*="BIG" i], button:has-text("BIG"), [role=button]:has-text("BIG")').first();
  if (!(await bouton.count()) || !(await bouton.isVisible().catch(() => false))) return { supporte: false };
  await bouton.click({ timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(900);
  const etat = await page.evaluate(() => ({ densite: document.documentElement.getAttribute('data-ab-density'), zoom: getComputedStyle(document.documentElement).getPropertyValue('--ab-zoom').trim() || null, debordement_px: document.documentElement.scrollWidth - window.innerWidth }));
  const pressed = await bouton.getAttribute('aria-pressed').catch(() => null);
  await page.screenshot({ path: path.join(dossier, 'ecran-3-big.jpg'), type: 'jpeg', quality: 60 });
  const m = await page.evaluate(mesurerPage);
  return {
    supporte: true, active: pressed === 'true' || Boolean(etat.densite && etat.densite !== 'normal'), aria_pressed: pressed, densite: etat.densite, zoom: etat.zoom,
    debordement_px: Math.max(0, etat.debordement_px),
    mesures: { texte_utile_car: m.texte_utile_car, elements_contenu: m.elements_contenu, boutons_action: m.boutons_action, boutons_noms: m.boutons_noms, champs_saisie: m.champs_saisie, interactifs_visibles: m.interactifs_visibles, zones_vides_pct: m.zones_vides_pct, modale_au_chargement: m.modale_au_chargement },
  };
}

async function inspecter(navigateur, app, base, dossier) {
  const url = new URL(app.url, base).href;
  const hoteBase = new URL(base).host;
  const famille = /(^|\.)alphabette\.(eu|fr)$/i;
  let bloquees = 0;
  // Contexte neuf = ni cookie, ni localStorage, ni sessionStorage, ni cache, ni service worker, ni connexion.
  const contexte = await navigateur.newContext({ viewport: { width: ECRAN.largeur, height: ECRAN.hauteur }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'fr-FR', serviceWorkers: 'block' });
  await contexte.addInitScript(() => { try { window.__jury_stockage0 = { localStorage: localStorage.length, sessionStorage: sessionStorage.length, cookies: document.cookie ? document.cookie.split(';').length : 0 }; } catch { /* page sans stockage */ } });
  await contexte.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (!/^https?:$/.test(u.protocol) || u.host === hoteBase || famille.test(u.hostname)) return route.continue();
    bloquees++; return route.abort();
  });
  const page = await contexte.newPage();
  const reseau = suivreReseau(page);
  const res = { app_id: app.id, nom: app.name, url, ecran: `${ECRAN.largeur}x${ECRAN.hauteur}`, statut: 'ok', erreurs: [] };
  page.on('pageerror', (e) => res.erreurs.push(masquer(`${e.name}: ${e.message}`)));
  try {
    const r = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    res.chargement = await attendreChargement(page, reseau);
    res.http = r ? r.status() : null;
    if (!r || r.status() >= 400) res.statut = 'chargement_en_echec';
    else if (!res.chargement.stable) res.statut = 'chargement_incomplet';
    mkdirSync(dossier, { recursive: true });
    await page.screenshot({ path: path.join(dossier, 'ecran-1-chargement.jpg'), type: 'jpeg', quality: 60 });
    const premier = await page.evaluate(mesurerPage);
    const avant = await page.evaluate(() => window.scrollY);
    await page.evaluate(() => window.scrollBy(0, Math.round(window.innerHeight * 0.9)));
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(dossier, 'ecran-2-apres-scroll.jpg'), type: 'jpeg', quality: 60 });
    const second = await page.evaluate(mesurerPage);
    const apres = await page.evaluate(() => window.scrollY);
    res.big = await capturerBig(page, dossier);
    res.premier_ecran = premier;
    res.apres_scroll = { defilement_px: Math.round(apres - avant), texte_utile_car: second.texte_utile_car, elements_contenu: second.elements_contenu, boutons_action: second.boutons_action, zones_vides_pct: second.zones_vides_pct };
    res.fiche_page = { titre: premier.titre, h1: premier.h1, meta_description: premier.meta_description };
  } catch (e) {
    res.statut = 'audit_interrompu'; res.erreurs.push(masquer(e.message || e));
  }
  res.requetes_tierces_refusees = bloquees;
  await contexte.close();
  return res;
}

async function listerApps(base, avecFichier) {
  const brut = avecFichier ? lireJson(avecFichier, { apps: [] }) : await fetch(`${base}/api/apps.json?t=${Date.now()}`).then((r) => r.json());
  return (brut.apps ?? []).filter((a) => a.status === 'actif' && a.url && (!/^https?:/.test(a.url) || a.url.startsWith(base)));
}

const valeur = (nom) => { const i = ARGV.indexOf(nom); return i >= 0 ? ARGV[i + 1] : null; };
const baseDe = () => (ARGV.find((a) => /^https?:\/\//.test(a)) || 'https://alphabette.eu').replace(/\/$/, '');
const lancerNavigateur = () => createRequire(import.meta.url)('playwright').chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const capturesDe = (m) => ['ecran-1-chargement.jpg', 'ecran-2-apres-scroll.jpg', ...(m.big?.supporte ? ['ecran-3-big.jpg'] : [])];

/** Compte une nuit d'observation : seulement une vraie nuit sur alphabette.eu (ni essai, ni page locale), une fois par date. */
export function compterNuit(config, { base, essai, apps, date }) {
  const reel = !essai && /(^|\.)alphabette\.eu$/i.test(new URL(base).hostname) && apps.some((a) => a.statut === 'ok');
  if (!reel || config.mode !== 'observation' || config.derniere_nuit_observee === date) return false;
  config.nuits_observees += 1; config.derniere_nuit_observee = date;
  return true;
}

async function preparer() {
  const base = baseDe();
  const max = Number(valeur('--max')) || MAX_APPS;
  const date = aujourdhui();
  const registre = lireJson(path.join(RACINE, 'data/apps-registry.json'), { apps: [] });
  const rotation = lireJson(F_ROTATION, { passages: {} });
  const historique = lireHistorique();
  const config = lireConfig();
  const forces = (valeur('--apps') || '').split(',').filter(Boolean);
  const toutes = await listerApps(base, valeur('--apps-json'));
  const choisies = forces.length ? toutes.filter((a) => forces.includes(a.id)) : choisirApps(toutes, rotation, max);

  const navigateur = await lancerNavigateur();
  const lot = { genere_le: new Date().toISOString(), date, base, ecran: `${ECRAN.largeur}x${ECRAN.hauteur}`, essai: ESSAI, mode: config.mode, apps: [] };
  for (const app of choisies) {
    const dossier = path.join(SORTIE, date, app.id);
    const m = await inspecter(navigateur, app, base, dossier);
    const fiche = ficheContexte(app, registre, m.fiche_page);
    const calme = sujetsAuCalme(historique, app.id, date);
    ecrireJson(path.join(dossier, 'mesures.json'), { ...m, fiche });
    lot.apps.push({ app_id: app.id, nom: app.name, url: m.url, statut: m.statut, dossier, captures: capturesDe(m), big: m.big?.supporte ? { active: m.big.active, debordement_px: m.big.debordement_px } : { supporte: false }, fiche, sujets_au_calme: calme });
    rotation.passages[app.id] = date;
    console.error(`${m.statut === 'ok' ? '✔' : '✘'} ${app.name} : ${m.statut}${calme.length ? ` (au calme : ${calme.join(', ')})` : ''}`);
  }
  await navigateur.close();
  rotation.derniere_nuit = date;
  ecrireJson(F_ROTATION, rotation);
  // Compteur des nuits à blanc : seulement les vraies nuits sur alphabette.eu (ni essai, ni page locale), une par date.
  if (compterNuit(config, { base, essai: ESSAI, apps: lot.apps, date })) ecrireJson(F_CONFIG, config);
  lot.observation = { mode: config.mode, nuits_observees: config.nuits_observees, nuits_observation: config.nuits_observation, terminee: observationTerminee(config) };
  ecrireJson(path.join(SORTIE, 'lot.json'), lot);
  console.log(JSON.stringify({ lot: path.join(SORTIE, 'lot.json'), apps: lot.apps.map((a) => a.app_id), mode: config.mode, observation: lot.observation, essai: ESSAI }, null, 2));
}

/* ------------------------------------------------------------------ verdict (format strict + garde-fous) */

const CLES_VERDICT = ['app_id', 'verdict', 'critere', 'tours', 'preuve', 'motif', 'ticket'];
const CLES_TICKET = ['titre', 'detail', 'correction'];
const INTERDIT_DANS_CORRECTION = /(ajout\w*|affich\w*|cré\w*|mett\w*|insér\w*)[^.]{0,50}(modale|pop-?up|visite guidée|tutoriel guidé|publicité|bandeau pub)/i;

/** Renvoie la liste des erreurs de forme (vide = verdict valide). */
export function validerVerdict(v) {
  const e = [];
  if (!v || typeof v !== 'object' || Array.isArray(v)) return ['le verdict doit être un objet JSON'];
  for (const k of Object.keys(v)) if (!CLES_VERDICT.includes(k)) e.push(`clé inconnue : ${k}`);
  if (typeof v.app_id !== 'string' || !/^[\w.-]{1,60}$/.test(v.app_id)) e.push('app_id manquant ou invalide');
  if (!VERDICTS.includes(v.verdict)) e.push(`verdict doit être l'un de ${VERDICTS.join(' | ')}`);
  if (!CRITERES.includes(v.critere)) e.push(`critere doit être l'un de ${CRITERES.join(' | ')}`);
  if (![1, 2].includes(v.tours)) e.push('tours doit valoir 1 ou 2 (2 tours de débat au plus)');
  const court = (nom, max) => { if (typeof v[nom] !== 'string' || !v[nom].trim() || v[nom].length > max) e.push(`${nom} : texte de 1 à ${max} caractères`); };
  court('preuve', 240); court('motif', 240);
  if (typeof v.preuve === 'string' && v.verdict === 'TICKET' && !/\d|ecran-[123]|capture/i.test(v.preuve)) e.push('preuve : un fait chiffré ou visible (mesure, ecran-1 / ecran-2 / ecran-3) est obligatoire pour un TICKET');
  if (v.verdict === 'TICKET') {
    const t = v.ticket;
    if (!t || typeof t !== 'object') e.push('ticket obligatoire pour un TICKET');
    else {
      for (const k of Object.keys(t)) if (!CLES_TICKET.includes(k)) e.push(`ticket : clé inconnue ${k}`);
      for (const [k, max] of [['titre', 90], ['detail', 300], ['correction', 300]]) if (typeof t[k] !== 'string' || !t[k].trim() || t[k].length > max) e.push(`ticket.${k} : texte de 1 à ${max} caractères`);
      if (typeof t.correction === 'string' && INTERDIT_DANS_CORRECTION.test(t.correction)) e.push('ticket.correction : ni modale, ni pop-up, ni visite guidée, ni publicité ajoutée');
    }
  } else if (v.ticket !== undefined) e.push('ticket interdit hors verdict TICKET');
  return e;
}

/**
 * Applique les garde-fous et rend { enregistre, raison }. N'écrit que dans `historique` (en mémoire).
 * opts.observation : mode « 3 nuits à blanc » (verdicts consignés avec observation:true, ni calme ni ticket) ;
 * opts.bloques : { blocages } ; opts.mode : mode d'évolution de l'appli (intouchable = TICKET impossible) ; opts.chargementIncomplet : la page n'était pas stable pendant la capture.
 */
export function appliquerVerdict(v, historique, date = aujourdhui(), opts = {}) {
  const erreurs = validerVerdict(v);
  if (erreurs.length) return { enregistre: false, raison: 'format_invalide', erreurs };
  const observation = Boolean(opts.observation);
  const meme = (historique.entrees ?? []).filter((x) => x.app_id === v.app_id && !x.observation);
  if (v.verdict === 'TICKET' && opts.chargementIncomplet) return { enregistre: false, raison: 'chargement_incomplet', detail: `${v.app_id} : la page n'avait pas fini de charger pendant la capture, pas de ticket sur une capture douteuse` };
  if (v.verdict === 'TICKET' && opts.mode === 'intouchable') return { enregistre: false, raison: 'intouchable', detail: `${v.app_id} est en mode intouchable : aucun ticket, une Fiche Miroir est produite à la place` };
  if (v.verdict === 'TICKET' && estBloque(opts.bloques, v.app_id, v.critere)) return { enregistre: false, raison: 'bloque_regression', detail: `${v.app_id}/${v.critere} : une régression (PIRE_QU_AVANT) attend la décision de Valentin, aucune nouvelle modification automatique` };
  if (!observation) {
    const calme = meme.find((x) => x.critere === v.critere && ['TICKET', 'RIEN_A_FAIRE'].includes(x.verdict) && jours(x.date, date) < CALME_JOURS);
    if (calme) return { enregistre: false, raison: 'au_calme', detail: `${v.app_id}/${v.critere} déjà réglé le ${calme.date} (${calme.verdict}) : pas de réouverture avant ${CALME_JOURS} jours` };
    if (v.verdict === 'TICKET' && meme.some((x) => x.date === date && x.verdict === 'TICKET')) return { enregistre: false, raison: 'un_ticket_par_nuit', detail: `${v.app_id} a déjà un ticket cette nuit` };
    if (v.verdict === 'A_VOIR_VALENTIN' && meme.some((x) => x.critere === v.critere && x.verdict === 'A_VOIR_VALENTIN' && jours(x.date, date) < CALME_JOURS)) return { enregistre: false, raison: 'deja_signale', detail: `${v.app_id}/${v.critere} déjà signalé à Valentin il y a moins de ${CALME_JOURS} jours` };
  }
  historique.entrees = [...(historique.entrees ?? []), { date, app_id: v.app_id, critere: v.critere, sujet: v.ticket?.titre ?? v.motif.slice(0, 90), verdict: v.verdict, ...(observation ? { observation: true } : {}) }]
    .filter((x) => jours(x.date, date) <= CONSERVER_JOURS);
  return { enregistre: true, raison: observation ? 'observation' : 'ok' };
}

/** Garde les captures « Avant » d'un ticket (copiées dans data/labo/jury-captures/, petites, jamais retouchées). */
function ranger(src, dest) { if (existsSync(src)) { mkdirSync(path.dirname(dest), { recursive: true }); writeFileSync(dest, readFileSync(src)); return true; } return false; }

function verdict() {
  const fichiers = ARGV.filter((a) => !a.startsWith('--') && a !== 'verdict');
  if (!fichiers.length) { console.error('Usage : verdict <verdict.json…> [--essai]'); process.exit(2); }
  const date = aujourdhui();
  const config = lireConfig();
  const observation = config.mode !== 'actif';
  const historique = lireHistorique();
  const blocages = lireJson(F_BLOCAGES, { blocages: [] });
  const suivi = lireJson(F_SUIVI, { entrees: [] });
  const lot = lireJson(path.join(SORTIE, 'lot.json'), { apps: [] });
  const tickets = lireJson(path.join(SORTIE, 'tickets.json'), { genere_le: null, agent: 'Jury Premier Visiteur', apps: [] });
  const aVoir = lireJson(path.join(SORTIE, 'a-voir-valentin.json'), { apps: [] });
  const observations = lireJson(path.join(SORTIE, 'observations.json'), { mode: 'observation', verdicts: [] });
  const miroirs = lireJson(path.join(SORTIE, 'miroirs-a-faire.json'), { apps: [] });
  const brouillons = lireJson(path.join(DONNEES, 'brouillons.json'), { apps: {}, refus: [] });
  let brouillonsModifies = false;
  const bilan = [];
  let refus = 0;
  for (const f of fichiers) {
    const v = lireJson(f, null);
    const dans = lot.apps.find((a) => a.app_id === v?.app_id);
    if (v && lot.apps.length && !dans) { bilan.push({ fichier: f, enregistre: false, raison: 'appli_hors_lot' }); refus++; continue; }
    const modeApp = v?.app_id ? modeDe(v.app_id).mode : 'communautaire';
    const r = appliquerVerdict(v, historique, date, { observation, bloques: blocages, chargementIncomplet: dans?.statut === 'chargement_incomplet', mode: modeApp });
    if (!r.enregistre && r.raison === 'intouchable') miroirs.apps.push({ app_id: v.app_id, nom: dans?.nom ?? v.app_id, critere: v.critere, motif: v.motif, preuve: v.preuve, dossier_jury: dans?.dossier ?? null });
    bilan.push({ fichier: f, app_id: v?.app_id, verdict: v?.verdict, ...r });
    if (!r.enregistre) { if (r.raison === 'format_invalide') refus++; continue; }
    const nom = dans?.nom ?? v.app_id;
    if (observation) {
      // Mode observation : tout est consigné pour le rapport du matin, rien ne part vers l'Agent Correcteur.
      observations.verdicts.push({ app_id: v.app_id, nom, verdict: v.verdict, critere: v.critere, preuve: v.preuve, motif: v.motif, ...(v.ticket ? { ticket_qui_aurait_ete_ouvert: v.ticket.titre, correction_proposee: v.ticket.correction } : {}) });
      if (v.verdict === 'A_VOIR_VALENTIN') aVoir.apps.push({ app_id: v.app_id, nom, critere: v.critere, motif: v.motif, preuve: v.preuve });
      continue;
    }
    if (v.verdict === 'TICKET' && modeApp === 'avec_accord') {
      // Mode « avec accord » : jamais de ticket de code ; l'amélioration devient LE brouillon unique de l'appli.
      const b = brouillonDepuisJury(v.app_id, v, brouillons, date);
      bilan[bilan.length - 1] = { ...bilan[bilan.length - 1], mode: modeApp, action: b.action, raison: b.raison };
      if (b.brouillon) { brouillons.apps[v.app_id] = b.brouillon; brouillonsModifies = true; mkdirSync(path.join(DONNEES, 'brouillons'), { recursive: true }); writeFileSync(path.join(DONNEES, 'brouillons', `${v.app_id}.md`), ficheBrouillon(v.app_id, nom, b.brouillon) + '\n'); }
      continue;
    }
    if (v.verdict === 'TICKET') {
      // Même forme que le rapport de l'Agent Chaos : `correcteur.mjs candidats` le lit sans rien changer d'autre.
      let app = tickets.apps.find((a) => a.app_id === v.app_id);
      if (!app) tickets.apps.push(app = { app_id: v.app_id, nom, url: dans?.url ?? null, anomalies: [] });
      const suiviId = `pv_${v.app_id}_${v.critere}_${date}`;
      app.anomalies.push({
        type: 'premier_visiteur', etape: `premier-ecran:${v.critere}`, ecran: `${ECRAN.largeur}x${ECRAN.hauteur}`, detail: v.ticket.titre,
        constat: v.ticket.detail, preuve: v.preuve, correction: v.ticket.correction, suivi_id: suiviId,
        ticket: `[Jury Premier Visiteur] ${nom} — ${v.critere.replace(/_/g, ' ')} (premier écran, ${ECRAN.largeur}x${ECRAN.hauteur}) : ${v.ticket.titre} — Preuve : ${v.preuve} — Correction honnête : ${v.ticket.correction}`.slice(0, 1000),
      });
      // Captures « Avant » conservées pour le contrôle « Avant / Après ».
      const avant = {};
      for (const [cle, fichier] of [['ecran_1', 'ecran-1-chargement.jpg'], ['big', 'ecran-3-big.jpg']]) {
        const dest = path.join(DIR_CAPTURES, suiviId, `avant-${fichier}`);
        if (dans && ranger(path.join(dans.dossier, fichier), dest)) avant[cle] = path.relative(DONNEES, dest).split(path.sep).join('/');
      }
      suivi.entrees = [...suivi.entrees.filter((x) => x.id !== suiviId), { id: suiviId, app_id: v.app_id, nom, critere: v.critere, date, titre: v.ticket.titre, statut: 'ouvert', avant }];
    } else if (v.verdict === 'A_VOIR_VALENTIN') {
      aVoir.apps.push({ app_id: v.app_id, nom, critere: v.critere, motif: v.motif, preuve: v.preuve });
    }
  }
  tickets.genere_le = new Date().toISOString();
  ecrireJson(F_HISTORIQUE, historique);
  ecrireJson(F_SUIVI, suivi);
  ecrireJson(path.join(SORTIE, 'tickets.json'), observation ? { genere_le: tickets.genere_le, agent: 'Jury Premier Visiteur', apps: [] } : tickets);
  ecrireJson(path.join(SORTIE, 'a-voir-valentin.json'), aVoir);
  if (observation) ecrireJson(path.join(SORTIE, 'observations.json'), observations);
  ecrireJson(path.join(SORTIE, 'miroirs-a-faire.json'), miroirs);
  if (brouillonsModifies) ecrireJson(path.join(DONNEES, 'brouillons.json'), brouillons);
  console.log(JSON.stringify({ essai: ESSAI, mode: config.mode, bilan }, null, 2));
  if (refus) process.exit(1);
}

/* ------------------------------------------------------------------ contrôle « Avant / Après » */

/** Tickets ouverts dont l'appli a vraiment changé en ligne depuis (data/labo/changelog-labo.json, écrit par maturity-curator). */
export function apresATraiter(suivi, changelog, date = aujourdhui(), tout = false) {
  return (suivi.entrees ?? []).filter((e) => e.statut === 'ouvert' && e.date < date && (tout || String(changelog?.apps?.[e.app_id]?.passage ?? '').slice(0, 10) > e.date));
}

async function apresPreparer() {
  const ids = ARGV.filter((a) => a.startsWith('pv_'));
  const suivi = lireJson(F_SUIVI, { entrees: [] });
  const base = baseDe();
  const toutes = await listerApps(base, valeur('--apps-json'));
  const navigateur = await lancerNavigateur();
  const sortie = [];
  for (const id of ids) {
    const e = suivi.entrees.find((x) => x.id === id && x.statut === 'ouvert');
    const app = toutes.find((a) => a.id === e?.app_id);
    if (!e || !app) { console.error(`${id} : introuvable ou déjà clos`); continue; }
    const dossier = path.join(SORTIE, 'apres', id);
    const m = await inspecter(navigateur, app, base, dossier); // mêmes conditions : contexte vierge, 320×568
    ecrireJson(path.join(dossier, 'mesures.json'), m);
    const dossierJson = { suivi_id: id, app_id: e.app_id, critere: e.critere, ticket: e.titre, statut_apres: m.statut,
      avant: Object.fromEntries(Object.entries(e.avant).map(([k, v]) => [k, path.join(DONNEES, v)])),
      apres: { dossier, captures: capturesDe(m) } };
    ecrireJson(path.join(dossier, 'dossier.json'), dossierJson);
    sortie.push(dossierJson);
  }
  await navigateur.close();
  console.log(JSON.stringify({ dossiers: sortie }, null, 2));
}

/** Verdict de l'Arbitre seul : { suivi_id, resultat, motif, preuve }. PIRE_QU_AVANT pose un blocage et une alerte. */
export function validerApres(v) {
  const e = [];
  if (!v || typeof v !== 'object') return ['objet JSON attendu'];
  for (const k of Object.keys(v)) if (!['suivi_id', 'resultat', 'motif', 'preuve'].includes(k)) e.push(`clé inconnue : ${k}`);
  if (typeof v.suivi_id !== 'string' || !/^pv_[\w.-]+$/.test(v.suivi_id)) e.push('suivi_id invalide');
  if (!RESULTATS_APRES.includes(v.resultat)) e.push(`resultat doit être l'un de ${RESULTATS_APRES.join(' | ')}`);
  for (const k of ['motif', 'preuve']) if (typeof v[k] !== 'string' || !v[k].trim() || v[k].length > 240) e.push(`${k} : texte de 1 à 240 caractères`);
  return e;
}

function apresVerdict() {
  const fichiers = ARGV.filter((a) => !a.startsWith('--') && a !== 'apres-verdict');
  const date = aujourdhui();
  const suivi = lireJson(F_SUIVI, { entrees: [] });
  const blocages = lireJson(F_BLOCAGES, { blocages: [] });
  const alertes = lireJson(path.join(SORTIE, 'alertes.json'), { alertes: [] });
  const bilan = [];
  for (const f of fichiers) {
    const v = lireJson(f, null);
    const erreurs = validerApres(v);
    const e = suivi.entrees.find((x) => x.id === v?.suivi_id);
    if (erreurs.length || !e || e.statut !== 'ouvert') { bilan.push({ fichier: f, enregistre: false, raison: erreurs.length ? 'format_invalide' : 'suivi_inconnu_ou_clos', erreurs }); continue; }
    Object.assign(e, { statut: 'clos', resultat: v.resultat, clos_le: date, motif_apres: v.motif });
    if (v.resultat === 'PIRE_QU_AVANT') {
      if (!estBloque(blocages, e.app_id, e.critere)) blocages.blocages.push({ app_id: e.app_id, critere: e.critere, depuis: date, suivi_id: e.id });
      alertes.alertes.push({ niveau: 'immediate', app_id: e.app_id, nom: e.nom, critere: e.critere, texte: `Régression après correction de « ${e.titre} » : ${v.motif}`, preuve: v.preuve });
    }
    bilan.push({ fichier: f, suivi_id: e.id, resultat: v.resultat, enregistre: true });
  }
  ecrireJson(F_SUIVI, suivi); ecrireJson(F_BLOCAGES, blocages); ecrireJson(path.join(SORTIE, 'alertes.json'), alertes);
  console.log(JSON.stringify({ essai: ESSAI, bilan }, null, 2));
  if (bilan.some((b) => !b.enregistre)) process.exit(1);
}

/* ------------------------------------------------------------------ bilan mensuel */

/** 5 à 8 lignes : de quoi voir en un coup d'œil si l'Avocat est trop mou ou trop dur (indicatif, jamais une note inventée). */
export function bilanMensuel(historique, suivi, mois) {
  const du = (d) => String(d).slice(0, 7) === mois;
  const reelles = (historique.entrees ?? []).filter((e) => du(e.date) && !e.observation);
  const observees = (historique.entrees ?? []).filter((e) => du(e.date) && e.observation);
  const inspections = new Set([...reelles, ...observees].map((e) => `${e.date}|${e.app_id}`)).size;
  const n = (v) => reelles.filter((e) => e.verdict === v).length;
  const clos = (suivi.entrees ?? []).filter((e) => e.statut === 'clos' && du(e.clos_le));
  const k = (r) => clos.filter((e) => e.resultat === r).length;
  const pct = (a) => (clos.length ? `${Math.round((a / clos.length) * 100)} %` : 'n/a');
  const debattus = n('TICKET') + n('RIEN_A_FAIRE');
  let avis = "Pas assez de verdicts pour juger l'Avocat (au moins 8 attendus).";
  if (debattus >= 8) {
    const taux = n('RIEN_A_FAIRE') / debattus, rate = clos.length >= 3 ? (k('TOUJOURS_LA') + k('PIRE_QU_AVANT')) / clos.length : null;
    avis = rate !== null && rate > 0.4 ? "Indice : l'Avocat laisse passer trop de tickets inutiles (trop mou)."
      : taux > 0.9 ? "Indice : l'Avocat classe presque tout sans suite (peut-être trop dur)."
      : "Indice : l'équilibre de l'Avocat paraît correct.";
  }
  return [
    `Bilan du Jury Premier Visiteur — ${mois}`,
    `Applis inspectées : ${inspections} passage(s) (dont ${observees.length ? new Set(observees.map((e) => `${e.date}|${e.app_id}`)).size : 0} en observation).`,
    `Tickets ouverts : ${n('TICKET')} · Classés sans suite : ${n('RIEN_A_FAIRE')} · À voir par Valentin : ${n('A_VOIR_VALENTIN')}.`,
    `Après correction (${clos.length} contrôlé(s)) : REGLE ${pct(k('REGLE'))} · TOUJOURS_LA ${pct(k('TOUJOURS_LA'))} · PIRE_QU_AVANT ${pct(k('PIRE_QU_AVANT'))}.`,
    `Tickets encore en attente d'un contrôle : ${(suivi.entrees ?? []).filter((e) => e.statut === 'ouvert').length}.`,
    avis,
  ];
}

/* ------------------------------------------------------------------ autres commandes */

function etat() {
  const rotation = lireJson(F_ROTATION, { passages: {} });
  const config = lireConfig();
  const h = lireHistorique().entrees ?? [];
  console.log(`Mode : ${config.mode} (nuits d'observation : ${config.nuits_observees}/${config.nuits_observation})`);
  console.log(`Rotation : ${Object.keys(rotation.passages).length} appli(s) déjà vue(s), dernière nuit : ${rotation.derniere_nuit ?? 'jamais'}`);
  for (const e of h.slice(-10)) console.log(`${e.date}  ${e.app_id}  ${e.critere}  ${e.verdict}${e.observation ? ' (observation)' : ''}  ${e.sujet}`);
}

function mode() {
  const c = lireJson(F_CONFIG, lireConfig());
  const voulu = ARGV[1];
  if (voulu) {
    if (!['observation', 'actif'].includes(voulu)) { console.error('Mode : observation | actif'); process.exit(2); }
    if (voulu === 'actif' && !observationTerminee(lireConfig()) && !ARGV.includes('--forcer')) { console.error(`Observation incomplète (${c.nuits_observees}/${c.nuits_observation} nuits). Ajoute --forcer pour passer en actif quand même.`); process.exit(1); }
    ecrireJson(F_CONFIG, { ...lireConfig(), mode: voulu });
  }
  const f = lireConfig();
  console.log(`mode: ${f.mode} — nuits d'observation ${f.nuits_observees}/${f.nuits_observation}${observationTerminee(f) && f.mode === 'observation' ? ' — terminée : tu peux passer en actif' : ''}`);
}

function debloquer() {
  const [, app, critere] = ARGV;
  const b = lireJson(F_BLOCAGES, { blocages: [] });
  const avant = b.blocages.length;
  b.blocages = b.blocages.filter((x) => !(x.app_id === app && x.critere === critere));
  ecrireJson(F_BLOCAGES, b);
  console.log(`${avant - b.blocages.length} blocage(s) levé(s) pour ${app}/${critere}`);
}

function bilan() {
  const mois = ARGV.find((a) => /^\d{4}-\d{2}$/.test(a)) || aujourdhui().slice(0, 7);
  const lignes = bilanMensuel(lireHistorique(), lireJson(F_SUIVI, { entrees: [] }), mois);
  console.log(lignes.join('\n'));
  if (ARGV.includes('--ecrire')) { const f = path.join(DONNEES, 'premier-visiteur-bilans', `${mois}.md`); mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, lignes.join('\n') + '\n'); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const commande = ARGV[0];
  if (commande === 'preparer') await preparer();
  else if (commande === 'verdict') verdict();
  else if (commande === 'etat') etat();
  else if (commande === 'mode') mode();
  else if (commande === 'apres-liste') console.log(JSON.stringify(apresATraiter(lireJson(F_SUIVI, { entrees: [] }), lireJson(path.join(RACINE, 'data/labo/changelog-labo.json'), {}), aujourdhui(), ARGV.includes('--tout')).map((e) => ({ id: e.id, app_id: e.app_id, critere: e.critere, date: e.date })), null, 2));
  else if (commande === 'apres-preparer') await apresPreparer();
  else if (commande === 'apres-verdict') apresVerdict();
  else if (commande === 'debloquer') debloquer();
  else if (commande === 'bilan') bilan();
  else { console.error('Usage : preparer [base] [--max N] [--apps a,b] [--essai] | verdict <fichier…> | mode [observation|actif] | apres-liste | apres-preparer <id…> | apres-verdict <fichier…> | debloquer <app> <critere> | bilan [AAAA-MM] | etat'); process.exit(2); }
}
