/**
 * scripts/labo/maturite-vitrine.mjs — Atelier d'évolution collective, chantier 4 : candidature à alphabette.fr.
 *
 * Calcule, à partir de règles écrites (data/labo/regles-candidature.json), si une appli du Laboratoire est « mûre » pour être
 * PROPOSÉE à Valentin. Ce script ne publie rien, ne touche jamais à la vitrine : le transfert vers alphabette.fr reste un ordre
 * manuel de Valentin (verrou jusqu'au 7 mai 2027).
 *
 *   node scripts/labo/maturite-vitrine.mjs evaluer <feedbacks.json> [chaos.json]   → /tmp/candidature/a-presenter.json
 *   node scripts/labo/maturite-vitrine.mjs conseil                                  → lance « preparer » du Conseil pour les mûres
 *   node scripts/labo/maturite-vitrine.mjs dossier <app_id> <conseil.json>          → data/labo/candidatures/<id>.md + journal
 *   node scripts/labo/maturite-vitrine.mjs verrou <chemin…>                          → échoue si un chemin touche la vitrine
 *   node scripts/labo/maturite-vitrine.mjs rapport                                   → bloc « Dossiers de candidature » du rapport du matin
 * Variables : MATURITE_DONNEES (défaut data), MATURITE_SORTIE (défaut /tmp/candidature).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { modeDe, origineValide } from './evolution.mjs';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const donnees = () => process.env.MATURITE_DONNEES || path.join(RACINE, 'data');
const sortieDir = () => process.env.MATURITE_SORTIE || '/tmp/candidature';
const lireJson = (f, d) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return d; } };
const ecrireJson = (f, v) => { mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(v, null, 2) + '\n'); };
const aujourdhui = () => process.env.MATURITE_DATE || new Date().toISOString().slice(0, 10);
const jours = (a, b) => Math.floor((Date.parse(b) - Date.parse(a)) / 86400000);

export const CHEMINS_INTERDITS = ['vitrine/', 'vitrine.ref', 'packages/shell/'];
export const verrou = (chemins) => chemins.map((c) => c.replace(/^\.\//, '')).filter((c) => CHEMINS_INTERDITS.some((i) => c === i.replace(/\/$/, '') || c.startsWith(i)));

/** Évalue UNE appli. Renvoie { mature, raisons[], mesures }. Jamais de chiffre inventé : une donnée absente = règle non satisfaite. */
export function evaluerApp(app, ctx, regles, date = aujourdhui()) {
  const raisons = [];
  const avis = (ctx.feedbacks ?? []).filter((a) => a.app_id === app.id && a.status !== 'rejected' && a.status !== 'spam');
  const reels = avis.length;
  if (reels < regles.avis_reels_min) raisons.push(`avis réels : ${reels} sur ${regles.avis_reels_min} requis`);
  const recents = avis.filter((a) => a.created_at && jours(a.created_at, date) <= regles.avis_recents_jours).length;
  if (reels >= regles.avis_reels_min && recents === 0) raisons.push(`aucun avis dans les ${regles.avis_recents_jours} derniers jours`);
  const anomalies = (ctx.chaos?.apps ?? []).find((a) => a.app_id === app.id)?.anomalies ?? [];
  if (anomalies.length) raisons.push(`Agent Chaos : ${anomalies.length} anomalie(s) dans le dernier rapport`);
  const at = ctx.atelier?.apps?.[app.id];
  if (regles.atelier_teste_au_labo_requis && !(at && at.teste_au_labo)) raisons.push('Atelier qualité : pas « Testé au Labo »');
  const hist = (ctx.jury?.entrees ?? []).filter((e) => e.app_id === app.id && !e.observation);
  const nuits = new Set(hist.filter((e) => e.verdict === 'RIEN_A_FAIRE' && jours(e.date, date) <= regles.jours_stabilite).map((e) => e.date)).size;
  if (nuits < regles.jury_nuits_propres_min) raisons.push(`Jury : ${nuits} nuit(s) propre(s) sur ${regles.jury_nuits_propres_min} requises`);
  if (regles.jury_pire_qu_avant_ouvert_interdit && (ctx.blocages?.blocages ?? []).some((b) => b.app_id === app.id)) raisons.push('Jury : un PIRE_QU_AVANT reste ouvert');
  const depuis = (ctx.changelog?.[app.id]?.passage) ?? app.added_at ?? app.date_ajout;
  const stable = depuis ? jours(String(depuis).slice(0, 10), date) : -1;
  if (stable < regles.jours_stabilite) raisons.push(depuis ? `stabilité : ${stable} jour(s) depuis le dernier changement sur ${regles.jours_stabilite}` : 'stabilité : date du dernier changement inconnue');
  if (regles.origine_intacte_requise && modeDe(app.id).collectif) {
    const o = ctx.origines?.origines?.[app.id];
    if (!o || origineValide(o).length) raisons.push('copie d’origine absente ou invalide');
  }
  const derniere = ctx.candidatures?.[app.id]?.date;
  if (derniere && jours(derniere, date) < regles.jours_entre_candidatures) raisons.push(`déjà candidate le ${derniere}`);
  return { app_id: app.id, mature: raisons.length === 0, raisons, mesures: { avis_reels: reels, avis_recents: recents, anomalies_chaos: anomalies.length, nuits_jury_propres: nuits, jours_stabilite: stable } };
}

export function contexte(feedbacks, chaos) {
  const d = donnees();
  return { feedbacks: feedbacks?.feedbacks ?? [], chaos,
    atelier: lireJson(process.env.MATURITE_ATELIER || path.join(RACINE, 'atelier/jury.json'), { apps: {} }),
    jury: lireJson(process.env.JURY_HISTORIQUE || path.join(d, 'labo/premier-visiteur-historique.json'), { entrees: [] }),
    blocages: lireJson(process.env.JURY_BLOCAGES || path.join(d, 'labo/premier-visiteur-blocages.json'), { blocages: [] }),
    changelog: lireJson(path.join(d, 'labo/changelog-labo.json'), {}), origines: lireJson(path.join(d, 'labo/origines.json'), { origines: {} }),
    candidatures: lireJson(path.join(d, 'labo/candidatures.json'), { apps: {} }).apps };
}

/** Applis du Laboratoire qui peuvent candidater : jamais les sanctuaires ni la vitrine. */
export function candidates() {
  const d = donnees();
  const reg = lireJson(path.join(d, 'apps-registry.json'), { apps: [] }).apps.filter((a) => a.status === 'actif' && a.vitrine !== true);
  const com = lireJson(path.join(d, 'apps-communaute.json'), { apps: [] }).apps.map((a) => ({ id: a.id, name: a.name, status: 'actif' }));
  return [...reg, ...com].filter((a) => modeDe(a.id).source !== 'sanctuaire');
}

export function validerConseil(c) {
  const e = [];
  if (!c || !['GO', 'NO_GO'].includes(c.decision)) e.push('decision : GO | NO_GO');
  if (!c || typeof c.synthese_avis !== 'string' || !c.synthese_avis.trim()) e.push('synthese_avis obligatoire');
  return e;
}

function cli() {
  const [cmd, ...args] = process.argv.slice(2);
  const regles = lireJson(path.join(donnees(), 'labo/regles-candidature.json'), null);
  if (cmd === 'verrou') {
    const v = verrou(args);
    if (v.length) { console.error(`⛔ verrou alphabette.fr : ${v.join(', ')} — réservé à un ordre manuel de Valentin`); process.exit(1); }
    console.log('verrou respecté : rien dans la vitrine'); return;
  }
  if (!regles) { console.error('règles de candidature introuvables'); process.exit(1); }
  if (cmd === 'evaluer') {
    const ctx = contexte(lireJson(args[0] ?? '/tmp/feedbacks.json', { feedbacks: [] }), lireJson(args[1] ?? '/tmp/chaos.json', { apps: [] }));
    const res = candidates().map((a) => ({ nom: a.name ?? a.id, ...evaluerApp(a, ctx, regles) }));
    ecrireJson(path.join(sortieDir(), 'a-presenter.json'), { date: aujourdhui(), matures: res.filter((r) => r.mature), non_matures: res.filter((r) => !r.mature) });
    console.log(JSON.stringify({ matures: res.filter((r) => r.mature).map((r) => r.app_id), non_matures: res.filter((r) => !r.mature).map((r) => ({ app: r.app_id, raisons: r.raisons })) }, null, 2));
  } else if (cmd === 'dossier') {
    const [appId, f] = args; const c = lireJson(f, null); const err = validerConseil(c);
    const ap = lireJson(path.join(sortieDir(), 'a-presenter.json'), { matures: [] }).matures.find((m) => m.app_id === appId);
    if (!ap) err.push(`${appId} n'est pas mûre : aucun dossier`);
    if (err.length) { console.error(err.map((x) => `✘ ${x}`).join('\n')); process.exit(1); }
    const txt = [`# Dossier de candidature vitrine — ${ap.nom}`, '', `**Recommandation du Conseil : ${c.decision}**`, '', '## Avis des visiteurs', c.synthese_avis,
      '', '## Mesures', ...Object.entries(ap.mesures).map(([k, v]) => `- ${k.replaceAll('_', ' ')} : ${v}`),
      ...(c.avant_apres ? ['', '## Avant / Après', c.avant_apres] : []), ...(c.captures ? ['', '## Captures', ...c.captures.map((x) => `- ${x}`)] : []),
      '', `Copie d'origine : ${modeDe(appId).collectif ? 'vérifiée intacte' : 'application d’Alphabette'}`,
      '', '**Rien n’est publié.** Le transfert vers alphabette.fr n’a lieu que sur votre ordre (`/promouvoir ' + appId + '`).'].join('\n');
    const dir = path.join(donnees(), 'labo/candidatures'); mkdirSync(dir, { recursive: true }); writeFileSync(path.join(dir, `${appId}.md`), txt + '\n');
    const j = lireJson(path.join(donnees(), 'labo/candidatures.json'), { apps: {} });
    j.apps[appId] = { date: aujourdhui(), decision: c.decision }; ecrireJson(path.join(donnees(), 'labo/candidatures.json'), j);
    console.log(`dossier écrit : ${appId} (${c.decision})`);
  } else if (cmd === 'rapport') {
    const dir = path.join(donnees(), 'labo/candidatures'); const j = lireJson(path.join(donnees(), 'labo/candidatures.json'), { apps: {} });
    const l = Object.entries(j.apps).filter(([, v]) => aujourdhui() >= v.date && jours(v.date, aujourdhui()) <= 7);
    console.log(l.length ? ['## Dossiers de candidature à alphabette.fr (à lire en premier)', ...l.map(([id, v]) => `- ${id} : ${v.decision} — ${path.join('data/labo/candidatures', id + '.md')}`), 'Décision : la vôtre, jamais automatique.'].join('\n') : 'Aucun dossier de candidature cette semaine.');
  } else { console.error('Usage : evaluer | dossier <id> <conseil.json> | verrou <chemin…> | rapport'); process.exit(2); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) cli();
