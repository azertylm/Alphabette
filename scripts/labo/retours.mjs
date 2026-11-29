/**
 * scripts/labo/retours.mjs — étape 1 du pipeline « Retour utilisateur → Agent IA → Mise à jour » (docs/labo/PIPELINE-RETOURS.md).
 *
 *   node scripts/labo/retours.mjs trier /tmp/feedbacks.json [--sortie data/labo/triage.json]
 *       → collecte structurée + tri automatique : catégorie, priorité, doublons, niveau (1 ou 2) et validation humaine requise.
 *   node scripts/labo/retours.mjs file [--triage data/labo/triage.json]
 *       → file d'attente : ce que l'agent peut traiter seul (max 3 par passage), ce qui attend Valentin.
 *
 * Aucune IA ni réseau ici : un tri déterministe, reproductible et testable. Il ne modifie jamais un avis.
 * Réutilise le vocabulaire de RULES_AND_MEMORY.md (Niveau 1 / Niveau 2, « +1 », Priorité Haute).
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const lireJson = (p, d) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return d; } };
export const MAX_PAR_PASSAGE = 3;
export const SEUIL_DOUBLON = 0.5;
const STATUTS_FERMES = new Set(['implemented', 'rejected']);

/** Mots qui rendent un changement « structurel » : jamais appliqué sans l'accord écrit de Valentin (Niveau 2). */
const MOTS_MAJEURS = [
  'paiement', 'payer', 'abonnement', 'tarif', 'prix', 'facture', 'compte', 'connexion', 'mot de passe', 'identifiant',
  'base de donnees', 'donnees personnelles', 'supprimer toutes', 'migration', 'refonte', 'architecture', 'serveur',
  'cle api', 'cle d\'api', 'chiffrement', 'refaire', 'tout changer', 'nouvelle fonctionnalite', 'nouvelle fonction',
];
const MOTS_SECURITE = ['faille', 'securite', 'pirat', 'fuite', 'vol de', 'mot de passe', 'cle api', 'injection', 'xss', 'donnees personnelles'];
const MOTS_ACCESSIBILITE = ['contraste', 'lisible', 'trop petit', 'illisible', 'aveugle', 'malvoyant', 'lecteur d\'ecran', 'daltonien', 'big', 'police', 'taille du texte'];
const MOTS_VIDES = new Set(['dans', 'avec', 'pour', 'plus', 'cette', 'cela', 'mais', 'pas', 'sont', 'fait', 'tres', 'comme', 'sans', 'tout', 'tous', 'quand', 'faut', 'peut', 'vous', 'nous', 'elle', 'être', 'etre', 'ca', 'les', 'des', 'une', 'que', 'qui', 'est', 'sur', 'aux', 'bien', 'appli', 'application']);

export const normaliser = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'");
export const mots = (t) => new Set(normaliser(t).split(/[^a-z0-9]+/).filter((m) => m.length >= 4 && !MOTS_VIDES.has(m)));
const contient = (texte, liste) => liste.some((m) => normaliser(texte).includes(m));

export function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let commun = 0;
  for (const m of a) if (b.has(m)) commun++;
  return commun / (a.size + b.size - commun);
}

export function categorie(avis) {
  const texte = `${avis.comment ?? ''}`;
  if (contient(texte, MOTS_SECURITE)) return 'securite';
  if (contient(texte, MOTS_ACCESSIBILITE)) return 'accessibilite';
  const c = normaliser(avis.category);
  if (c.includes('bug')) return 'bug';
  if (c.includes('idee') || c.includes('suggest') || c.includes('ameliorat') || c.includes('fonction')) return 'amelioration';
  return 'autre';
}

export function priorite(avis, cat) {
  const erreurs = avis.telemetry?.console_errors?.length ?? 0;
  const plus1 = avis.upvotes ?? 0;
  if (cat === 'securite' || (cat === 'bug' && erreurs > 0)) return 'critique';
  if (plus1 > 5 || (cat === 'bug' && (plus1 >= 3 || (avis.rating ?? 5) <= 2))) return 'haute';
  if (cat === 'autre' && !plus1 && (avis.rating ?? 3) >= 4) return 'basse';
  return 'normale';
}

/** Niveau 2 = rapport + accord de Valentin avant tout changement. En cas de doute : Niveau 2 (RULES_AND_MEMORY.md §4). */
export function niveau(avis, cat, decision) {
  if ((decision?.ai_analysis?.intervention_level ?? 1) >= 2) return 2;
  if (cat === 'securite') return 2;
  if (contient(avis.comment, MOTS_MAJEURS)) return 2;
  if (cat === 'amelioration' && String(avis.comment ?? '').length > 400) return 2; // demande vaste = doute
  return 1;
}

const POIDS = { critique: 0, haute: 1, normale: 2, basse: 3 };

export function trier(feedbacks, { decisions = {}, autorisations = {} } = {}) {
  const ouverts = feedbacks.filter((a) => {
    const st = decisions[a.id]?.status ?? a.status ?? 'pending';
    return !STATUTS_FERMES.has(st) && String(a.comment ?? '').trim().length >= 5;
  });
  const fiches = ouverts.map((a) => {
    const cat = categorie(a);
    const n = niveau(a, cat, decisions[a.id]);
    const aut = autorisations[a.id]?.decision ?? null;
    return {
      id: a.id, app_id: a.app_id, categorie: cat, priorite: priorite(a, cat), niveau: n,
      validation_humaine: n === 2 ? (aut === 'accepte' ? 'accordee' : aut === 'refuse' ? 'refusee' : 'requise') : 'non_requise',
      soutiens: a.upvotes ?? 0, date: a.timestamp ?? null, source: a.source ?? 'visiteur', doublon_de: null, doublons: [],
      _mots: mots(a.comment),
    };
  });
  // Doublons : même appli, vocabulaire proche. Le « canonique » est le plus soutenu, puis le plus ancien.
  const ordre = [...fiches].sort((x, y) => y.soutiens - x.soutiens || String(x.date).localeCompare(String(y.date)));
  for (const f of ordre) {
    if (f.doublon_de) continue;
    for (const g of ordre) {
      if (g === f || g.doublon_de || g.app_id !== f.app_id || g.doublons.length) continue;
      if (jaccard(f._mots, g._mots) >= SEUIL_DOUBLON) { g.doublon_de = f.id; f.doublons.push(g.id); f.soutiens += g.soutiens + 1; }
    }
  }
  const sortie = fiches.map(({ _mots, ...f }) => f)
    .sort((a, b) => POIDS[a.priorite] - POIDS[b.priorite] || b.soutiens - a.soutiens || String(a.date).localeCompare(String(b.date)));
  return sortie;
}

/** Ce que l'agent peut traiter seul ce soir (Niveau 1, hors doublons, 3 au plus) et ce qui attend Valentin. */
export function fileAttente(fiches) {
  const vivants = fiches.filter((f) => !f.doublon_de && f.validation_humaine !== 'refusee');
  return {
    a_traiter: vivants.filter((f) => f.niveau === 1 || f.validation_humaine === 'accordee').slice(0, MAX_PAR_PASSAGE).map((f) => f.id),
    attend_valentin: vivants.filter((f) => f.niveau === 2 && f.validation_humaine === 'requise').map((f) => f.id),
    doublons: fiches.filter((f) => f.doublon_de).map((f) => f.id),
  };
}

const __fichier = fileURLToPath(import.meta.url);
if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === pathToFileURL(__fichier).href) {
  const [commande, ...args] = process.argv.slice(2);
  const opt = (nom, d) => { const i = args.indexOf(`--${nom}`); return i >= 0 ? args[i + 1] : d; };
  if (commande === 'trier') {
    const { feedbacks = [] } = lireJson(args[0], {});
    const fiches = trier(feedbacks, { decisions: lireJson('data/labo/decisions.json', {}).decisions, autorisations: lireJson('data/labo/autorisations.json', {}).autorisations });
    const sortie = {
      _aide: 'Calculé par scripts/labo/retours.mjs (tri déterministe). Ne modifie aucun avis. Niveau 2 = accord de Valentin requis (data/labo/autorisations.json).',
      genere_le: new Date().toISOString(), compte: { ouverts: fiches.length, doublons: fiches.filter((f) => f.doublon_de).length, niveau_2: fiches.filter((f) => f.niveau === 2).length },
      retours: fiches, file: fileAttente(fiches),
    };
    const dest = opt('sortie', 'data/labo/triage.json');
    mkdirSync(path.dirname(dest), { recursive: true });
    writeFileSync(dest, JSON.stringify(sortie, null, 2) + '\n');
    console.log(`Tri : ${fiches.length} retour(s) ouvert(s), ${sortie.compte.doublons} doublon(s), ${sortie.compte.niveau_2} de Niveau 2 ; à traiter ce soir : ${sortie.file.a_traiter.length}.`);
  } else if (commande === 'file') {
    console.log(JSON.stringify(lireJson(opt('triage', 'data/labo/triage.json'), { file: {} }).file, null, 2));
  } else {
    console.error('Usage : trier <feedbacks.json> [--sortie f] | file [--triage f]');
    process.exit(2);
  }
}
