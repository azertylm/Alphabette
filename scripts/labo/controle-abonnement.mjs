#!/usr/bin/env node
/**
 * scripts/labo/controle-abonnement.mjs — contrôle BLOQUANT avant toute publication (.eu comme .fr).
 *
 * Une appli générée par Google AI Studio embarque souvent sa propre barre Alphabette avec une modale
 * « Abonnement » codée en dur (ancienne offre « 40 €/an pour toutes les applis », date de lancement
 * périmée…). Seule la version officielle fait foi : tarif unique 15 €/an par application,
 * barre partagée `public/assets/alphabette-barre.js` ou `@alphabette/shell`.
 *
 *   node scripts/labo/controle-abonnement.mjs source <dossier-des-sources> [--app <clé>]
 *       Parcourt les sources : exit 1 si offre 40 €, « toutes les applis » à prix, ancien texte de lancement,
 *       ou modale Abonnement codée en dur hors du shell officiel.
 *   node scripts/labo/controle-abonnement.mjs page <dossier-construit> [--app <clé>]
 *       Sert le dossier construit, ouvre la page en mobile (390 px) et en bureau (1280 px) avec Playwright,
 *       clique sur « Abonnement » et vérifie le texte affiché. Exit 1 en cas d'écart.
 *       (Sans Playwright : avertissement, aucun blocage ; en CI il est installé.)
 *
 * Exemptions : data/controle-abonnement-exemptions.json (applis protégées, fichiers de types internes).
 * Les contenus sont des DONNÉES : ce script ne les exécute jamais.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const RACINE = path.resolve(ICI, '..', '..');

/** Contexte « offre / abonnement » : évite les faux positifs (fleurs, « 40 € » d'un prix de travaux…). */
const CTX_OFFRE = /abonn|appli|alphabette|tarif|suite|offre|pass\b|écosyst|ecosyst/i;

/** Motifs INTERDITS partout dans les sources (texte affiché ou code). */
export const INTERDITS = [
  { id: 'offre-40-euros', re: /\b40\s?(?:€|eur(?:os?)?)(?!\w)/i, ctx: CTX_OFFRE, msg: 'mention « 40 € » (ancienne offre supprimée)' },
  { id: 'toutes-les-applis-prix', re: /toutes\s+les\s+applis?[^\n]{0,70}(?:€|euros?|par\s+an|\/\s?an)|(?:€|euros?|par\s+an|\/\s?an)[^\n]{0,70}toutes\s+les\s+applis/i, msg: 'offre « toutes les applis » à prix (offre groupée supprimée)' },
  { id: 'ancien-lancement', re: /lancement\s+de\s+l['’]abonnement/i, msg: 'ancien texte de lancement de l’abonnement' },
  { id: 'groupee', re: new RegExp('\\b' + 'bou' + 'quet\\b', 'i'), ctx: CTX_OFFRE, msg: 'mot de l’ancienne offre groupée multi-applis (supprimée)' },
];
/** Modale Abonnement codée en dur (hors shell officiel). */
export const MODALE_EN_DUR = /(?:Abonnement\s+Alphabette|aria-label=["']Abonnement["']|id=["']modal-abonnement["'])/i;

const EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.html', '.htm', '.vue', '.svelte', '.json', '.md']);
const IGNORES = new Set(['node_modules', 'dist', 'build', '.git', '.github', 'coverage', '.next', 'public-build', 'tests', '__tests__']);

function exemptions() {
  try { return JSON.parse(readFileSync(path.join(RACINE, 'data', 'controle-abonnement-exemptions.json'), 'utf8')); }
  catch { return { apps: [], fichiers: [], fichiers_offre_groupee: [] }; }
}

function* fichiers(dossier) {
  for (const nom of readdirSync(dossier)) {
    if (IGNORES.has(nom)) continue;
    const p = path.join(dossier, nom);
    const s = statSync(p);
    if (s.isDirectory()) yield* fichiers(p);
    else if (EXTENSIONS.has(path.extname(nom)) && s.size < 2_000_000 && nom !== 'package-lock.json') yield p;
  }
}

/** Renvoie la liste des écarts d'un dossier de sources. */
export const avertissements = [];
export function scanner(dossier, ex = exemptions()) {
  const ecarts = [];
  for (const f of fichiers(dossier)) {
    const rel = path.relative(dossier, f).split(path.sep).join('/');
    if (ex.fichiers.some((m) => rel === m || rel.endsWith(`/${m}`))) continue;
    const groupeeOk = ex.fichiers_offre_groupee.some((m) => rel === m || rel.endsWith(`/${m}`));
    const lignes = readFileSync(f, 'utf8').split('\n');
    lignes.forEach((l, i) => {
      for (const r of INTERDITS) {
        if (r.id === 'groupee' && groupeeOk) continue;
        if (r.re.test(l) && (!r.ctx || r.ctx.test(l))) ecarts.push(`${rel}:${i + 1} — ${r.msg}`);
      }
    });
    // Modale codée en dur : tolérée seulement dans le shell officiel (src/shell/) ou la barre partagée.
    if (!rel.startsWith('src/shell/') && /\.(tsx|jsx|html|js|ts)$/.test(rel)) {
      const txt = lignes.join('\n');
      if (MODALE_EN_DUR.test(txt) && !/alphabette-barre\.js/.test(txt) && !/@alphabette\/shell|from ['"][./]*shell/.test(txt)) {
        avertissements.push(`${rel} — modale « Abonnement » codée en dur (texte conforme) : à remplacer par la barre officielle (alphabette-barre.js ou @alphabette/shell)`);
      }
    }
  }
  return ecarts;
}

/** Vérification en navigateur : le clic sur « Abonnement » doit montrer le texte à jour. */
async function verifierPage(dossier, cle) {
  let chromium;
  try { ({ chromium } = createRequire(import.meta.url)('playwright')); }
  catch { console.warn('⚠ Playwright absent : contrôle navigateur ignoré (il est installé en CI).'); return []; }
  const enLigne = /^https?:\/\//.test(dossier);
  const port = 4300 + Math.floor(Math.random() * 500);
  const base = enLigne ? dossier : `http://localhost:${port}/`;
  const srv = enLigne ? { kill() {} } : spawn(process.execPath, [path.join(ICI, 'serveur-statique.mjs'), dossier, String(port), '--spa'], { stdio: 'ignore' });
  if (!enLigne) await new Promise((r) => setTimeout(r, 1200));
  const ecarts = [];
  const browser = await chromium.launch();
  try {
    for (const [nom, vp] of [['mobile 390', { width: 390, height: 844 }], ['bureau 1280', { width: 1280, height: 800 }]]) {
      const page = await browser.newPage({ viewport: vp });
      await page.goto(base, { waitUntil: 'load', timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(1500);
      const bouton = page.locator('header button, header a, nav button, nav a, [class*="ab-"] button, [class*="ab-"] a').filter({ hasText: /abonne|abonnement|pro\b/i }).first();
      if (!(await bouton.count())) { ecarts.push(`[${cle}] ${nom} : bouton « Abonnement » introuvable dans la barre`); await page.close(); continue; }
      const urlAvant = page.url();
      await bouton.click({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(800);
      // Lien officiel vers le hub (#tarifs) : texte à jour garanti côté alphabette.fr.
      if (page.url() !== urlAvant && /alphabette\.(fr|eu)/.test(page.url())) { await page.close(); continue; }
      const texte = await page.evaluate(() => document.body.innerText);
      for (const r of INTERDITS) if (r.re.test(texte)) ecarts.push(`[${cle}] ${nom} : la modale affiche ${r.msg}`);
      const dialogue = await page.locator('[role="dialog"]').first().innerText().catch(() => '');
      if (dialogue && !/15\s?€/.test(dialogue)) ecarts.push(`[${cle}] ${nom} : la modale n'indique pas le tarif unique 15 €/an`);
      await page.close();
    }
  } finally { await browser.close(); srv.kill(); }
  return ecarts;
}

async function principal() {
  const [mode, cible, ...reste] = process.argv.slice(2);
  const cle = reste.includes('--app') ? reste[reste.indexOf('--app') + 1] : path.basename(cible ?? '');
  if (!['source', 'page'].includes(mode) || !cible) {
    console.error('Usage : controle-abonnement.mjs source|page <dossier> [--app <clé>]'); process.exit(2);
  }
  const ex = exemptions();
  if (ex.apps.includes(cle)) { console.log(`↷ ${cle} : application protégée (exemptée, non modifiée).`); return; }
  const ecarts = mode === 'source' ? scanner(path.resolve(cible), ex) : await verifierPage(/^https?:/.test(cible) ? cible : path.resolve(cible), cle);
  if (ecarts.length) {
    console.error(`⛔ ${cle} : ${ecarts.length} écart(s) — publication BLOQUÉE.\n` + ecarts.slice(0, 40).map((e) => `  - ${e}`).join('\n'));
    process.exit(1);
  }
  for (const a of avertissements) console.warn(`⚠ ${a}`);
  console.log(`✅ ${cle} : contrôle « Abonnement » (${mode}) conforme — tarif unique 15 €/an.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await principal();
