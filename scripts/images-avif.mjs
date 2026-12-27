#!/usr/bin/env node
/**
 * Variantes AVIF des images de l'accueil : mêmes images, deux à quatre fois plus légères. Les originaux ne changent jamais.
 *
 *   SHARP_PATH=<dossier de sharp> node scripts/images-avif.mjs     (re)crée les variantes manquantes ou périmées
 *   node scripts/images-avif.mjs --liste                           sans sharp : ne garde dans la liste que les variantes à jour (lancé par `bun run build`)
 *
 * public/avif/<nom>-<largeur>.avif + src/data/images-avif.json (adresse du .webp → nom, largeurs, empreinte du .webp).
 * Couverture remplacée depuis : l'empreinte ne correspond plus, elle sort de la liste et le visiteur reçoit la nouvelle image .webp.
 * Octet : planches public/assets/img/octet-*.avif, empreintes contrôlées par tests/covers/test_images_avif.mjs.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const racine = process.env.ALPHABETTE_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LISTE = path.join(racine, 'src/data/images-avif.json');
const SORTIE = path.join(racine, 'public/avif');
const LARGEURS = [480, 640, 800];
const BANNIERE = '/assets/alphabette-banniere.webp';
const OCTET = ['octet-core', 'octet-extras-1', 'octet-extras-2'].map((n) => `/assets/img/${n}.webp`);

const local = (adresse) => path.join(racine, 'public', decodeURIComponent(adresse));
const empreinte = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 16);
const fichiers = (nom, largeurs) => largeurs.map((l) => path.join(SORTIE, `${nom}-${l}.avif`));
const ancien = fs.existsSync(LISTE) ? JSON.parse(fs.readFileSync(LISTE, 'utf8')) : { images: {}, octet: {} };
const aJour = (adresse) => { const v = ancien.images[adresse]; return v && fs.existsSync(local(adresse)) && v.empreinte === empreinte(local(adresse)) && fichiers(v.nom, v.largeurs).every((f) => fs.existsSync(f)); };
const ecrire = (d) => {
  const texte = JSON.stringify({ images: Object.fromEntries(Object.entries(d.images).sort(([a], [b]) => (a < b ? -1 : 1))), octet: d.octet }, null, 2) + '\n';
  if (!fs.existsSync(LISTE) || fs.readFileSync(LISTE, 'utf8') !== texte) fs.writeFileSync(LISTE, texte);
};

if (process.argv.includes('--liste')) {
  const images = Object.fromEntries(Object.entries(ancien.images).filter(([a]) => aJour(a)));
  const retirees = Object.keys(ancien.images).length - Object.keys(images).length;
  ecrire({ images, octet: ancien.octet });
  console.log(`images AVIF : ${Object.keys(images).length} à jour${retirees ? `, ${retirees} périmée(s) retirée(s) de la liste (relancer scripts/images-avif.mjs)` : ''}`);
} else {
  const sharp = createRequire(import.meta.url)(process.env.SHARP_PATH || 'sharp');
  fs.mkdirSync(SORTIE, { recursive: true });
  const registre = JSON.parse(fs.readFileSync(path.join(racine, 'data/apps-registry.json'), 'utf8'));
  const adresses = [...new Set(registre.apps.filter((a) => a.status === 'actif' && /^\/covers\/.+\.webp$/i.test(a.cover || '')).map((a) => a.cover)), BANNIERE];
  const images = {};
  for (const adresse of adresses) {
    if (aJour(adresse)) { images[adresse] = ancien.images[adresse]; continue; }
    const source = local(adresse);
    const nom = path.basename(source, '.webp').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/gi, 'oe').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const { width } = await sharp(source).metadata();
    const largeurs = [...LARGEURS, ...(adresse === BANNIERE ? [1200] : [])].filter((l) => l <= width);
    for (const l of largeurs) await sharp(source).resize({ width: l }).avif({ quality: 50, effort: 6 }).toFile(path.join(SORTIE, `${nom}-${l}.avif`));
    images[adresse] = { nom, largeurs, empreinte: empreinte(source) };
  }
  const octet = {};
  for (const adresse of OCTET) {
    const source = local(adresse), sortie = source.replace(/\.webp$/, '.avif');
    octet[adresse] = empreinte(source);
    if (ancien.octet[adresse] !== octet[adresse] || !fs.existsSync(sortie)) await sharp(source).avif({ quality: 55, effort: 7, chromaSubsampling: '4:4:4' }).toFile(sortie);
  }
  ecrire({ images, octet });
  const ko = (l) => Math.round(l.reduce((t, f) => t + fs.statSync(f).size, 0) / 1024);
  console.log(`${adresses.length} images : ${ko(adresses.map(local))} Ko en WebP, ${ko(Object.values(images).map((v) => path.join(SORTIE, `${v.nom}-${v.largeurs.at(-1)}.avif`)))} Ko en AVIF ; Octet : ${ko(OCTET.map(local))} → ${ko(OCTET.map((a) => local(a).replace(/\.webp$/, '.avif')))} Ko`);
}
