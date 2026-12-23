/**
 * lidarsol.mjs — la version 3D de l'écosystème (lidarsol.eu et lidarsol.fr).
 *
 * Dernière étape de `bun run build:static`. Rien n'est recopié ni modifié dans les applications :
 *  - lidarsol/monde/   : l'accueil (monde 3D, sept quartiers, recherche) ;
 *  - lidarsol/habit/   : le décor, les volumes et les couleurs posés sur chaque page d'appli ;
 *  - lidarsol/modeles/ : un objet 3D par application ; lidarsol/rendus/ : leurs portraits.
 *
 * Sortie : dist-static/lidarsol/{commun,eu,fr}/ + règles d'aiguillage dans les .htaccess existants.
 * Seul le HTML est dupliqué (avec l'habit) ; images, scripts et API viennent de eu/ (et de apps/ pour la vitrine).
 * lidarsol.eu = toutes les applis ; lidarsol.fr = versions figées de la vitrine, le reste s'ouvre sur lidarsol.eu.
 * Pages communautaires, paiements, administration : une seule adresse, alphabette.eu (redirection).
 */
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { cuireTout } from '../lidarsol/modeles/cuire.mjs';
import { FORMES } from '../lidarsol/modeles/formes.mjs';
import { pageMentions, pageMonde, PRELUDE } from '../lidarsol/monde/page.mjs';
import { NOMS, QUARTIERS } from '../lidarsol/monde/quartiers.mjs';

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
const v = createHash('sha256').update(barre); for (const f of ['monde.js', 'habit.js', 'habit.css', 'monde.css']) v.update(await readFile(path.join(commun, 'l', f))); const version = v.digest('hex').slice(0, 10);

// 2. Applications : le registre du Laboratoire fait foi (une nouvelle appli apparaît ici toute seule).
const { apps } = await lireJson(path.join(dist, 'eu', 'api', 'apps.json'));
const { apps: vitrine } = await lireJson(path.join(dist, 'api', 'apps.json'));
const enVitrine = new Set(vitrine.map((a) => a.slug));
const cheminDe = (a) => { const u = new URL(a.url, 'https://alphabette.eu'); return /^(www\.)?alphabette\.(eu|fr)$/.test(u.hostname) ? u.pathname + u.search : null; };
const servi = (p) => p && (/^\/apps\/[a-z0-9-]+\/$/.test(p) || PAGES.includes(p.split('/')[1]) || FICHIERS.includes(p.slice(1).replace(/\.html$/, '')));
const fiches = apps.filter((a) => a.status === 'actif' && a.name && a.url).map((a) => { const p = cheminDe(a); return { slug: a.slug, chemin: servi(p) ? p : null, externe: servi(p) ? null : new URL(a.url, 'https://alphabette.eu').href, nom: NOMS[a.slug] ?? a.name, desc: (a.description || 'Une application de l’écosystème Alphabette.').replaceAll("'", '’'), image: FORMES[a.slug] ? a.slug : 'generique', nouveau: a.badge === 'Nouveau' && Date.now() - Date.parse(a.createdAt) < 45 * 864e5, brut: a }; });
fiches.push({ slug: 'caillou-bleu', chemin: '/le-cycle-du-caillou-bleu/', nom: 'Le Cycle du Caillou Bleu', desc: 'La saga de Valentin Richaud, à lire en ligne tome par tome.', image: 'caillou-bleu' });
const rangees = new Set(QUARTIERS.flatMap((q) => q.applis)), orphelines = fiches.filter((f) => !rangees.has(f.slug));
const quartiersDe = (hote) => [...QUARTIERS, ...(orphelines.length ? [{ cle: 'nouveautes', nom: 'Les arrivées', phrase: 'Les derniers outils du Laboratoire et des créateurs invités.', applis: orphelines.map((f) => f.slug) }] : [])]
  .map((q) => ({ ...q, applis: q.applis.map((s) => fiches.find((f) => f.slug === s)).filter(Boolean).map((f) => { const labo = hote.endsWith('.fr') && f.chemin && !enVitrine.has(f.slug); return { ...f, labo, url: f.externe ?? (labo ? `https://lidarsol.eu${f.chemin}` : f.chemin) }; }) })).filter((q) => q.applis.length);

const octets = await cuireTout(path.join(commun, 'm'), []);
const decorsManquants = quartiersDe('lidarsol.eu').length - 7;
for (let i = 0; i < decorsManquants; i++) await cp(path.join(commun, 'm', 'q6.bin'), path.join(commun, 'm', `q${7 + i}.bin`));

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

const eu = path.join(sortie, 'eu'), fr = path.join(sortie, 'fr');
const clesApps = (await readdir(path.join(dist, 'eu', 'apps'), { withFileTypes: true })).filter((d) => d.isDirectory() && existsSync(path.join(dist, 'eu', 'apps', d.name, 'index.html'))).map((d) => d.name);
for (const c of clesApps) await habillerDossier(path.join(dist, 'eu', 'apps', c), path.join(eu, 'apps', c), `/apps/${c}/`);
for (const p of PAGES) await habillerDossier(path.join(dist, 'eu', p), path.join(eu, p), `/${p}/`);
for (const f of FICHIERS) if (existsSync(path.join(dist, 'eu', `${f}.html`))) await writeFile(path.join(eu, `${f}.html`), habiller(await readFile(path.join(dist, 'eu', `${f}.html`), 'utf8'), `/${f}.html`, parChemin.get(`/${f}.html`)));
// Vitrine figée (.fr)
const vitApps = fiches.filter((f) => enVitrine.has(f.slug) && f.chemin?.startsWith('/apps/')).map((f) => f.chemin.split('/')[2]), vitPages = fiches.filter((f) => enVitrine.has(f.slug) && f.chemin && !f.chemin.startsWith('/apps/')).map((f) => f.chemin.split('/')[1]);
for (const c of vitApps) await habillerDossier(path.join(dist, 'apps', c), path.join(fr, 'apps', c), `/apps/${c}/`);
for (const p of vitPages) await habillerDossier(path.join(dist, p), path.join(fr, p), `/${p}/`);

// 4. Accueil, mentions, liste des applis, référencement
for (const [dossier, hote] of [[eu, 'lidarsol.eu'], [fr, 'lidarsol.fr']]) {
  const quartiers = quartiersDe(hote);
  await mkdir(path.join(dossier, 'mentions'), { recursive: true }); await mkdir(path.join(dossier, 'api'), { recursive: true });
  await writeFile(path.join(dossier, 'index.html'), pageMonde({ quartiers, hote, v: version }).replace(/<link rel="canonical"[^>]*>/, '<link rel="canonical" href="https://lidarsol.fr/">'));
  await writeFile(path.join(dossier, 'mentions', 'index.html'), pageMentions({ hote, v: version }));
  await writeFile(path.join(dossier, 'api', 'apps.json'), JSON.stringify({ apps: quartiers.flatMap((q) => q.applis).filter((a) => a.brut).map((a) => ({ ...a.brut, name: a.nom, url: new URL(a.url, `https://${hote}`).href, groupe: undefined })) }) + '\n');
  await writeFile(path.join(dossier, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://${hote}/sitemap.xml\n`);
  await writeFile(path.join(dossier, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://${hote}/</loc></url>\n</urlset>\n`);
}

// 5. Aiguillage (Apache)
const hote = (t) => `  RewriteCond %{HTTP_HOST} ^lidarsol\\.${t}$ [NC]\n`;
const alt = (l) => l.map((x) => x.replace(/[.]/g, '\\.')).join('|');
const site = (t, cles, pages) => {
  const c = hote(t), d = `lidarsol/${t}`;
  return `  # --- lidarsol.${t}
${c}  RewriteRule ^$ ${d}/index.html [L]
${c}  RewriteRule ^(robots\\.txt|sitemap\\.xml)$ ${d}/$1 [L]
${c}  RewriteRule ^mentions/?$ ${d}/mentions/index.html [L]
${c}  RewriteRule ^api/apps(\\.json)?/?$ ${d}/api/apps.json [L]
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
${site('eu', clesApps, PAGES)}${hote('eu')}  RewriteRule ^(${alt(FICHIERS)})\\.html$ lidarsol/eu/$1.html [L]
${site('fr', vitApps, vitPages)}${hote('fr')}  RewriteRule ^(404|hors-ligne)\\.html$ lidarsol/eu/$1.html [L]
${hote('fr')}  RewriteRule ^(apps/(${alt(vitApps)})/.*|(${alt(vitPages)})/.*)$ $1 [L]
${hote('fr')}  RewriteRule ^(apps/.*|(${alt([...PAGES, ...FICHIERS.slice(0, 3)])})(\\.html|/.*)?)$ https://lidarsol.eu/$1 [R=302,L]
  # Communauté, paiements, pages légales et administration : une seule adresse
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
