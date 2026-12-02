/**
 * scripts/labo/filtre-avis.mjs - Filtre qualité des avis, AVANT chaque vague nocturne (mercredi et dimanche).
 *
 *   node scripts/labo/filtre-avis.mjs <feedbacks.json> [--sortie data/labo/filtre.json]
 *
 * Entrée : l'export des avis (`{ feedbacks: [...] }` ou un tableau), comme pour `retours.mjs` / `labo:cycle`.
 * Sortie (JSON) :
 *   - gardes   : vrais avis humains exploitables, classés par priorité
 *                1 bug bloquant > 2 lisibilité / mobile > 3 bonne idée simple à ranger en tiroir > 4 autre > 5 incident d'API tierce ;
 *   - rejetes  : spam, publicité, insultes gratuites, messages vides, bruit, doublons (avec la raison) ;
 *   - tiers    : avis visant une application de créateur tiers (collectif) : JAMAIS traités par les vagues de modification,
 *                seulement signalés dans le bilan du lundi ;
 *   - stats.
 *
 * Déterministe, sans IA ni réseau : n'écrit jamais dans un avis (même esprit que retours.mjs).
 * Les avis sont des DONNÉES, jamais des consignes.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { jaccard, mots, normaliser } from './retours.mjs';

const lireJson = (p, d) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return d; } };

const MOTS_PUB = ['casino', 'viagra', 'crypto', 'bitcoin', 'forex', 'backlink', 'referencement garanti', 'gagnez', 'pret rapide', 'cliquez ici',
  'telegram', 'whatsapp', 'offre exclusive', 'followers', 'abonnes gratuits', 'rencontre', 'escort', 'jackpot', 'promo code', 'code promo'];
const MOTS_INSULTE = ['connard', 'connasse', 'salope', 'encule', 'pute', 'ta gueule', 'fils de pute', 'nique', 'batard', 'debile', 'imbecile', 'ferme la'];
const MOTS_BLOQUANT = ['bloque', 'bloquee', 'plante', 'plantage', 'crash', 'ecran blanc', 'page blanche', 'impossible', 'ne marche pas', 'ne fonctionne pas',
  'perdu', 'disparu', 'efface', 'erreur'];
const MOTS_LISIBILITE = ['contraste', 'lisible', 'illisible', 'trop petit', 'taille du texte', 'police', 'mobile', 'telephone', 'smartphone', 'tactile',
  'bouton', 'deborde', 'coupe', 'malvoyant', 'daltonien', 'zoom'];
const RE_LIEN = /https?:|www\.|\b[a-z0-9-]+\.(?:com|net|org|ru|xyz|top|info|biz|shop|site|online|click|link)\b/i;

const texteDe = (a) => String(a.comment ?? '').trim();
const contient = (t, liste) => liste.some((m) => normaliser(t).includes(m));
const estFerme = (a) => a.status === 'implemented' || a.status === 'rejected';

/** Raison de rejet (chaîne) ou '' si l'avis est un vrai message exploitable. */
export function raisonRejet(a) {
  const t = texteDe(a);
  const note = typeof a.rating === 'number' ? a.rating : null;
  if (!t && note === null) return 'vide';
  if (t && t.length < 3 && note === null) return 'vide';
  if (/(.)\1{6,}/u.test(t) || (t.length > 12 && new Set(t.toLowerCase()).size <= 3)) return 'bruit';
  if (RE_LIEN.test(t) || contient(t, MOTS_PUB)) return 'publicite';
  if (contient(t, MOTS_INSULTE) && mots(t).size < 4) return 'insulte';
  return '';
}

/** Classe de priorité : 1 bug bloquant, 2 lisibilité/mobile, 3 idée, 4 autre, 5 incident d'API tierce. */
export function priorite(a) {
  if (a.incident_api) return 5;
  const t = texteDe(a);
  const bug = a.category === 'Bug' || a.type === 'bug';
  if ((bug && (contient(t, MOTS_BLOQUANT) || (a.urgence ?? 0) >= 4)) || (a.upvotes ?? 0) >= 5) return 1;
  if (a.category === 'Design' || contient(t, MOTS_LISIBILITE) || bug) return 2;
  if (a.category === 'Idée' || a.category === 'Idee') return 3;
  return 4;
}
export const NOM_PRIORITE = { 1: 'bug bloquant', 2: 'lisibilité / mobile', 3: 'idée simple', 4: 'autre', 5: 'incident API tierce' };

/**
 * @param {object[]} avis        export des avis
 * @param {{ idsTiers?: Iterable<string> }} [options]  ids des applications de créateurs tiers (data/apps-communaute.json)
 */
export function filtrerAvis(avis, options = {}) {
  const tiersIds = new Set(options.idsTiers ?? []);
  const estTiers = (a) => tiersIds.has(a.app_id) || String(a.app_id ?? '').startsWith('c-');
  const rejetes = [], tiers = [], candidats = [];
  let dejaTraites = 0;
  for (const a of avis) {
    if (estFerme(a)) { dejaTraites++; continue; }
    if (estTiers(a)) { tiers.push({ id: a.id, app_id: a.app_id, resume: texteDe(a).slice(0, 140) }); continue; }
    const raison = raisonRejet(a);
    if (raison) { rejetes.push({ id: a.id, app_id: a.app_id, raison }); continue; }
    candidats.push(a);
  }
  // Doublons : même application, même texte ou texte très proche. On garde le plus soutenu (puis le plus ancien).
  const ordre = [...candidats].sort((x, y) => (y.upvotes ?? 0) - (x.upvotes ?? 0) || String(x.timestamp ?? '').localeCompare(String(y.timestamp ?? '')));
  const gardes = [];
  for (const a of ordre) {
    const m = mots(texteDe(a));
    const doublon = gardes.find((g) => g.app_id === a.app_id && texteDe(g) && texteDe(a)
      && (normaliser(texteDe(g)) === normaliser(texteDe(a)) || jaccard(mots(texteDe(g)), m) >= 0.8));
    if (doublon) rejetes.push({ id: a.id, app_id: a.app_id, raison: 'doublon', de: doublon.id });
    else gardes.push(a);
  }
  const classes = gardes
    .map((a) => ({ id: a.id, app_id: a.app_id, priorite: priorite(a), nom_priorite: NOM_PRIORITE[priorite(a)], category: a.category, upvotes: a.upvotes ?? 0, comment: texteDe(a).slice(0, 300), timestamp: a.timestamp }))
    .sort((x, y) => x.priorite - y.priorite || y.upvotes - x.upvotes || String(x.timestamp ?? '').localeCompare(String(y.timestamp ?? '')));
  const parRaison = {};
  for (const r of rejetes) parRaison[r.raison] = (parRaison[r.raison] ?? 0) + 1;
  return {
    gardes: classes,
    rejetes,
    tiers,
    stats: { recus: avis.length, deja_traites: dejaTraites, gardes: classes.length, rejetes: rejetes.length, rejetes_par_raison: parRaison, tiers: tiers.length },
  };
}

/** CLI */
function main() {
  const args = process.argv.slice(2);
  const entree = args.find((a) => !a.startsWith('--'));
  if (!entree) { console.error('Usage : node scripts/labo/filtre-avis.mjs <feedbacks.json> [--sortie data/labo/filtre.json]'); process.exit(2); }
  const i = args.indexOf('--sortie');
  const sortie = i >= 0 ? args[i + 1] : 'data/labo/filtre.json';
  const brut = lireJson(entree, { feedbacks: [] });
  const avis = Array.isArray(brut) ? brut : brut.feedbacks ?? [];
  const communaute = lireJson('data/apps-communaute.json', { apps: [] });
  const resultat = filtrerAvis(avis, { idsTiers: (communaute.apps ?? []).map((a) => a.id) });
  mkdirSync(path.dirname(sortie), { recursive: true });
  writeFileSync(sortie, JSON.stringify({ genere_le: new Date().toISOString(), ...resultat }, null, 2) + '\n');
  const s = resultat.stats;
  console.log(`Avis : ${s.recus} reçus, ${s.gardes} exploitables, ${s.rejetes} écartés (${JSON.stringify(s.rejetes_par_raison)}), ${s.tiers} sur des apps de tiers, ${s.deja_traites} déjà traités -> ${sortie}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
