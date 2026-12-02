/**
 * scripts/generer-visibilite.mjs - Kit « Visibilité & Partage » d'Alphabette (zéro appel externe, zéro tracking).
 *
 *   node scripts/generer-visibilite.mjs [--sans-png] [--seulement <id>]
 *
 * Pour le hub et chacune de MES applications actives du registre (data/apps-registry.json) :
 *   1. une carte d'aperçu 1200x630 (parchemin / sépia épuré : nom, promesse en 1 phrase, mention alphabette.eu ou .fr)
 *      -> public/og/<id>.png (PNG, lu par WhatsApp / Facebook / LinkedIn ; scripts/labo/seo.mjs l'utilise en og:image) ;
 *   2. un manifeste data/labo/visibilite.json : titre, description, adresses canoniques, image, et deux textes prêts à
 *      copier-coller (WhatsApp/Facebook, LinkedIn). Les rapports du jeudi, /promouvoir et /cafe-lundi s'en servent.
 *
 * Le référencement du hub (title, canonical, Open Graph, robots.txt, sitemap.xml) est déjà produit par
 * scripts/build-static.mjs ; le pré-rendu des applis certifiées par scripts/labo/seo.mjs : ce script ne les remplace pas, il
 * leur fournit la carte et les textes.
 *
 * Sont ignorées : les applis de créateurs tiers (jamais dans le registre ici) et les applis en pause sanctuarisées
 * (CLAUDE.md : Lidarsol, Osolar, ProxiLien, Info Perso). Le dossier vitrine/ n'est jamais modifié.
 * Le PNG est produit avec Playwright s'il est disponible (sinon seul le manifeste est mis à jour et les cartes existantes sont conservées).
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const lireJson = (p, d) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return d; } };
const SANCTUAIRES = new Set(['lidarsol', 'osolar', 'proxilien', 'infos-perso', 'info', 'infosperso']);
const args = process.argv.slice(2);
const sansPng = args.includes('--sans-png');
const seulement = args.includes('--seulement') ? args[args.indexOf('--seulement') + 1] : null;

const registre = lireJson('data/apps-registry.json', { apps: [] });
const sources = lireJson('data/apps-sources.json', { apps: {} }).apps ?? {};
const echapper = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nomLisible = (n) => (n === n.toUpperCase() && n.length > 3 ? n.charAt(0) + n.slice(1).toLowerCase() : n);

/** Coupe un texte en lignes de `max` caractères au plus (sans couper les mots). */
function lignes(texte, max, maxLignes) {
  const out = [];
  let cour = '';
  for (const mot of String(texte).split(/\s+/).filter(Boolean)) {
    if ((cour + ' ' + mot).trim().length > max && cour) { out.push(cour); cour = mot; } else cour = (cour + ' ' + mot).trim();
  }
  if (cour) out.push(cour);
  if (out.length > maxLignes) { out.length = maxLignes; out[maxLignes - 1] = out[maxLignes - 1].replace(/[\s.,;:!?]*$/, '') + '…'; }
  return out;
}

/** Adresses d'une appli : Laboratoire (.eu) et, si elle est en vitrine, .fr. */
function adresses(app) {
  let u;
  try { u = new URL(app.url); } catch { return { eu: 'https://alphabette.eu/', fr: null }; }
  const hote = u.hostname.replace(/^www\./, '');
  const cle = hote.endsWith('.alphabette.fr') ? hote.replace('.alphabette.fr', '') : null;
  const enVitrine = Boolean(app.vitrine) || Boolean(cle && sources[cle]?.vitrine);
  if (cle) return { eu: `https://alphabette.eu/apps/${cle}/`, fr: enVitrine ? `https://${hote}/` : null };
  if (hote === 'alphabette.fr') return { eu: `https://alphabette.eu${u.pathname}`, fr: enVitrine ? app.url : null };
  return { eu: 'https://alphabette.eu/', fr: null };
}

function carteSvg({ nom, promesse, site }) {
  const titre = lignes(nom, 22, 2);
  const texte = lignes(promesse, 52, 3);
  const yTitre = titre.length === 1 ? 250 : 215;
  const yTexte = yTitre + titre.length * 84 + 20;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#f1e7cf"/>
  <rect x="28" y="28" width="1144" height="574" rx="18" fill="none" stroke="#8a6d3b" stroke-width="3"/>
  <text x="80" y="108" font-family="Georgia, 'Times New Roman', serif" font-size="30" letter-spacing="6" fill="#6b4f24">ALPHABETTE</text>
  ${titre.map((l, i) => `<text x="80" y="${yTitre + i * 84}" font-family="Georgia, 'Times New Roman', serif" font-size="76" font-weight="700" fill="#2e1f0c">${echapper(l)}</text>`).join('\n  ')}
  ${texte.map((l, i) => `<text x="80" y="${yTexte + i * 50}" font-family="Georgia, 'Times New Roman', serif" font-size="38" fill="#3b2a14">${echapper(l)}</text>`).join('\n  ')}
  <line x1="80" y1="520" x2="1120" y2="520" stroke="#b79f6e" stroke-width="2"/>
  <text x="80" y="570" font-family="Georgia, 'Times New Roman', serif" font-size="34" fill="#4a3516">${echapper(site)}</text>
  <text x="1120" y="570" text-anchor="end" font-family="Georgia, 'Times New Roman', serif" font-size="28" fill="#6b4f24">Gratuit · sans pub · sans pistage</text>
</svg>`;
}

const messages = (nom, promesse, lien) => ({
  texte_whatsapp: `Bonjour ! Je viens de découvrir « ${nom} » sur Alphabette.\n${promesse}\nC'est gratuit, sans publicité et sans compte à créer.\nÀ essayer ici : ${lien}`,
  texte_linkedin: `Nouveau chez Alphabette : « ${nom} ».\n${promesse}\nConçu pour être simple et lisible par tous (accessibilité renforcée, aucun pistage, vos données restent sur votre appareil).\nOuvert au test et aux retours : ${lien}\n#Alphabette #NumériqueResponsable`,
});

// Liste des cartes à produire : le hub + mes applis actives du registre.
const hub = { id: 'alphabette', name: 'Alphabette', description: "Des applications simples, gratuites et sans publicité, pensées pour tout le monde.", url: 'https://alphabette.fr/' };
const apps = [hub, ...registre.apps.filter((a) => a.status === 'actif' && !SANCTUAIRES.has(a.id) && a.url)]
  .filter((a) => !seulement || a.id === seulement);

mkdirSync('public/og', { recursive: true });
mkdirSync('data/labo', { recursive: true });

const manifeste = lireJson('data/labo/visibilite.json', { apps: {} });
const fiches = {};
for (const a of apps) {
  const nom = nomLisible(a.name);
  const promesse = (a.description || `${nom}, une application Alphabette.`).replace(/\s+/g, ' ').trim();
  const { eu, fr } = a.id === 'alphabette' ? { eu: 'https://alphabette.eu/', fr: 'https://alphabette.fr/' } : adresses(a);
  const site = fr ? 'alphabette.fr' : 'alphabette.eu';
  fiches[a.id] = {
    titre: `${nom} - Alphabette`,
    description: promesse.slice(0, 200),
    url_eu: eu,
    url_fr: fr,
    canonique: fr ?? eu,
    image: `/og/${a.id}.png`,
    ...messages(nom, promesse.slice(0, 160), fr ?? eu),
    svg: carteSvg({ nom, promesse, site }),
  };
}

// PNG via Playwright (facultatif).
let png = 0;
if (!sansPng) {
  let chromium = null;
  try { ({ chromium } = await import('playwright')); } catch {
    try { ({ chromium } = createRequire(path.join(process.env.PW_DIR || path.join(os.homedir(), '.alphabette-agent', 'gen'), 'x.js'))('playwright')); } catch { /* absent */ }
  }
  if (chromium) {
    const navigateur = await chromium.launch({ headless: true });
    const page = await navigateur.newPage({ viewport: { width: 1200, height: 630 } });
    for (const [id, f] of Object.entries(fiches)) {
      await page.setContent(`<html><body style="margin:0">${f.svg}</body></html>`);
      await page.screenshot({ path: `public/og/${id}.png`, clip: { x: 0, y: 0, width: 1200, height: 630 } });
      png++;
    }
    await navigateur.close();
  } else {
    console.warn('Playwright introuvable : cartes PNG non régénérées (le manifeste est quand même mis à jour).');
  }
}

for (const [id, f] of Object.entries(fiches)) {
  const { svg, ...sansSvg } = f;
  manifeste.apps[id] = { ...sansSvg, carte_presente: existsSync(`public/og/${id}.png`) };
}
manifeste.genere_le = new Date().toISOString();
manifeste._aide = 'Généré par scripts/generer-visibilite.mjs : cartes de partage (public/og/) et textes prêts à publier. Ne pas éditer à la main.';
writeFileSync('data/labo/visibilite.json', JSON.stringify(manifeste, null, 2) + '\n');
console.log(`Visibilité : ${Object.keys(fiches).length} fiche(s), ${png} carte(s) PNG produite(s) -> public/og/ et data/labo/visibilite.json`);
