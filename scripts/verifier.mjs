#!/usr/bin/env node
/**
 * scripts/verifier.mjs — une seule commande pour contrôler le hub avant publication (skill `verify`).
 *
 *   node scripts/verifier.mjs                contrôles choisis d'après les fichiers modifiés depuis origin/main
 *   node scripts/verifier.mjs --complet      tout, navigateur compris (environ 5 minutes)
 *   node scripts/verifier.mjs --rapide       sans navigateur (moins d'une minute)
 *   node scripts/verifier.mjs --en-ligne     ajoute le contrôle des sites publiés
 *   options : --base <ref>   --json <fichier>
 *
 * Le bilan liste toujours ce qui n'a PAS été contrôlé : un contrôle partiel ne doit jamais passer pour complet.
 * Code 0 = aucun échec ; code 1 = au moins un échec.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (nom) => { const i = args.indexOf(nom); return i < 0 ? null : args[i + 1]; };
const complet = args.includes('--complet');
const rapide = args.includes('--rapide') && !complet;
const base = option('--base') || 'origin/main';

/**
 * Poids connu de l'accueil (Ko, défilement compris), au-dessus de l'objectif de 1 024 Ko.
 * Ce plafond ne peut que BAISSER : on l'abaisse après chaque allègement, on ne le relève jamais pour faire passer un contrôle.
 */
const POIDS_CONNU = { fr: 1225, eu: 2175 };
const TOLERANCE = 1.02;

const git = (...a) => execFileSync('git', a, { cwd: racine, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
/** Fichiers modifiés (commits de la branche, copie de travail, nouveaux fichiers) ; null si la base est introuvable. */
function fichiersModifies() {
  try {
    const depart = git('merge-base', base, 'HEAD').trim();
    const liste = git('diff', '--name-only', '-z', depart) + git('ls-files', '--others', '--exclude-standard', '-z');
    return [...new Set(liste.split('\0').filter(Boolean))];
  } catch { return null; }
}

function trouverPlaywright() {
  const require = createRequire(import.meta.url);
  const pistes = [process.env.PLAYWRIGHT_PATH, 'playwright'];
  const global = spawnSync('npm', ['root', '-g'], { encoding: 'utf8' });
  if (global.status === 0) pistes.push(path.join(global.stdout.trim(), 'playwright'));
  for (const p of pistes.filter(Boolean)) { try { return path.dirname(require.resolve(path.join(p, 'package.json'))); } catch { /* piste suivante */ } }
  return null;
}

const resultats = [];
const nonControle = [];
const env = { ...process.env };
function lancer(nom, commande, parametres) {
  const debut = Date.now();
  const r = spawnSync(commande, parametres, { cwd: racine, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const sortie = `${r.stdout || ''}${r.stderr || ''}${r.error ? r.error.message : ''}`;
  const ligne = { nom, ok: r.status === 0, secondes: Math.round((Date.now() - debut) / 1000) };
  if (!ligne.ok) ligne.detail = sortie.trim().split('\n').slice(-12).join('\n');
  resultats.push(ligne);
  console.log(`${ligne.ok ? '✅' : '❌'} ${nom} (${ligne.secondes} s)`);
  return { ...ligne, sortie, stdout: r.stdout || '' };
}

const modifies = fichiersModifies();
const touche = (re) => complet || modifies === null || modifies.some((f) => re.test(f));
const documentation = !complet && modifies !== null && modifies.length > 0 && modifies.every((f) => /\.md$/.test(f));
console.log(modifies === null ? `Base « ${base} » introuvable : tous les contrôles sont lancés.` : `${modifies.length} fichier(s) modifié(s) depuis ${base}.`);

const playwright = trouverPlaywright();
if (playwright) {
  env.PLAYWRIGHT_PATH = playwright;
  env.NODE_PATH = [path.dirname(playwright), process.env.NODE_PATH].filter(Boolean).join(path.delimiter);
}

lancer('Aucun secret ni code dangereux ajouté', 'node', ['scripts/labo/garde-fous.mjs', 'securite', '--base', base]);
if (documentation) {
  nonControle.push('Site : types, tests, construction et navigateur (seuls des fichiers .md ont changé)');
} else {
  lancer('Types TypeScript', 'bun', ['run', 'lint']);
  lancer('Accessibilité (pages, voix unique, contrastes)', 'bun', ['run', 'check:a11y']);
  lancer('Tests', 'bun', ['run', 'test']);
  const construit = lancer('Construction du site', 'bun', ['run', 'build']).ok && lancer('Version statique OVH (.fr et .eu)', 'node', ['scripts/build-static.mjs']).ok;

  const visible = touche(/^(src|public|packages|pages-fr|labo|vitrine|shared|data|index\.html|scripts\/(build|nutri|sync)|vite\.config)/);
  if (!visible) nonControle.push('Navigateur : aucun fichier visible modifié (--complet pour le lancer quand même)');
  else if (rapide) nonControle.push('Navigateur : téléphone, mode BIG, mode nuit, liens et poids (option --rapide)');
  else if (!playwright) nonControle.push('Navigateur : Playwright introuvable (PLAYWRIGHT_PATH=<dossier>)');
  else if (!construit) nonControle.push('Navigateur : le site ne se construit pas');
  else {
    const qa = lancer('Navigateur : ordinateur, 375 px et 360 px, BIG, nuit, liens', 'node', ['scripts/qa-alphabette.mjs']);
    const ligne = resultats.at(-1);
    let rapport = null;
    try { rapport = JSON.parse(qa.stdout.trim().split('\n').findLast((l) => l.startsWith('{'))); } catch { /* sortie illisible : l'échec reste */ }
    if (rapport && !qa.ok) {
      const poids = (tag) => rapport.mesures?.[tag]?.poidsKo ?? Infinity;
      const connu = (f) => f.test === 'poids' && poids(f.site) <= (POIDS_CONNU[f.site.split('/')[0]] ?? 0) * TOLERANCE;
      const vrais = rapport.failures.filter((f) => !connu(f));
      const dettes = rapport.failures.filter(connu);
      if (dettes.length) ligne.reserve = `Accueil trop lourd, déjà connu : ${dettes.map((f) => `${f.site} ${poids(f.site)} Ko`).join(', ')} (objectif 1024 Ko)`;
      ligne.ok = vrais.length === 0 && dettes.length > 0;
      ligne.detail = vrais.map((f) => `${f.test} · ${f.site} · ${f.detail}`).join('\n') || undefined;
      console.log(ligne.ok ? '   ↳ seule réserve : le poids déjà connu de l’accueil' : `   ↳ ${vrais.length} défaut(s) réel(s)`);
    }
  }
  if (touche(/^(serveur|labo\/serveur)\//)) nonControle.push('PHP sur le vrai serveur OVH : seulement les tests locaux');
}

if (args.includes('--en-ligne')) {
  const r = spawnSync('node', ['scripts/check-prod.mjs'], { cwd: racine, encoding: 'utf8' });
  const injoignable = /injoignable/.test(r.stdout || '');
  if (injoignable) nonControle.push('Sites en ligne : injoignables depuis cette machine');
  else { resultats.push({ nom: 'Sites en ligne (en-têtes, 404, redirections)', ok: r.status === 0, detail: r.status === 0 ? undefined : r.stdout.trim() }); console.log(`${r.status === 0 ? '✅' : '❌'} Sites en ligne`); }
} else nonControle.push('Sites en ligne : à contrôler après la publication (--en-ligne)');
nonControle.push('Applications des autres dépôts : chacune se contrôle dans le sien', 'Vrai téléphone et écoute de la voix par une personne');

const echecs = resultats.filter((r) => !r.ok);
const reserves = resultats.filter((r) => r.reserve);
console.log(`\n${echecs.length ? `❌ ${echecs.length} échec(s) : ne pas publier` : '✅ Aucun échec dans ce qui a été contrôlé'}`);
for (const r of echecs) console.log(`\n— ${r.nom}\n${r.detail || ''}`);
for (const r of reserves) console.log(`⚠️ ${r.reserve}`);
console.log(`\nNon contrôlé :\n${nonControle.map((l) => `- ${l}`).join('\n')}`);
const sortieJson = option('--json');
if (sortieJson) writeFileSync(sortieJson, JSON.stringify({ ok: !echecs.length, base, modifies, resultats, nonControle }, null, 2));
process.exitCode = echecs.length ? 1 : 0;
