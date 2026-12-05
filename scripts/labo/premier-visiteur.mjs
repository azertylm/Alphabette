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

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ARGV = process.argv.slice(2);
const ESSAI = ARGV.includes('--essai');
export const SORTIE = process.env.JURY_SORTIE || '/tmp/premier-visiteur';
export const DONNEES = process.env.JURY_DONNEES || (ESSAI ? path.join(SORTIE, 'essai-donnees') : path.join(RACINE, 'data/labo'));
export const F_ROTATION = path.join(DONNEES, 'premier-visiteur-rotation.json');
export const F_HISTORIQUE = path.join(DONNEES, 'premier-visiteur-historique.json');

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

/** Critères déjà réglés (TICKET ou RIEN_A_FAIRE) pour cette appli dans les 7 derniers jours. */
export function sujetsAuCalme(historique, appId, date = aujourdhui()) {
  return [...new Set((historique.entrees ?? [])
    .filter((e) => e.app_id === appId && ['TICKET', 'RIEN_A_FAIRE'].includes(e.verdict) && jours(e.date, date) < CALME_JOURS)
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
  const res = { app_id: app.id, nom: app.name, url, ecran: `${ECRAN.largeur}x${ECRAN.hauteur}`, statut: 'ok', erreurs: [] };
  page.on('pageerror', (e) => res.erreurs.push(masquer(`${e.name}: ${e.message}`)));
  try {
    const r = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    await page.waitForTimeout(2500);
    res.http = r ? r.status() : null;
    if (!r || r.status() >= 400) res.statut = 'chargement_en_echec';
    mkdirSync(dossier, { recursive: true });
    await page.screenshot({ path: path.join(dossier, 'ecran-1-chargement.jpg'), type: 'jpeg', quality: 60 });
    const premier = await page.evaluate(mesurerPage);
    const avant = await page.evaluate(() => window.scrollY);
    await page.evaluate(() => window.scrollBy(0, Math.round(window.innerHeight * 0.9)));
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(dossier, 'ecran-2-apres-scroll.jpg'), type: 'jpeg', quality: 60 });
    const second = await page.evaluate(mesurerPage);
    const apres = await page.evaluate(() => window.scrollY);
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

async function preparer() {
  const val = (nom) => { const i = ARGV.indexOf(nom); return i >= 0 ? ARGV[i + 1] : null; };
  const base = (ARGV.find((a) => /^https?:\/\//.test(a)) || 'https://alphabette.eu').replace(/\/$/, '');
  const max = Number(val('--max')) || MAX_APPS;
  const date = aujourdhui();
  const registre = lireJson(path.join(RACINE, 'data/apps-registry.json'), { apps: [] });
  const rotation = lireJson(F_ROTATION, { passages: {} });
  const historique = lireHistorique();
  const forces = (val('--apps') || '').split(',').filter(Boolean);
  const toutes = await listerApps(base, val('--apps-json'));
  const choisies = forces.length ? toutes.filter((a) => forces.includes(a.id)) : choisirApps(toutes, rotation, max);

  const { chromium } = createRequire(import.meta.url)('playwright');
  const navigateur = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const lot = { genere_le: new Date().toISOString(), date, base, ecran: `${ECRAN.largeur}x${ECRAN.hauteur}`, essai: ESSAI, apps: [] };
  for (const app of choisies) {
    const dossier = path.join(SORTIE, date, app.id);
    const m = await inspecter(navigateur, app, base, dossier);
    const fiche = ficheContexte(app, registre, m.fiche_page);
    const calme = sujetsAuCalme(historique, app.id, date);
    ecrireJson(path.join(dossier, 'mesures.json'), { ...m, fiche });
    lot.apps.push({ app_id: app.id, nom: app.name, url: m.url, statut: m.statut, dossier, captures: ['ecran-1-chargement.jpg', 'ecran-2-apres-scroll.jpg'], fiche, sujets_au_calme: calme });
    rotation.passages[app.id] = date;
    console.error(`${m.statut === 'ok' ? '✔' : '✘'} ${app.name} : ${m.statut}${calme.length ? ` (au calme : ${calme.join(', ')})` : ''}`);
  }
  await navigateur.close();
  rotation.derniere_nuit = date;
  ecrireJson(F_ROTATION, rotation);
  ecrireJson(path.join(SORTIE, 'lot.json'), lot);
  console.log(JSON.stringify({ lot: path.join(SORTIE, 'lot.json'), apps: lot.apps.map((a) => a.app_id), essai: ESSAI }, null, 2));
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
  if (typeof v.preuve === 'string' && v.verdict === 'TICKET' && !/\d|ecran-[12]|capture/i.test(v.preuve)) e.push('preuve : un fait chiffré ou visible (mesure, ecran-1 / ecran-2) est obligatoire pour un TICKET');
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

/** Applique les garde-fous et rend { enregistre, raison }. N'écrit rien si le verdict est refusé. */
export function appliquerVerdict(v, historique, date = aujourdhui()) {
  const erreurs = validerVerdict(v);
  if (erreurs.length) return { enregistre: false, raison: 'format_invalide', erreurs };
  const meme = (historique.entrees ?? []).filter((x) => x.app_id === v.app_id);
  if (['TICKET', 'RIEN_A_FAIRE'].includes(v.verdict) || v.verdict === 'A_VOIR_VALENTIN') {
    const calme = meme.find((x) => x.critere === v.critere && ['TICKET', 'RIEN_A_FAIRE'].includes(x.verdict) && jours(x.date, date) < CALME_JOURS);
    if (calme) return { enregistre: false, raison: 'au_calme', detail: `${v.app_id}/${v.critere} déjà réglé le ${calme.date} (${calme.verdict}) : pas de réouverture avant ${CALME_JOURS} jours` };
  }
  if (v.verdict === 'TICKET' && meme.some((x) => x.date === date && x.verdict === 'TICKET')) return { enregistre: false, raison: 'un_ticket_par_nuit', detail: `${v.app_id} a déjà un ticket cette nuit` };
  if (v.verdict === 'A_VOIR_VALENTIN' && meme.some((x) => x.critere === v.critere && x.verdict === 'A_VOIR_VALENTIN' && jours(x.date, date) < CALME_JOURS)) return { enregistre: false, raison: 'deja_signale', detail: `${v.app_id}/${v.critere} déjà signalé à Valentin il y a moins de ${CALME_JOURS} jours` };
  historique.entrees = [...(historique.entrees ?? []), { date, app_id: v.app_id, critere: v.critere, sujet: v.ticket?.titre ?? v.motif.slice(0, 90), verdict: v.verdict }]
    .filter((x) => jours(x.date, date) <= CONSERVER_JOURS);
  return { enregistre: true, raison: 'ok' };
}

function verdict() {
  const fichiers = ARGV.filter((a) => !a.startsWith('--') && a !== 'verdict');
  if (!fichiers.length) { console.error('Usage : verdict <verdict.json…> [--essai]'); process.exit(2); }
  const date = aujourdhui();
  const historique = lireHistorique();
  const lot = lireJson(path.join(SORTIE, 'lot.json'), { apps: [] });
  const tickets = lireJson(path.join(SORTIE, 'tickets.json'), { genere_le: null, agent: 'Jury Premier Visiteur', apps: [] });
  const aVoir = lireJson(path.join(SORTIE, 'a-voir-valentin.json'), { apps: [] });
  const bilan = [];
  let refus = 0;
  for (const f of fichiers) {
    const v = lireJson(f, null);
    if (v && lot.apps.length && !lot.apps.some((a) => a.app_id === v.app_id)) { bilan.push({ fichier: f, enregistre: false, raison: 'appli_hors_lot' }); refus++; continue; }
    const r = appliquerVerdict(v, historique, date);
    bilan.push({ fichier: f, app_id: v?.app_id, verdict: v?.verdict, ...r });
    if (!r.enregistre) { if (r.raison === 'format_invalide') refus++; continue; }
    const nom = lot.apps.find((a) => a.app_id === v.app_id)?.nom ?? v.app_id;
    if (v.verdict === 'TICKET') {
      // Même forme que le rapport de l'Agent Chaos : `correcteur.mjs candidats` le lit sans rien changer d'autre.
      let app = tickets.apps.find((a) => a.app_id === v.app_id);
      if (!app) tickets.apps.push(app = { app_id: v.app_id, nom, url: lot.apps.find((a) => a.app_id === v.app_id)?.url ?? null, anomalies: [] });
      app.anomalies.push({
        type: 'premier_visiteur', etape: `premier-ecran:${v.critere}`, ecran: `${ECRAN.largeur}x${ECRAN.hauteur}`, detail: v.ticket.titre,
        constat: v.ticket.detail, preuve: v.preuve, correction: v.ticket.correction,
        ticket: `[Jury Premier Visiteur] ${nom} — ${v.critere.replace(/_/g, ' ')} (premier écran, ${ECRAN.largeur}x${ECRAN.hauteur}) : ${v.ticket.titre} — Preuve : ${v.preuve} — Correction honnête : ${v.ticket.correction}`.slice(0, 1000),
      });
    } else if (v.verdict === 'A_VOIR_VALENTIN') {
      aVoir.apps.push({ app_id: v.app_id, nom, critere: v.critere, motif: v.motif, preuve: v.preuve });
    }
  }
  tickets.genere_le = new Date().toISOString();
  ecrireJson(F_HISTORIQUE, historique);
  ecrireJson(path.join(SORTIE, 'tickets.json'), tickets);
  ecrireJson(path.join(SORTIE, 'a-voir-valentin.json'), aVoir);
  console.log(JSON.stringify({ essai: ESSAI, bilan }, null, 2));
  if (refus) process.exit(1);
}

function etat() {
  const rotation = lireJson(F_ROTATION, { passages: {} });
  const h = lireHistorique().entrees ?? [];
  console.log(`Rotation : ${Object.keys(rotation.passages).length} appli(s) déjà vue(s), dernière nuit : ${rotation.derniere_nuit ?? 'jamais'}`);
  for (const e of h.slice(-10)) console.log(`${e.date}  ${e.app_id}  ${e.critere}  ${e.verdict}  ${e.sujet}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const commande = ARGV[0];
  if (commande === 'preparer') await preparer();
  else if (commande === 'verdict') verdict();
  else if (commande === 'etat') etat();
  else { console.error('Usage : preparer [base] [--max N] [--apps a,b] [--essai] | verdict <fichier…> [--essai] | etat'); process.exit(2); }
}
