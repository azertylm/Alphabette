/**
 * lidarsol.mjs — la version 3D de l'écosystème (lidarsol.eu et lidarsol.fr).
 *
 * Dernière étape de `bun run build:static`. Rien n'est recopié ni modifié dans les applications :
 *  - lidarsol/monde/   : l'accueil (monde 3D, sept quartiers, recherche) ;
 *  - lidarsol/habit/   : le décor, les volumes et les couleurs posés sur chaque page d'appli ;
 *  - lidarsol/modeles/ : un objet 3D par application ; lidarsol/rendus/ : leurs portraits.
 *
 * Sortie : dist-static/lidarsol/{commun,site}/ + règles d'aiguillage dans les .htaccess existants.
 * Seul le HTML est dupliqué (avec l'habit) ; images, scripts et API viennent de eu/.
 * lidarsol.fr et lidarsol.eu montrent exactement la même chose : toutes les applis, dans leur version à jour.
 * Pages communautaires, paiements, administration : une seule adresse, alphabette.eu (redirection).
 */
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { FORMES } from '../lidarsol/modeles/formes.mjs';
import { pageMentions, pageMonde, PRELUDE } from '../lidarsol/monde/page.mjs';
import { EXCLUES, NOMS, QUARTIERS } from '../lidarsol/monde/quartiers.mjs';
import { rayonPour } from '../lidarsol/monde/plan.mjs';

const racine = process.cwd(), dist = path.join(racine, 'dist-static'), src = path.join(racine, 'lidarsol'), sortie = path.join(dist, 'lidarsol'), commun = path.join(sortie, 'commun');
const lireJson = async (f) => JSON.parse(await readFile(f, 'utf8'));
/** Outils et livres du hub servis en 3D (tout le reste du Laboratoire renvoie vers alphabette.eu). */
const PAGES = ['agora-ia', 'crash-testeur', 'dico-loufoque', 'juste-chiffre', 'la-cle-de-lautre', 'le-cycle-du-caillou-bleu', 'llmoi', 'memo-meninges', 'orbit', 'ou-cest', 'ou-cest-france', 'pepiniere-ia', 'petits-jeux', 'podcasts', 'quiz-extraordinaires', 'quiz-famille', 'quiz-femmes', 'quiz-musique', 'wikicom'];
const FICHIERS = ['info', '50-idees-logiciels-decouverte', 'prompt-magic-studio', '404', 'hors-ligne'];
/** Zones dont l'apparence d'origine EST le contenu (sites des années 90, maquettes) : l'habit n'y touche pas. */
const GARDES = { retrowebplus: '#root > div > *', 'caillou-bleu': '.reader,.livre' };

await rm(sortie, { recursive: true, force: true });
await mkdir(path.join(commun, 'l'), { recursive: true });

// 1. Fichiers communs
await build({ entryPoints: { monde: path.join(src, 'monde/monde.js'), habit: path.join(src, 'habit/habit.js') }, outdir: path.join(commun, 'l'), bundle: true, minify: true, format: 'iife', target: 'es2020' });
for (const [d, f] of [['habit', 'habit.css'], ['monde', 'monde.css']]) await build({ entryPoints: [path.join(src, d, f)], outfile: path.join(commun, 'l', f), minify: true });
const polices = path.join(racine, 'node_modules', '@fontsource-variable');
await cp(path.join(polices, 'unbounded/files/unbounded-latin-wght-normal.woff2'), path.join(commun, 'l/unbounded.woff2'));
await cp(path.join(polices, 'atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2'), path.join(commun, 'l/atkinson.woff2'));
await cp(path.join(src, 'rendus'), path.join(commun, 'r'), { recursive: true, filter: (f) => !f.endsWith('.mjs') });

await writeFile(path.join(commun, 'l', 'app.webmanifest'), JSON.stringify({ id: '/', name: 'LIDARSOL — le monde 3D des outils', short_name: 'LIDARSOL', lang: 'fr', start_url: '/', scope: '/', display: 'standalone', background_color: '#0b0920', theme_color: '#080618', icons: [{ src: '/r/icone.png', sizes: '512x512', type: 'image/png' }] }));

// La double barre officielle, branchée sur ce site (liste des applis, avis au Laboratoire).
let barre = await readFile(path.join(dist, 'assets', 'alphabette-barre.js'), 'utf8');
const remplacer = (avant, apres) => { if (!barre.includes(avant)) throw new Error(`double barre : « ${avant.slice(0, 60)} » introuvable, adapter scripts/lidarsol.mjs`); barre = barre.replaceAll(avant, apres); };
remplacer("var HUB = local ? location.origin : 'https://alphabette.fr';", 'var HUB = location.origin;');
remplacer("href: HUB + '/#tarifs'", "href: 'https://alphabette.fr/#tarifs'");
await writeFile(path.join(commun, 'l', 'alphabette-barre.js'), barre);
const v = createHash('sha256').update(barre); for (const f of await readdir(path.join(src, 'cuits'))) v.update(await readFile(path.join(src, 'cuits', f))); for (const f of ['monde.js', 'habit.js', 'habit.css', 'monde.css']) v.update(await readFile(path.join(commun, 'l', f))); const version = v.digest('hex').slice(0, 10);

// 2. Applications : le registre du Laboratoire fait foi (une nouvelle appli apparaît ici toute seule).
const { apps } = await lireJson(path.join(dist, 'eu', 'api', 'apps.json'));
const cheminDe = (a) => { const u = new URL(a.url, 'https://alphabette.eu'); return /^(www\.)?alphabette\.(eu|fr)$/.test(u.hostname) ? u.pathname.replace(/^\/atelier-jeu-ia\//, '/apps/atelier-jeu-ia/') + u.search : null; };
const servi = (p) => p && (/^\/apps\/[a-z0-9-]+\/$/.test(p) || PAGES.includes(p.split('/')[1]) || FICHIERS.includes(p.slice(1).replace(/\.html$/, '')));
const fiches = apps.filter((a) => !EXCLUES.includes(a.slug) && a.status === 'actif' && a.name && a.url).map((a) => { const p = cheminDe(a); return { slug: a.slug, chemin: servi(p) ? p : null, externe: servi(p) ? null : new URL(a.url, 'https://alphabette.eu').href, nom: NOMS[a.slug] ?? a.name, desc: (a.description || 'Une application de l’écosystème Alphabette.').replaceAll("'", '’'), image: FORMES[a.slug] ? a.slug : 'generique', nouveau: a.badge === 'Nouveau' && Date.now() - Date.parse(a.createdAt) < 45 * 864e5, brut: a }; });
fiches.push({ slug: 'caillou-bleu', chemin: '/le-cycle-du-caillou-bleu/', nom: 'Le Cycle du Caillou Bleu', desc: 'La saga de Valentin Richaud, à lire en ligne tome par tome.', image: 'caillou-bleu' });
const rangees = new Set(QUARTIERS.flatMap((q) => q.applis)), orphelines = fiches.filter((f) => !rangees.has(f.slug));
// La taille d'une île est celle de son modèle cuit : elle ne change pas si une appli manque à l'appel.
const quartiers = [...QUARTIERS.map((q) => ({ ...q, r: rayonPour(q.applis.length) })), ...(orphelines.length ? [{ cle: 'nouveautes', nom: 'Les arrivées', phrase: 'Les derniers outils du Laboratoire et des créateurs invités.', r: 4.1, applis: orphelines.map((f) => f.slug) }] : [])]
  .map((q) => ({ ...q, applis: q.applis.map((s) => fiches.find((f) => f.slug === s)).filter(Boolean).map((f) => ({ ...f, url: f.externe ?? f.chemin })) })).filter((q) => q.applis.length);

// Objets et îles : déjà cuits (lidarsol/cuits/, voir lidarsol/modeles/cuire.mjs), on ne fait que les copier.
await cp(path.join(src, 'cuits'), path.join(commun, 'm'), { recursive: true });
let octets = 0; for (const f of await readdir(path.join(commun, 'm'))) octets += (await stat(path.join(commun, 'm', f))).size;

// 3. L'habit posé sur une page HTML
const parChemin = new Map(fiches.filter((f) => f.chemin).map((f) => [f.chemin, f]));
function habiller(html, chemin, fiche) {
  const image = fiche?.image ?? 'generique', garde = GARDES[image] ?? '';
  html = html.replaceAll('https://alphabette.fr/assets/', '/assets/').replaceAll('https://www.alphabette.fr/assets/', '/assets/').replace(/<script[^>]*src="[^"]*sentinelle\.js"[^>]*><\/script>/g, '');
  const attr = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const ajout = `${PRELUDE}<link rel="stylesheet" href="/l/habit.css?v=${version}"><script defer src="/l/habit.js?v=${version}" data-ls-cle="${image}" data-ls-nom="${attr(fiche?.nom ?? 'LIDARSOL')}"${garde ? ` data-ls-garde="${attr(garde)}"` : ''}></script>${/rel="canonical"/.test(html) ? '' : `<link rel="canonical" href="https://alphabette.eu${chemin}">`}`;
  return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + ajout) : ajout + html;
}
async function htmls(dossier, base = '') { const l = []; for (const e of await readdir(dossier, { withFileTypes: true }).catch(() => [])) { if (e.isDirectory()) { if (!/^(assets|node_modules|beta)$/.test(e.name)) l.push(...await htmls(path.join(dossier, e.name), `${base}${e.name}/`)); } else if (e.name.endsWith('.html')) l.push(base + e.name); } return l; }
async function habillerDossier(de, vers, chemin) { for (const f of await htmls(de)) { const c = `${chemin}${f.replace(/index\.html$/, '')}`, fiche = parChemin.get(c) ?? parChemin.get(chemin) ?? [...parChemin].find(([p]) => c.startsWith(p))?.[1]; await mkdir(path.dirname(path.join(vers, f)), { recursive: true }); await writeFile(path.join(vers, f), habiller(await readFile(path.join(de, f), 'utf8'), c, fiche)); } }

const eu = path.join(sortie, 'site');
const clesApps = (await readdir(path.join(dist, 'eu', 'apps'), { withFileTypes: true })).filter((d) => d.isDirectory() && existsSync(path.join(dist, 'eu', 'apps', d.name, 'index.html'))).map((d) => d.name);
for (const c of clesApps) await habillerDossier(path.join(dist, 'eu', 'apps', c), path.join(eu, 'apps', c), `/apps/${c}/`);
for (const p of PAGES) await habillerDossier(path.join(dist, 'eu', p), path.join(eu, p), `/${p}/`);
for (const f of FICHIERS) if (existsSync(path.join(dist, 'eu', `${f}.html`))) await writeFile(path.join(eu, `${f}.html`), habiller(await readFile(path.join(dist, 'eu', `${f}.html`), 'utf8'), `/${f}.html`, parChemin.get(`/${f}.html`)));

// 4. Accueil, mentions, liste des applis, référencement
await mkdir(path.join(eu, 'mentions'), { recursive: true }); await mkdir(path.join(eu, 'api'), { recursive: true });
await writeFile(path.join(eu, 'index.html'), pageMonde({ quartiers, hote: 'lidarsol.fr', v: version }));
await writeFile(path.join(eu, 'mentions', 'index.html'), pageMentions({ hote: 'lidarsol.fr', v: version }));
for (const t of ['fr', 'eu']) {
  await writeFile(path.join(eu, 'api', `apps-${t}.json`), JSON.stringify({ apps: quartiers.flatMap((q) => q.applis).filter((a) => a.brut).map((a) => ({ ...a.brut, name: a.nom, url: new URL(a.url, `https://lidarsol.${t}`).href, groupe: undefined })) }) + '\n');
  await writeFile(path.join(eu, `robots-${t}.txt`), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://lidarsol.fr/sitemap.xml\n`);
}
await writeFile(path.join(eu, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://lidarsol.fr/</loc></url>\n</urlset>\n`);

// 5. Aiguillage (Apache)
const hote = (t) => `  RewriteCond %{HTTP_HOST} ^lidarsol\\.${t}$ [NC]\n`;
const alt = (l) => l.map((x) => x.replace(/[.]/g, '\\.')).join('|');
const site = (t, cles, pages) => {
  const c = hote(t), d = 'lidarsol/site';
  return `  # --- lidarsol.${t}
${c}  RewriteRule ^$ ${d}/index.html [L]
${c}  RewriteRule ^robots\\.txt$ ${d}/robots-${t}.txt [L]
${c}  RewriteRule ^sitemap\\.xml$ ${d}/sitemap.xml [L]
${c}  RewriteRule ^mentions/?$ ${d}/mentions/index.html [L]
${c}  RewriteRule ^api/apps(\\.json)?/?$ ${d}/api/apps-${t}.json [L]
${c}  RewriteRule ^(l|m|r)/([A-Za-z0-9._-]+)$ lidarsol/commun/$1/$2 [L]
${c}  RewriteRule ^assets/alphabette-barre\\.js$ lidarsol/commun/l/alphabette-barre.js [L]
${c}  RewriteRule ^(apps/(${alt(cles)})|${alt(pages)})$ /$1/ [R=301,L]
${c}  RewriteRule ^apps/(${alt(cles)})/((?:[^/]+/)*?)(?:index\\.html)?$ ${d}/apps/$1/$2index.html [L]
${c}  RewriteRule ^(${alt(pages)})/((?:[^/]+/)*?)(?:index\\.html)?$ ${d}/$1/$2index.html [L]
${c}  RewriteRule ^((${alt(pages)})/.+\\.html)$ ${d}/$1 [L]
`;
};
const COMMUNAUTE = 'admin[^/]*|createurs?|creations|pass|merci|mes-revenus|soumettre|proposer|embarquement|rejoindre|rejoindre-createurs|c|go|essai|invite|decouvrir|atelier|transfert|passeport|sso|inscription|partager|ouvrir|kit-terrain|idees|kits|aidant|evolutions|roadmap|credits|bounties|contribuer|honneur|reseau|prochaine-appli|ameliorations|au-hasard|en-direct|badge|presse|confiance|outils|promo|base|mentions-legales|confidentialite|cookies|conditions-de-vente|cgu|charte-createurs';
const bloc = `  # >>> LIDARSOL (généré par scripts/lidarsol.mjs) : même dossier OVH, version 3D de l'écosystème
  RewriteCond %{HTTP_HOST} ^www\\.lidarsol\\.(fr|eu)$ [NC]
  RewriteRule ^(.*)$ https://lidarsol.%1/$1 [R=301,L]
  RewriteCond %{HTTP_HOST} !lidarsol\\. [NC]
  RewriteRule ^lidarsol/ https://lidarsol.fr/ [R=302,L]
  # Déjà aiguillé : on sert
  RewriteCond %{HTTP_HOST} ^lidarsol\\.(fr|eu)$ [NC]
  RewriteRule ^(lidarsol|eu)/ - [L]
${['fr', 'eu'].map((t) => `${site(t, clesApps, PAGES)}${hote(t)}  RewriteRule ^(${alt(FICHIERS)})\\.html$ lidarsol/site/$1.html [L]\n`).join('')}  # Communauté, paiements, pages légales et administration : une seule adresse
  RewriteCond %{HTTP_HOST} ^lidarsol\\.(fr|eu)$ [NC]
  RewriteRule ^((${COMMUNAUTE})(/.*)?)$ https://alphabette.eu/$1 [R=302,L]
  # Images, scripts et API : ceux du Laboratoire
  RewriteCond %{HTTP_HOST} ^lidarsol\\.(fr|eu)$ [NC]
  RewriteRule ^api/(ai/config|health|admin/session)/?$ eu/api/$1.json [L]
  RewriteCond %{HTTP_HOST} ^lidarsol\\.(fr|eu)$ [NC]
  RewriteRule ^(.+)$ eu/$1 [L]
  # <<< LIDARSOL
`;
const poser = async (f, repere, texte, avant) => { let h = await readFile(f, 'utf8'); h = h.replace(/ {2}# >>> LIDARSOL[\s\S]*?# <<< LIDARSOL\n/g, ''); if (!h.includes(repere)) throw new Error(`${f} : repère introuvable`); h = h.replace(repere, avant ? texte + repere : texte); await writeFile(f, h); };
await poser(path.join(dist, '.htaccess'), '  # Anciennes pages légales : renvoi vers les pages à jour\n', bloc + '\n', true);
{ const f = path.join(dist, '.htaccess'); let h = await readFile(f, 'utf8'); if (!h.includes('# LIDARSOL : compression')) h += `# LIDARSOL : compression et cache des fichiers 3D\nAddType application/octet-stream .bin\n<IfModule mod_deflate.c>\n  AddOutputFilterByType DEFLATE application/octet-stream text/javascript application/javascript text/css application/json\n</IfModule>\n`; await writeFile(f, h); }
{ const f = path.join(dist, 'eu', '.htaccess'), h = await readFile(f, 'utf8'), a = '  RewriteCond %{HTTP_HOST} !^(www\\.)?alphabette\\.eu$ [NC]\n'; const b = '  RewriteCond %{HTTP_HOST} !^((www\\.)?alphabette\\.eu|lidarsol\\.(fr|eu))$ [NC]\n'; if (!h.includes(b)) { if (!h.includes(a)) throw new Error('eu/.htaccess : garde introuvable'); await writeFile(f, h.replace(a, b)); } }
console.log(`LIDARSOL 3D : ${fiches.length} applis, ${clesApps.length} pages d'applis et ${PAGES.length} outils habillés, objets ${Math.round(octets / 1024)} Ko, version ${version}`);
