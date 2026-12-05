#!/usr/bin/env node
/**
 * QA déterministe des accueils alphabette.fr (dist-static/) et alphabette.eu (dist-static/eu/).
 * Usage : node scripts/qa-alphabette.mjs [--json <fichier>]   (construire le site avant)
 * Playwright : celui du projet, sinon PLAYWRIGHT_PATH=<dossier du paquet playwright>.
 * Le serveur local imite le .htaccess généré (route monopage, ErrorDocument). Les requêtes externes sont notées puis bloquées.
 * Sortie : JSON { status: "PASS"|"VETO", mesures, failures } ; code 1 si VETO.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const SITES = { fr: path.join(racine, 'dist-static'), eu: path.join(racine, 'dist-static', 'eu') };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const failures = [];
const alertes = [];
const mesures = {};
const echec = (test, site, detail) => failures.push({ test, site, detail });

function serveur(dossier) {
  const ht = fs.readFileSync(path.join(dossier, '.htaccess'), 'utf8');
  const replis = [...ht.matchAll(/^\s*RewriteRule\s+(\S+)\s+index\.html\s+\[L\]/gm)].map((m) => new RegExp(m[1]));
  const alias = [...ht.matchAll(/^\s*RewriteRule\s+(\S+)\s+(?:eu\/)?(api\/\S+\.json)\s+\[L\]/gm)].map((m) => [new RegExp(m[1]), '/' + m[2]]);
  const entetes = [...ht.matchAll(/Header always set (\S+) "([^"]+)"(?! env=INTEGRABLE)/g)].filter((m) => m[1] !== 'Strict-Transport-Security');
  const s = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const al = alias.find(([re]) => re.test(p.slice(1)));
    if (al) p = al[1];
    let f = path.join(dossier, p);
    const est = (x) => fs.existsSync(x) && fs.statSync(x).isFile();
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    let code = 200;
    if (!f.startsWith(dossier) || !est(f)) {
      if (replis.some((r) => r.test(p.slice(1)))) f = path.join(dossier, 'index.html');
      else { code = 404; f = path.join(dossier, '404.html'); }
    }
    if (!est(f)) { res.writeHead(404); return res.end('404'); }
    const type = TYPES[path.extname(f)] || 'application/octet-stream';
    let corps = fs.readFileSync(f);
    const h = { 'Content-Type': type };
    if (/text|javascript|json|svg/.test(type)) { corps = zlib.gzipSync(corps); h['Content-Encoding'] = 'gzip'; }
    for (const [, k, v] of entetes) h[k] = v;
    h['Content-Length'] = corps.length;
    res.writeHead(code, h);
    res.end(corps);
  });
  return new Promise((ok) => s.listen(0, '127.0.0.1', () => ok(s)));
}

/** Relevés dans la page : débordement, titres coupés, collisions Octet. */
function releves() {
  const visible = (e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && c.visibility !== 'hidden' && c.display !== 'none' && Number(c.opacity) > 0.05; };
  const nom = (e) => (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className?.baseVal ?? e.className).trim().split(/\s+/)[0]) + ' « ' + (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30) + ' »';
  const coupes = [...document.querySelectorAll('h1, h2, header *, [class*="titre"], [class*="title"], .ab-bar__name')]
    .filter((e) => { const c = getComputedStyle(e); const ellipse = c.textOverflow === 'ellipsis'; const titre = /^H[12]$/.test(e.tagName); return visible(e) && (titre || ellipse) && e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1; })
    .map(nom);
  const estOctet = (e) => !!e.closest('[id^="octet"], [id^="btn-octet"], [class*="octet-"], [class*="ab-octet__bouton"], [class*="ab-octet__bulle"], [data-octet-actor]') || /^Octet\b/.test(e.getAttribute('aria-label') || '');
  const fixe = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const p = getComputedStyle(x).position; if (p === 'fixed') return true; } return false; };
  const octets = [...document.querySelectorAll('body *')].filter((e) => estOctet(e) && visible(e) && !estOctet(e.parentElement ?? e) === false)
    .filter((e) => ['IMG', 'BUTTON', 'svg', 'CANVAS'].includes(e.tagName) || getComputedStyle(e).backgroundImage !== 'none' || e.getAttribute('role') === 'dialog' || /bulle|bubble/i.test(String(e.className) + e.id))
    .filter((e) => fixe(e) || getComputedStyle(e).position === 'absolute' || e.closest('[id^="octet"]'));
  const cibles = [...document.querySelectorAll('button, a[href], [role="button"], input, select, textarea')].filter((e) => visible(e) && !estOctet(e) && getComputedStyle(e).pointerEvents !== 'none');
  const collisions = [];
  for (const o of octets) {
    const a = o.getBoundingClientRect();
    for (const c of cibles) {
      const b = c.getBoundingClientRect();
      const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (x <= 4 || y <= 4) continue;
      const dessus = document.elementFromPoint(Math.max(a.left, b.left) + x / 2, Math.max(a.top, b.top) + y / 2);
      if (dessus && estOctet(dessus)) collisions.push(nom(o) + ' sur ' + nom(c));
    }
  }
  const petites = [...document.querySelectorAll('button, a[href], [role="button"]')].filter((e) => visible(e) && !estOctet(e) && getComputedStyle(e).display !== 'inline')
    .filter((e) => { const r = e.getBoundingClientRect(); return r.width < 43.5 || r.height < 43.5; }).map((e) => { const r = e.getBoundingClientRect(); return `${nom(e)} ${Math.round(r.width)}x${Math.round(r.height)}`; });
  return { petites: [...new Set(petites)], debordement: document.documentElement.scrollWidth - window.innerWidth, coupes: [...new Set(coupes)], collisions: [...new Set(collisions)] };
}

const liens = {};
const navigateur = await chromium.launch();
const serveurs = {};
for (const [site, dossier] of Object.entries(SITES)) serveurs[site] = await serveur(dossier);
const adresse = (site) => `http://127.0.0.1:${serveurs[site].address().port}`;
const NOS_DOMAINES = { 'alphabette.fr': 'fr', 'www.alphabette.fr': 'fr', 'alphabette.eu': 'eu' };
for (const [site, dossier] of Object.entries(SITES)) {
  const base = adresse(site);
  for (const [vue, taille] of [['bureau', { width: 1280, height: 800 }], ['m375', { width: 375, height: 812 }], ['m360', { width: 360, height: 800 }]]) {
    const ctx = await navigateur.newContext({ viewport: taille, serviceWorkers: 'block', isMobile: vue !== 'bureau', hasTouch: vue !== 'bureau', locale: 'fr-FR' });
    /* La visite guidée d'Octet (1re visite) est contrôlée par scripts/qa-octet.mjs : ici, déjà vue. */
    await ctx.addInitScript(() => { try { localStorage.setItem('alphabette_octet_onboarding_done', 'qa'); } catch (e) {} });
    const page = await ctx.newPage();
    const tiers = new Set(); const soeurs = new Set(); const erreurs = []; const tailles = []; const attentes = [];
    await page.route('**/*', async (r) => { const u = new URL(r.request().url()); if (!/^https?:$/.test(u.protocol) || u.hostname === '127.0.0.1') return r.continue();
      const soeur = NOS_DOMAINES[u.hostname];
      if (!soeur) tiers.add(u.hostname + u.pathname.slice(0, 40)); else if (soeur !== site) soeurs.add(u.hostname + u.pathname.slice(0, 40));
      if (!soeur) return r.abort();
      const rep = await r.fetch({ url: adresse(soeur) + u.pathname + u.search }).catch(() => null); return rep ? r.fulfill({ response: rep, headers: { ...rep.headers(), 'access-control-allow-origin': '*' } }) : r.abort(); });
    page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) erreurs.push('CSP: ' + m.text().slice(0, 160)); });
    page.on('pageerror', (e) => erreurs.push(e.message.slice(0, 140)));
    page.on('requestfinished', (q) => attentes.push(q.sizes().then((t) => tailles.push({ u: q.url().replace(base, ''), o: t.responseBodySize + t.responseHeadersSize, type: q.resourceType() })).catch(() => {})));
    const t0 = Date.now();
    await page.goto(base + '/', { waitUntil: 'load' });
    const charge = Date.now() - t0;
    await page.waitForTimeout(3500);
    const tag = `${site}/${vue}`;
    const bilan = { debordement: 0, coupes: new Set(), collisions: new Set(), petites: new Set() };
    const relever = async (etat) => { const r = await page.evaluate(releves); bilan.debordement = Math.max(bilan.debordement, r.debordement); r.petites.forEach((x) => bilan.petites.add(x)); r.coupes.forEach((x) => bilan.coupes.add(`${etat}: ${x}`)); r.collisions.forEach((x) => bilan.collisions.add(`${etat}: ${x}`)); };
    const parcourir = async (etat) => { const h = await page.evaluate(() => document.documentElement.scrollHeight); for (const k of [0, 0.25, 0.5, 0.75, 1]) { await page.evaluate((y) => window.scrollTo(0, y), Math.round(k * (h - taille.height))); await page.waitForTimeout(900); await relever(`${etat}@${k * 100}%`); } await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(900); };
    await Promise.all(attentes);
    const initial = tailles.reduce((a, x) => a + x.o, 0);
    await parcourir('normal');
    if (vue === 'bureau') liens[site] = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')));
    await Promise.all(attentes);
    const poids = tailles.reduce((a, x) => a + x.o, 0);
    const lourdes = tailles.filter((x) => x.type === 'image' && x.o > 200 * 1024).map((x) => `${decodeURIComponent(x.u)} ${Math.round(x.o / 1024)} Ko`);
    const cookies = (await ctx.cookies()).length + ((await page.evaluate(() => document.cookie)) ? 1 : 0);
    const big = page.locator('button[aria-label^="BIG"]').first();
    if (await big.isVisible().catch(() => false)) { await big.click({ timeout: 4000 }).catch((e) => echec('big', tag, e.message.slice(0, 120))); await page.waitForTimeout(600); await parcourir('big'); } else echec('big', tag, 'bouton BIG absent');
    const nuit = page.locator('button[aria-label*="mode nuit" i]').first();
    if (await nuit.isVisible().catch(() => false)) { await nuit.click({ timeout: 4000 }).catch((e) => echec('nuit', tag, e.message.slice(0, 120))); await page.waitForTimeout(600); const avant = erreurs.length; bilan.debordement = Math.max(bilan.debordement, 0); await parcourir('nuit+big'); mesures[`${site}/${vue}/nuit+big`] = erreurs.length - avant; } else echec('nuit', tag, 'bouton mode nuit absent');
    if (!(await page.locator('button[aria-label*="voix haute" i]').first().isVisible().catch(() => false))) echec('voix', tag, 'lecture à voix haute absente');
    mesures[tag] = { chargementMs: charge, poidsInitialKo: Math.round(initial / 1024), poidsKo: Math.round(poids / 1024), requetes: tailles.length, tiers: [...tiers], versSiteSoeur: [...soeurs], cookies, imagesLourdes: lourdes.length, debordement: bilan.debordement, titresCoupes: bilan.coupes.size, collisions: bilan.collisions.size, erreursJs: erreurs.length };
    if (vue !== 'bureau' && bilan.petites.size) alertes.push({ test: 'tactile<44', site: tag, nombre: bilan.petites.size, exemples: [...bilan.petites].slice(0, 5) });
    if (cookies) echec('cookies', tag, `${cookies} cookie(s)`);
    if (tiers.size) echec('tiers', tag, [...tiers].join(', '));
    if (poids > 1024 * 1024) echec('poids', tag, `${Math.round(poids / 1024)} Ko ; plus gros : ` + tailles.sort((a, b) => b.o - a.o).slice(0, 4).map((x) => `${decodeURIComponent(x.u)} ${Math.round(x.o / 1024)}`).join(' | '));
    if (lourdes.length) echec('image', tag, lourdes.slice(0, 5).join(' | '));
    if (bilan.debordement > 0) echec('debordement', tag, `${bilan.debordement}px`);
    if (vue !== 'bureau' && bilan.coupes.size) echec('titres', tag, [...bilan.coupes].slice(0, 6).join(' | '));
    if (bilan.collisions.size) echec('octet', tag, `${bilan.collisions.size} : ` + [...bilan.collisions].slice(0, 6).join(' | '));
    if (erreurs.length) echec('js', tag, erreurs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // Pages du hub : aucune ressource bloquée par la politique de sécurité, aucune erreur de script.
  {
    const ctx = await navigateur.newContext({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });
    await ctx.route('**/*', (r) => (new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort()));
    const defauts = [];
    for (const p of ['/orbit/', '/info.html', '/prompt-magic-studio.html', '/podcasts/', '/petits-jeux/', '/inscription/', '/wikicom/', '/promo/', '/ou-cest/', '/mentions-legales']) {
      if (!fs.existsSync(path.join(dossier, p.replace(/\/$/, '/index.html'))) && p !== '/mentions-legales') continue;
      const page = await ctx.newPage();
      page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) defauts.push(p + ' ' + m.text().slice(0, 150)); });
      await page.goto(adresse(site) + p, { waitUntil: 'load' }).catch((e) => defauts.push(p + ' ' + e.message.slice(0, 80)));
      await page.waitForTimeout(1200);
      await page.close();
    }
    if (defauts.length) echec('csp', site, defauts.slice(0, 5).join(' | '));
    mesures[site + '/csp'] = defauts.length;
    await ctx.close();
  }
  // Hygiène statique et routage.
  const ht = fs.readFileSync(path.join(dossier, '.htaccess'), 'utf8');
  for (const [d, re] of [['CSP', /Content-Security-Policy/], ['HSTS', /Strict-Transport-Security/], ['X-Frame-Options', /X-Frame-Options/], ['nosniff', /nosniff/], ['Referrer-Policy', /Referrer-Policy/], ['Permissions-Policy', /Permissions-Policy/], ['ErrorDocument 404', /ErrorDocument 404/]]) if (!re.test(ht)) echec('htaccess', site, `${d} absent`);
  if (!fs.existsSync(path.join(dossier, '404.html'))) echec('404', site, '404.html absent');
  const inconnu = await fetch(base + '/page-qui-nexiste-pas-123');
  mesures[`${site}/404`] = inconnu.status;
  if (inconnu.status !== 404) echec('404', site, `adresse inexistante → ${inconnu.status}`);
  for (const p of ['/', '/mentions-legales', '/confidentialite', '/cookies', '/conditions-de-vente', '/cgu', '/charte-createurs', '/base']) { const r = await fetch(base + p); if (r.status !== 200) echec('route', site, `${p} → ${r.status}`); }
  const morts = new Set();
  const replis = [...ht.matchAll(/^\s*RewriteRule\s+(\S+)\s+\S+\s+\[/gm)].map((m) => m[1]).filter((x) => x !== '^' && x !== '.*' && x !== '^(.*)$').map((x) => new RegExp(x));
  const verifier = (href, depuis) => {
    if (!href || /^(#|mailto:|tel:|data:|javascript:|[a-z]+:\/\/|\/\/)/i.test(href) || /[<>{}$'+]/.test(href)) return;
    const p = decodeURIComponent(new URL(href, 'http://x/' + depuis).pathname);
    if (/^\/(apps|api)\//.test(p)) return; // publiés séparément au déploiement
    const f = path.join(dossier, p);
    if (fs.existsSync(f) && (fs.statSync(f).isFile() || fs.existsSync(path.join(f, 'index.html')))) return;
    if (replis.some((r) => r.test(p.slice(1)))) return;
    morts.add(`${p} (depuis /${depuis})`);
  };
  (liens[site] || []).forEach((h) => verifier(h, ''));
  for (const f of fs.readdirSync(dossier, { recursive: true })) {
    const rel = String(f).split(path.sep).join('/');
    if (!rel.endsWith('.html') || /^(apps|eu)\//.test(rel)) continue;
    const html = fs.readFileSync(path.join(dossier, rel), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
    for (const m of html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)) verifier(m[1], rel);
  }
  mesures[site + '/liensMorts'] = morts.size;
  if (morts.size) echec('liens', site, `${morts.size} : ` + [...morts].slice(0, 8).join(' | '));
  const polices = [];
  for (const f of fs.readdirSync(dossier, { recursive: true })) {
    const rel = String(f).split(path.sep).join('/');
    if (!/\.(html|css)$/.test(rel) || /^(apps|eu)\//.test(rel)) continue;
    if (/(href|src|url\()=?\s*["'(]?https:\/\/fonts\.(googleapis|gstatic)\.com/.test(fs.readFileSync(path.join(dossier, rel), 'utf8'))) polices.push(rel);
  }
  if (polices.length) echec('polices', site, polices.slice(0, 8).join(', '));
}
await navigateur.close();
Object.values(serveurs).forEach((s) => s.close());
const sortie = { status: failures.length ? 'VETO' : 'PASS', mesures, failures, alertes };
// Preuve publique : uniquement après un PASS complet ; sinon l'ancienne preuve est signalée comme absente.
if (!failures.length) {
  const max = (site, cle) => Math.max(...Object.entries(mesures).filter(([k, v]) => k.startsWith(site + '/') && v && typeof v === 'object').map(([, v]) => v[cle]));
  const preuve = JSON.stringify({ verifie_le: new Date().toISOString().slice(0, 10), cookies_accueil: 0, requetes_tierces: 0, poids_fr_ko: max('fr', 'poidsKo'), poids_eu_ko: max('eu', 'poidsKo'), en_tetes_securite: true });
  for (const f of ['public/confiance.json', 'dist-static/confiance.json', 'dist-static/eu/confiance.json']) fs.writeFileSync(path.join(racine, f), preuve + '\n');
}
const i = process.argv.indexOf('--json');
if (i > 0) fs.writeFileSync(process.argv[i + 1], JSON.stringify(sortie, null, 1));
console.log(JSON.stringify(sortie));
process.exit(failures.length ? 1 : 0);
