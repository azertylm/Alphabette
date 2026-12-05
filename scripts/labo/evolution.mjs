#!/usr/bin/env node
/**
 * scripts/labo/evolution.mjs — Atelier d'évolution collective d'alphabette.eu (docs/labo/ATELIER-EVOLUTION.md).
 *
 * Chantier 2 — copie d'origine et 3 modes d'évolution :
 *   node scripts/labo/evolution.mjs modes                       tableau : mode d'évolution de chaque appli (et pourquoi)
 *   node scripts/labo/evolution.mjs mode <app_id>               { mode, limites_createur, source }
 *   node scripts/labo/evolution.mjs origine-enregistrer <id>    fige la version d'origine d'une appli du collectif (une seule fois)
 *   node scripts/labo/evolution.mjs origine-verifier [--base <fichier origines.json d'avant>]
 *                                                               code 1 si une origine manque, est invalide, modifiée ou retirée
 *   node scripts/labo/evolution.mjs registre-verifier           code 1 si un `mode_evolution` ou `limites_createur` est mal formé
 *
 * Les 3 modes : intouchable (aucun code modifié, jamais), avec_accord (brouillon unique, le créateur décide),
 * communautaire (le créateur confie son appli à l'entraide). Ce script ne modifie jamais le code d'une appli,
 * ni vitrine, vitrine.ref, packages/shell, ni la copie d'origine d'une appli.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const MODES = ['intouchable', 'avec_accord', 'communautaire'];
export const DEFAUT_ALPHABETTE = 'communautaire'; // applis propres à Alphabette : déjà corrigées par les agents depuis le 18/11/2026
export const DEFAUT_COLLECTIF = 'intouchable';    // applis du collectif (c-…) : prudence, jusqu'à ce que le créateur choisisse
/** Applis en pause (CLAUDE.md « Sanctuaires protégés ») : jamais modifiées, quel que soit le mode écrit dans un fichier. */
export const SANCTUAIRES = ['lidarsol', 'osolar', 'proxilien', 'infoperso', 'infos-perso', 'info-perso'];
const REF = /^[0-9a-f]{40}$/;

export const lireJson = (p, d) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return d; } };
export const ecrireJson = (p, v) => { mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, JSON.stringify(v, null, 2) + '\n'); };
const donnees = () => process.env.EVOLUTION_DONNEES || path.join(RACINE, 'data');
export const F_COMMUNAUTE = () => path.join(donnees(), 'apps-communaute.json');
export const F_EVOLUTION = () => path.join(donnees(), 'labo/evolution.json');
export const F_ORIGINES = () => path.join(donnees(), 'labo/origines.json');
export const F_REGISTRE = () => path.join(donnees(), 'apps-registry.json');

/**
 * Mode d'évolution d'une appli. Ordre : sanctuaire / vitrine (toujours intouchable) → fiche du collectif →
 * data/labo/evolution.json → défaut prudent (collectif = intouchable ; applis d'Alphabette = communautaire).
 */
export function modeDe(id, { communaute, evolution, registre } = {}) {
  communaute ??= lireJson(F_COMMUNAUTE(), { apps: [] }); evolution ??= lireJson(F_EVOLUTION(), { apps: {} }); registre ??= lireJson(F_REGISTRE(), { apps: [] });
  const fiche = (communaute.apps ?? []).find((a) => a.id === id);
  const collectif = Boolean(fiche) || /^c-/.test(id);
  const reg = (registre.apps ?? []).find((a) => a.id === id);
  if (SANCTUAIRES.includes(id) || reg?.vitrine === true) return { app_id: id, mode: 'intouchable', limites_createur: null, source: 'sanctuaire', collectif };
  const choix = fiche?.mode_evolution ? { m: fiche.mode_evolution, l: fiche.limites_createur, s: 'fiche_collectif' }
    : evolution.apps?.[id]?.mode_evolution ? { m: evolution.apps[id].mode_evolution, l: evolution.apps[id].limites_createur, s: 'evolution.json' } : null;
  if (choix && MODES.includes(choix.m)) return { app_id: id, mode: choix.m, limites_createur: choix.l ?? null, source: choix.s, collectif };
  return { app_id: id, mode: collectif ? DEFAUT_COLLECTIF : (evolution.defaut_alphabette && MODES.includes(evolution.defaut_alphabette) ? evolution.defaut_alphabette : DEFAUT_ALPHABETTE), limites_createur: null, source: 'defaut', collectif };
}

/** Erreurs de forme des champs `mode_evolution` / `limites_createur` (collectif et evolution.json). */
export function verifierRegistre(communaute, evolution) {
  const e = [];
  const champ = (id, o) => {
    if (o.mode_evolution !== undefined && !MODES.includes(o.mode_evolution)) e.push(`${id} : mode_evolution doit valoir ${MODES.join(' | ')}`);
    if (o.limites_createur !== undefined && (typeof o.limites_createur !== 'string' || !o.limites_createur.trim() || o.limites_createur.length > 300 || (o.limites_createur.match(/[.!?](\s|$)/g) ?? []).length > 2)) e.push(`${id} : limites_createur = 1 à 2 phrases (300 caractères au plus)`);
    if (o.limites_createur !== undefined && o.mode_evolution === 'intouchable') e.push(`${id} : limites_createur est inutile en mode intouchable`);
  };
  for (const a of communaute.apps ?? []) champ(a.id, a);
  for (const [id, o] of Object.entries(evolution.apps ?? {})) champ(id, o);
  if (evolution.defaut_alphabette !== undefined && !MODES.includes(evolution.defaut_alphabette)) e.push('defaut_alphabette invalide');
  return e;
}

/** Une origine = ce que le créateur a déposé, figé : créateur, date de dépôt, dépôt, commit exact (40 caractères), dossier. */
export function origineValide(o) {
  const e = [];
  if (!o || typeof o !== 'object') return ['origine absente'];
  if (!o.createur || typeof o.createur !== 'string') e.push('créateur manquant');
  if (!/^\d{4}-\d{2}-\d{2}/.test(o.depose_le ?? '')) e.push('date de dépôt manquante');
  if (!/^[\w.-]+\/[\w.-]+$/.test(o.depot ?? '')) e.push('dépôt invalide');
  if (!REF.test(o.ref ?? '')) e.push('commit figé invalide (40 caractères)');
  return e;
}

/**
 * Compare les origines d'avant et d'après : on peut en AJOUTER, jamais en modifier ni en retirer.
 * (C'est ce qui rend la copie d'origine intouchable pour les agents : toute PR qui y touche échoue.)
 */
export function origineIntacte(avant, apres) {
  const e = [];
  for (const [id, o] of Object.entries(avant?.origines ?? {})) {
    const n = apres?.origines?.[id];
    if (!n) e.push(`${id} : origine retirée`);
    else if (JSON.stringify(n) !== JSON.stringify(o)) e.push(`${id} : origine modifiée`);
  }
  return e;
}

/** Chaque appli du collectif hébergée doit avoir une origine valide. */
export function verifierOrigines(communaute, origines) {
  const e = [];
  for (const a of (communaute.apps ?? []).filter((x) => x.heberge)) {
    const o = origines?.origines?.[a.id];
    if (!o) e.push(`${a.id} : pas de copie d'origine enregistrée (node scripts/labo/evolution.mjs origine-enregistrer ${a.id})`);
    else for (const m of origineValide(o)) e.push(`${a.id} : ${m}`);
  }
  return e;
}

/** Fige l'origine d'une appli du collectif d'après sa fiche actuelle. Refuse d'écraser. */
export function enregistrerOrigine(id, communaute, origines) {
  const a = (communaute.apps ?? []).find((x) => x.id === id);
  if (!a?.heberge) throw new Error(`${id} : appli hébergée du collectif introuvable`);
  if (origines.origines?.[id]) throw new Error(`${id} : l'origine est déjà figée et ne peut plus changer`);
  const o = { createur: a.createur || '', depose_le: String(a.createdAt ?? '').slice(0, 10), depot: a.heberge.depot, ref: a.heberge.ref, ...(a.heberge.dossier ? { dossier: a.heberge.dossier } : {}) };
  const err = origineValide(o);
  if (err.length) throw new Error(`${id} : ${err.join(', ')}`);
  return { ...origines, origines: { ...(origines.origines ?? {}), [id]: o } };
}

/* ------------------------------------------------------------------ ligne de commande */

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, arg, ...reste] = process.argv.slice(2);
  const sortir = (erreurs, ok) => { if (erreurs.length) { console.error(erreurs.map((x) => `✘ ${x}`).join('\n')); process.exit(1); } console.log(ok); };
  if (cmd === 'modes') {
    const communaute = lireJson(F_COMMUNAUTE(), { apps: [] }), evolution = lireJson(F_EVOLUTION(), { apps: {} }), registre = lireJson(F_REGISTRE(), { apps: [] });
    const ids = [...new Set([...(registre.apps ?? []).map((a) => a.id), ...(communaute.apps ?? []).map((a) => a.id)])];
    for (const id of ids) { const m = modeDe(id, { communaute, evolution, registre }); console.log(`${id.padEnd(28)} ${m.mode.padEnd(14)} ${m.source}${m.collectif ? ' (collectif)' : ''}`); }
  } else if (cmd === 'mode' && arg) console.log(JSON.stringify(modeDe(arg), null, 2));
  else if (cmd === 'origine-enregistrer' && arg) {
    try { ecrireJson(F_ORIGINES(), enregistrerOrigine(arg, lireJson(F_COMMUNAUTE(), { apps: [] }), lireJson(F_ORIGINES(), { origines: {} }))); console.log(`origine de ${arg} figée`); }
    catch (e) { console.error(`✘ ${e.message}`); process.exit(1); }
  } else if (cmd === 'origine-verifier') {
    const i = [arg, ...reste].indexOf('--base');
    const base = i >= 0 ? lireJson([arg, ...reste][i + 1], { origines: {} }) : { origines: {} };
    const apres = lireJson(F_ORIGINES(), { origines: {} });
    sortir([...origineIntacte(base, apres), ...verifierOrigines(lireJson(F_COMMUNAUTE(), { apps: [] }), apres)], 'origines intactes');
  } else if (cmd === 'registre-verifier') sortir(verifierRegistre(lireJson(F_COMMUNAUTE(), { apps: [] }), lireJson(F_EVOLUTION(), { apps: {} })), 'registre des modes conforme');
  else { console.error('Usage : modes | mode <id> | origine-enregistrer <id> | origine-verifier [--base f] | registre-verifier'); process.exit(2); }
}
