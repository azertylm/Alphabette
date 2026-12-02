#!/usr/bin/env node
/**
 * scripts/labo/gouvernance.mjs — gouvernance alphabette.eu (l'Atelier) / alphabette.fr (la Vitrine).
 *
 * Source unique des règles : data/labo/gouvernance.json. Ce module calcule, pour chaque application du Laboratoire :
 *   · son STATUT : incubation → test communautaire → validée (promotion si les critères sont remplis, retour d'un cran sinon) ;
 *   · ses 3 CRITÈRES, chiffrés et lisibles : stabilité, accessibilité WCAG AAA, retours positifs de la communauté ;
 *   · sa DESTINATION : « fr_possible » dès qu'elle est validée, qu'elle soit du propriétaire ou d'un créateur indépendant.
 *
 *   node scripts/labo/gouvernance.mjs statuts [--feedbacks f] [--atelier dossier] [--chaos f] [--signalements f] [--sortie f]
 *       → écrit data/labo/statuts.json (publié sur alphabette.eu/api/labo/statuts.json : critères visibles sur chaque carte).
 *   node scripts/labo/gouvernance.mjs verifier-transfert <ref_de_base>
 *       → VERROU : échoue (code 1) si une PR fait entrer sur .fr une NOUVELLE appli qui n'est pas « validée ».
 *   node scripts/labo/gouvernance.mjs expliquer <app_id>
 *
 * Règle : toute application VALIDÉE peut être transférée sur alphabette.fr, que son auteur soit le propriétaire ou un créateur indépendant.
 * L'auteur d'une application de tiers est toujours nommé, avec le badge « Application de créateur », sur .eu comme sur .fr.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const lireJson = (p, d) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return d; } };
const ecrireJson = (p, d) => writeFileSync(p, JSON.stringify(d, null, 2) + '\n');
export const CHEMIN_CONFIG = 'data/labo/gouvernance.json';
export const chargerConfig = (chemin = CHEMIN_CONFIG) => lireJson(chemin, null);

const OUVERTS = ['pending', 'approved_auto', 'needs_human_review'];
const CHAOS_CRITIQUE = ['exception', 'promesse_rejetee', 'ecran_blanc', 'pwa_hors_ligne'];
const arrondi = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

/* ───────────────────────────── propriétaire ou tiers ───────────────────────────── */

/**
 * Une application est « du propriétaire » si elle vient du registre du hub (id sans préfixe « c- ») ou si son auteur
 * porte un alias du propriétaire. Une appli du collectif (id « c-… ») sans auteur connu est considérée comme de tiers.
 */
export function estProprietaire(app, config) {
  const alias = (config.proprietaire.alias ?? []).map((a) => a.toLowerCase());
  const auteur = String(app.createur ?? app.auteur ?? '').trim().toLowerCase();
  if (auteur) return alias.includes(auteur);
  return !String(app.id ?? '').startsWith('c-') && !app.communaute;
}

/* ───────────────────────────── les 3 critères ───────────────────────────── */

const statutAvis = (a, decisions) => decisions[a.id]?.status ?? a.status ?? 'pending';
const critique = (a) => a.category === 'Bug' && a.classement !== 'incident_api_tiers'
  && ((a.telemetry?.console_errors?.length ?? 0) > 0 || a.upvotes > 5 || a.source === 'agent_chaos');

/** Stabilité : pas de bug critique ouvert ni récent, pas d'erreur JavaScript, assez de contrôles quotidiens réussis. */
export function critereStabilite(appId, ctx, cfg) {
  const c = cfg.criteres.stabilite;
  const il = Date.now() - c.jours_sans_bug_critique * 86400e3;
  const avis = ctx.feedbacks.filter((a) => a.app_id === appId);
  const ouverts = avis.filter((a) => critique(a) && OUVERTS.includes(statutAvis(a, ctx.decisions)));
  const recents = avis.filter((a) => critique(a) && statutAvis(a, ctx.decisions) !== 'rejected' && Date.parse(a.timestamp) > il);
  const chaos = (ctx.chaos.apps ?? []).find((x) => x.app_id === appId)?.anomalies?.filter((a) => CHAOS_CRITIQUE.includes(a.type)) ?? [];
  const jury = ctx.jury?.[appId];
  const erreursJs = ctx.rapports?.[appId]?.erreurs_js ?? null; // null = pas de rapport : jamais « 0 » inventé
  const manque = [];
  if (ouverts.length) manque.push(`${ouverts.length} bug${ouverts.length > 1 ? 's' : ''} critique${ouverts.length > 1 ? 's' : ''} encore ouvert${ouverts.length > 1 ? 's' : ''}`);
  if (recents.length) manque.push(`un bug critique signalé depuis moins de ${c.jours_sans_bug_critique} jours`);
  if (chaos.length) manque.push('une anomalie critique relevée cette nuit par l\'Agent Chaos');
  if (erreursJs !== null && erreursJs > c.erreurs_js_max) manque.push(`${erreursJs} erreur${erreursJs > 1 ? 's' : ''} JavaScript`);
  if (!jury) manque.push('pas encore de contrôle de l\'Atelier qualité');
  else if ((jury.aptes_7j ?? 0) < c.controles_aptes_min) manque.push(`${jury.aptes_7j ?? 0}/${c.controles_aptes_min} contrôles quotidiens réussis cette semaine`);
  return { ok: manque.length === 0, mesure: jury ? { controles_aptes_7j: jury.aptes_7j ?? 0, bugs_ouverts: ouverts.length } : null, seuil: { jours: c.jours_sans_bug_critique, controles: c.controles_aptes_min }, manque };
}

/** Accessibilité WCAG AAA : mesures de l'Opticien (contraste 7:1, noms, étiquettes, focus visible). Jamais « ok » sans mesure. */
export function critereAccessibilite(rapport, cfg) {
  const c = cfg.criteres.accessibilite;
  const m = rapport?.mesures;
  if (!m || m.contraste_aaa_pct == null) return { ok: false, mesure: null, seuil: { contraste_aaa_pct: c.contraste_aaa_pct_min }, manque: ['pas encore de mesure d\'accessibilité AAA par l\'Atelier qualité'] };
  const a = m.accessibilite ?? {};
  const manque = [];
  if (m.contraste_aaa_pct < c.contraste_aaa_pct_min) manque.push(`contraste AAA sur ${m.contraste_aaa_pct} % des textes (objectif ${c.contraste_aaa_pct_min} %)`);
  if ((a.sans_alt ?? 0) > c.sans_alt_max) manque.push(`${a.sans_alt} image${a.sans_alt > 1 ? 's' : ''} sans description`);
  if ((a.sans_etiquette ?? 0) > c.sans_etiquette_max) manque.push(`${a.sans_etiquette} champ${a.sans_etiquette > 1 ? 's' : ''} sans étiquette`);
  if ((a.sans_nom ?? 0) > c.sans_nom_max) manque.push(`${a.sans_nom} bouton${a.sans_nom > 1 ? 's' : ''} ou lien${a.sans_nom > 1 ? 's' : ''} sans nom`);
  if (a.focus_visible != null && a.focus_visible < c.focus_visible_min) manque.push('le contour de focus au clavier n\'est pas toujours visible');
  return { ok: manque.length === 0, mesure: { contraste_aaa_pct: m.contraste_aaa_pct, ...a }, seuil: { contraste_aaa_pct: c.contraste_aaa_pct_min }, manque };
}

/** Communauté : avis vérifiés (humains, ni rejetés ni robots) ; positif = note ≥ 4. Un signalement de sécurité en cours bloque. */
/* ───────────────────────────── seuil adaptatif ─────────────────────────────
 * avis positifs minimum = max(base, min(plafond, ⌈base × (participants ÷ participants_reference) ^ exposant⌉)).
 * Mêmes valeurs et même formule que serveur/php/createurs/_programme.php (seuil_avis_adaptatif) : tests/programme/test_seuil.mjs le vérifie. */
export function seuilAvisAdaptatif(participants, cfg) {
  const a = cfg.criteres.communaute.seuil_adaptatif;
  if (!a || participants <= a.participants_reference) return cfg.criteres.communaute.avis_positifs_min;
  const brut = Math.ceil(a.base * Math.pow(participants / a.participants_reference, a.exposant) - 1e-9);
  return Math.max(a.base, Math.min(a.plafond, brut));
}

/** Personnes distinctes ayant laissé un avis vérifié (non rejeté, hors agent) pendant la fenêtre. Sans identifiant de visiteur : un avis = une personne. */
export function participantsActifs(ctx, cfg, maintenant = Date.now()) {
  const a = cfg.criteres.communaute.seuil_adaptatif;
  if (!a) return 0;
  const depuis = maintenant - a.fenetre_jours * 86400000;
  const gens = new Set();
  for (const f of ctx.feedbacks) {
    if (f.source === 'agent_chaos' || statutAvis(f, ctx.decisions) === 'rejected') continue;
    const t = Date.parse(f.timestamp);
    if (Number.isFinite(t) && t < depuis) continue;
    gens.add(String(f.visitor_id ?? f.visiteur ?? f.session ?? f.id ?? gens.size));
  }
  return gens.size;
}

export function critereCommunaute(appId, ctx, cfg) {
  const c = { ...cfg.criteres.communaute };
  c.avis_positifs_min = seuilAvisAdaptatif(participantsActifs(ctx, cfg), cfg);
  const humains = ctx.feedbacks.filter((a) => a.app_id === appId && a.source !== 'agent_chaos' && statutAvis(a, ctx.decisions) !== 'rejected');
  const notes = humains.map((a) => a.rating).filter(Number.isInteger);
  const positifs = notes.filter((n) => n >= c.note_positive_min).length;
  const ratio = notes.length ? positifs / notes.length : 0;
  const moyenne = notes.length ? arrondi(notes.reduce((s, n) => s + n, 0) / notes.length) : null;
  const urgents = ctx.signalements?.[appId] ?? 0;
  const manque = [];
  if (positifs < c.avis_positifs_min) manque.push(`${positifs}/${c.avis_positifs_min} avis positifs vérifiés`);
  if (notes.length && ratio < c.ratio_positif_min) manque.push(`${Math.round(ratio * 100)} % d'avis positifs (objectif ${Math.round(c.ratio_positif_min * 100)} %)`);
  if (urgents > 0) manque.push('un signalement de sécurité est en cours de vérification');
  return { ok: manque.length === 0 && positifs >= c.avis_positifs_min, mesure: { avis: notes.length, positifs, ratio: arrondi(ratio, 3), moyenne }, seuil: { positifs: c.avis_positifs_min, ratio: c.ratio_positif_min }, manque };
}

/* ───────────────────────────── statut, destination ───────────────────────────── */

/** Statut le plus avancé dont TOUS les critères exigés sont remplis. */
export function statutDepuisCriteres(criteres, cfg) {
  const ok = (ids) => ids.every((id) => criteres[id]?.ok);
  if (ok(cfg.promotion.test_communautaire_vers_validee)) return 'validee';
  if (ok(cfg.promotion.incubation_vers_test_communautaire)) return 'test_communautaire';
  return 'incubation';
}

export function evaluer(app, ctx, cfg) {
  const criteres = {
    stabilite: critereStabilite(app.id, ctx, cfg),
    accessibilite: critereAccessibilite(ctx.rapports?.[app.id], cfg),
    communaute: critereCommunaute(app.id, ctx, cfg),
  };
  const statut = statutDepuisCriteres(criteres, cfg);
  const proprietaire = estProprietaire(app, cfg);
  const promotion = statut === 'validee' ? null : (statut === 'incubation' ? cfg.promotion.incubation_vers_test_communautaire : cfg.promotion.test_communautaire_vers_validee).filter((id) => !criteres[id].ok);
  return {
    id: app.id, nom: app.name ?? app.nom ?? app.id, statut, proprietaire,
    auteur: proprietaire ? cfg.proprietaire.marque : (app.createur ?? app.auteur ?? 'Créateur du collectif'),
    destination: statut === 'validee' ? 'fr_possible' : 'eu',
    badge: proprietaire ? null : cfg.regle_architecture.badge_tiers,
    sur_fr: Boolean(app.vitrine),
    regression: Boolean(app.vitrine) && statut !== 'validee',
    criteres,
    // « Prochaine étape » lisible : ce qu'il reste à faire, critère par critère.
    prochaine_etape: promotion === null ? (proprietaire ? 'Prête à être proposée pour alphabette.fr (sur décision de Valentin).' : 'Validée : elle peut être proposée pour alphabette.fr, avec son auteur nommé.')
      : [...new Set(promotion.flatMap((id) => criteres[id].manque))],
  };
}

/** Peut-on la publier sur alphabette.fr ? Réponse nette, avec les raisons. Le verrou de transfert s'appuie dessus. */
export function peutAllerSurFr(evaluation, cfg) {
  const raisons = [];
  if (evaluation.statut !== 'validee') raisons.push(`statut « ${evaluation.statut} » : il faut « validée » (${[...new Set(Object.values(evaluation.criteres).flatMap((c) => c.manque))].join(' ; ') || 'critères non mesurés'})`);
  return { ok: raisons.length === 0, raisons };
}

/** Conditions complémentaires du transfert (note moyenne et nombre d'avis, plus strictes) : héritées de l'Agent de Graduation. */
export function conditionsTransfert(evaluation, cfg) {
  const t = cfg.transfert_fr, m = evaluation.criteres.communaute.mesure;
  return {
    statut: { ok: evaluation.statut === 'validee', valeur: evaluation.statut },
    note: { ok: m.moyenne !== null && m.moyenne >= t.note_moyenne_min, valeur: m.moyenne, seuil: t.note_moyenne_min },
    avis: { ok: m.avis >= t.avis_verifies_min, valeur: m.avis, seuil: t.avis_verifies_min },
  };
}

/* ───────────────────────────── contexte (fichiers) ───────────────────────────── */

export function chargerContexte(opts = {}) {
  const feedbacks = lireJson(opts.feedbacks ?? '/tmp/feedbacks.json', {}).feedbacks ?? [];
  const decisions = lireJson('data/labo/decisions.json', {}).decisions ?? {};
  const chaos = lireJson(opts.chaos ?? '/tmp/chaos.json', { apps: [] });
  const dossier = opts.atelier ?? 'atelier';
  const jury = lireJson(path.join(dossier, 'jury.json'), {}).apps ?? {};
  const rapports = {};
  for (const id of Object.keys(lireJson(path.join(dossier, 'index.json'), { apps: {} }).apps ?? {})) {
    const r = lireJson(path.join(dossier, 'rapports', `${id}.json`), null);
    if (r) rapports[id] = r;
  }
  const signalements = lireJson(opts.signalements ?? '/tmp/signalements.json', {});
  return { feedbacks, decisions, chaos, jury, rapports, signalements };
}

/** Applications du Laboratoire : registre du hub (actives) + collectif. */
export function applicationsDuLabo() {
  const registre = (lireJson('data/apps-registry.json', { apps: [] }).apps ?? []).filter((a) => a.status === 'actif');
  const collectif = (lireJson('data/apps-communaute.json', { apps: [] }).apps ?? []).map((a) => ({ ...a, communaute: true }));
  return [...registre, ...collectif];
}

export function calculerStatuts(ctx, cfg, apps = applicationsDuLabo()) {
  const sortie = {};
  for (const app of apps) sortie[app.id] = evaluer(app, ctx, cfg);
  return sortie;
}

/* ───────────────────────────── applis qui entrent sur .fr dans une PR ───────────────────────────── */

export function entreesSurFr(base) {
  const avant = (f) => { try { return JSON.parse(execFileSync('git', ['show', `${base}:${f}`], { encoding: 'utf8' })); } catch { return {}; } };
  const regA = avant('data/apps-registry.json').apps ?? [], regM = lireJson('data/apps-registry.json', { apps: [] }).apps ?? [];
  const comA = avant('data/apps-communaute.json').apps ?? [], comM = lireJson('data/apps-communaute.json', { apps: [] }).apps ?? [];
  const srcA = avant('data/apps-sources.json').apps ?? {}, srcM = lireJson('data/apps-sources.json', { apps: {} }).apps ?? {};
  const hote = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  const entrees = new Map(); // id → { id, nouvelle }
  const noter = (id, nouvelle) => entrees.set(id, { id, nouvelle: Boolean(entrees.get(id)?.nouvelle || nouvelle) });
  for (const app of regM) {
    if (!app.vitrine) continue;
    const nouvelle = !regA.find((a) => a.id === app.id)?.vitrine; // jusqu'ici absente de .fr
    const cle = Object.entries(srcM).find(([c, s]) => hote(app.url) === `${c}.alphabette.fr` || (s.domains ?? []).includes(hote(app.url)))?.[0];
    const versionChangee = cle && JSON.stringify(srcA[cle]?.vitrine ?? null) !== JSON.stringify(srcM[cle]?.vitrine ?? null);
    if (nouvelle || versionChangee) noter(app.id, nouvelle);
  }
  // Collectif / créateurs tiers : une appli marquée « vitrine » ou « certifiée » entre sur .fr SEULEMENT si elle est « validée » (contrôlé par verifier-transfert) ; plus d'ordre manuel (décision de Valentin, 02/12/2026).
  for (const app of comM) if (app.vitrine || app.certifie) noter(app.id, !comA.find((a) => a.id === app.id)?.vitrine);
  return [...entrees.values()];
}

/* ───────────────────────────── CLI ───────────────────────────── */

const principal = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (principal) {
  const [commande, ...args] = process.argv.slice(2);
  const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
  const cfg = chargerConfig();
  if (!cfg) { console.error(`Configuration introuvable : ${CHEMIN_CONFIG}`); process.exit(2); }

  if (commande === 'statuts') {
    const ctx = chargerContexte({ feedbacks: opt('feedbacks'), atelier: opt('atelier'), chaos: opt('chaos'), signalements: opt('signalements') });
    const apps = calculerStatuts(ctx, cfg);
    const compte = { incubation: 0, test_communautaire: 0, validee: 0 };
    for (const a of Object.values(apps)) compte[a.statut]++;
    const sortie = {
      _aide: 'Calculé par scripts/labo/gouvernance.mjs depuis data/labo/gouvernance.json. Publié sur alphabette.eu/api/labo/statuts.json. Ne pas modifier à la main.',
      genere_le: new Date().toISOString(), version: cfg.version,
      regle: cfg.regle_architecture, statuts: cfg.statuts.map(({ id, libelle, emoji, phrase }) => ({ id, libelle, emoji, phrase })),
      criteres: Object.fromEntries(Object.entries(cfg.criteres).map(([k, v]) => [k, { libelle: v.libelle, explication: v.explication }])),
      compte, apps,
    };
    ecrireJson(opt('sortie', 'data/labo/statuts.json'), sortie);
    console.log(`Gouvernance : ${compte.validee} validée(s), ${compte.test_communautaire} en test communautaire, ${compte.incubation} en incubation.`);
  } else if (commande === 'verifier-transfert') {
    const base = args[0] || 'origin/main';
    const statuts = lireJson(opt('statuts', 'data/labo/statuts.json'), { apps: {} }).apps;
    const grad = lireJson('data/labo/graduation.json', { apps: {} }).apps ?? {};
    const tout = [...(lireJson('data/apps-registry.json', { apps: [] }).apps ?? []), ...(lireJson('data/apps-communaute.json', { apps: [] }).apps ?? []).map((a) => ({ ...a, communaute: true }))];
    let refus = 0;
    const entrees = entreesSurFr(base);
    for (const { id, nouvelle } of entrees) {
      const app = tout.find((a) => a.id === id) ?? { id };
      const ev = evaluer(app, { feedbacks: [], decisions: {}, chaos: { apps: [] }, jury: {}, rapports: {}, signalements: {} }, cfg);
      const raisons = [];
      // Une NOUVELLE entrée sur .fr exige le statut « validée » (mesuré, ou enregistré par la Graduation). Une mise à jour d'une appli déjà sur .fr : propriétaire seulement.
      if (nouvelle && statuts[id]?.statut !== 'validee' && grad[id]?.statut !== 'validee') raisons.push(`« ${ev.nom} » n'est pas au statut « validée » (data/labo/statuts.json, data/labo/graduation.json)`);
      if (raisons.length) { refus++; console.error(`⛔ ${id} ne peut pas aller sur alphabette.fr : ${raisons.join(' — ')}`); }
      else console.log(`✓ ${id} : application du propriétaire${nouvelle ? ', validée' : ' (mise à jour)'}.`);
    }
    if (!entrees.length && !refus) console.log("Aucune application n'entre sur alphabette.fr dans cette modification.");
    process.exit(refus ? 1 : 0);
  } else if (commande === 'expliquer') {
    const ctx = chargerContexte({ feedbacks: opt('feedbacks'), atelier: opt('atelier'), chaos: opt('chaos') });
    const app = applicationsDuLabo().find((a) => a.id === args[0]);
    if (!app) { console.error(`Appli inconnue : ${args[0]}`); process.exit(2); }
    console.log(JSON.stringify(evaluer(app, ctx, cfg), null, 2));
  } else {
    console.error('Usage : statuts [--feedbacks f --atelier dossier --chaos f --signalements f --sortie f] | verifier-transfert <ref_de_base> | expliquer <app_id>');
    process.exit(1);
  }
}
