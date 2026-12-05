#!/usr/bin/env node
/**
 * Allège les couvertures et héberge les polices sur place (idempotent).
 *  - public/covers/*.jpg|png > 200 Ko : variante .webp (800 px, ≤ 90 Ko) + original réduit (1200 px, ≤ 200 Ko, liens externes préservés).
 *  - data/apps-registry.json : les couvertures pointent vers la variante .webp.
 *  - Google Fonts : fichiers .woff2 (latin, latin-ext) copiés dans public/assets/fonts/, balises remplacées.
 * sharp : celui du projet, sinon SHARP_PATH=<dossier du paquet>.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharp = require(process.env.SHARP_PATH || 'sharp');
const dossier = 'public/covers';
const KO = 1024;

async function viser(entree, largeur, max, format) {
  let sortie;
  for (const q of [80, 72, 64, 56, 48, 40]) {
    sortie = await sharp(entree).rotate().resize({ width: largeur, withoutEnlargement: true })[format]({ quality: q, ...(format === 'jpeg' ? { mozjpeg: true } : {}) }).toBuffer();
    if (sortie.length <= max) break;
  }
  return sortie;
}

const variantes = new Map();
for (const f of fs.readdirSync(dossier)) {
  if (!/\.(jpe?g|png)$/i.test(f)) continue;
  const chemin = path.join(dossier, f);
  const webp = f.replace(/\.[^.]+$/, '.webp');
  if (fs.statSync(chemin).size <= 100 * KO || fs.existsSync(path.join(dossier, webp))) continue;
  const original = fs.readFileSync(chemin);
  fs.writeFileSync(path.join(dossier, webp), await viser(original, 800, 60 * KO, 'webp'));
  const format = /\.png$/i.test(f) ? 'png' : 'jpeg';
  fs.writeFileSync(chemin, await viser(original, format === 'png' ? 800 : 1200, 200 * KO, format));
  variantes.set(f, webp);
}
const reg = 'data/apps-registry.json';
let texte = fs.readFileSync(reg, 'utf8');
for (const [f, webp] of variantes) for (const enc of [encodeURIComponent, encodeURI, (x) => x]) texte = texte.split(`"/covers/${enc(f)}"`).join(`"/covers/${enc(webp)}"`);
fs.writeFileSync(reg, texte);

const banniere = 'public/assets/alphabette-banniere.webp';
if (fs.statSync(banniere).size > 110 * KO) fs.writeFileSync(banniere, await viser(fs.readFileSync(banniere), 1200, 100 * KO, 'webp'));

const AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const PAGES = ['index.html', 'public/info.html', 'public/orbit/index.html', 'public/prompt-magic-studio.html'];
fs.mkdirSync('public/assets/fonts', { recursive: true });
for (const page of PAGES) {
  let html = fs.readFileSync(page, 'utf8');
  const lien = html.match(/<link[^>]+href="(https:\/\/fonts\.googleapis\.com\/css2[^"]+)"[^>]*>/);
  if (!lien) continue;
  const nom = path.basename(page, '.html') === 'index' ? (page === 'index.html' ? 'hub' : 'orbit') : path.basename(page, '.html');
  const css = await (await fetch(lien[1].replace(/&amp;/g, '&'), { headers: { 'User-Agent': AGENT } })).text();
  const blocs = [...css.matchAll(/\/\* (latin|latin-ext) \*\/\s*(@font-face \{[\s\S]*?\})/g)];
  if (!blocs.length) throw new Error('aucune police pour ' + page);
  let feuille = '/* Polices hébergées sur place (licence SIL OFL), aucune requête vers un tiers. */\n';
  for (const [, jeu, bloc] of blocs) {
    const url = bloc.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2)\)/)[1];
    const famille = bloc.match(/font-family: '([^']+)'/)[1].toLowerCase().replace(/ /g, '-');
    const fichier = `${famille}-${jeu}-${path.basename(url, '.woff2').slice(-10).replace(/[^A-Za-z0-9]/g, '')}.woff2`;
    const cible = `public/assets/fonts/${fichier}`;
    if (!fs.existsSync(cible)) fs.writeFileSync(cible, Buffer.from(await (await fetch(url)).arrayBuffer()));
    feuille += bloc.replace(url, `/assets/fonts/${fichier}`) + '\n';
  }
  fs.writeFileSync(`public/assets/fonts/${nom}.css`, feuille);
  html = html.replace(/[ \t]*<link[^>]+href="https:\/\/fonts\.(googleapis|gstatic)\.com"[^>]*>\r?\n/g, '');
  html = html.replace(lien[0], `<link rel="stylesheet" href="/assets/fonts/${nom}.css" />`);
  fs.writeFileSync(page, html);
}
console.log(JSON.stringify({ couvertures: variantes.size, polices: fs.readdirSync('public/assets/fonts').length, banniereKo: Math.round(fs.statSync(banniere).size / KO) }));
