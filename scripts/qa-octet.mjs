#!/usr/bin/env node
/**
 * Studio Octet : contrôle qualité et studio photo, sur le site construit (dist-static/ = .fr, dist-static/eu/ = .eu).
 *   bun run build && node scripts/build-static.mjs && node scripts/qa-octet.mjs
 * Captures : .claude/octet-shots/ (ignoré par Git). Sortie : JSON { status: "PASS"|"VETO", mesures, failures } ; code 1 si VETO.
 * Playwright : celui du projet, sinon PLAYWRIGHT_PATH=<dossier du paquet playwright>.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const SITES = { fr: path.join(racine, 'dist-static'), eu: path.join(racine, 'dist-static', 'eu') };
const PHOTOS = path.join(racine, '.claude', 'octet-shots');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const failures = [];
const mesures = {};
const verifier = (ok, test, site, detail = '') => { if (!ok) failures.push({ test, site, detail: String(detail).slice(0, 300) }); return ok; };

/* Même serveur que scripts/qa-alphabette.mjs : il imite le .htaccess généré. */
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

/** État d'Octet relevé dans la page. */
const etat = () => {
  const o = window.octet, c = window.octetInstance, h = document.getElementById('octet-v2-hitbox'), a = document.getElementById('octet-actor');
  const cv = document.getElementById('octet-v4-canvas');
  const r = h?.getBoundingClientRect();
  const efface = !a || a.classList.contains('octet-efface');
  const collisions = [];
  if (r && !efface && o && !['JUMPING', 'ANTICIPATION'].includes(o.state)) {
    for (const e of document.querySelectorAll('a[href], button, input, select, textarea, [role="button"]')) {
      if (e.closest('#octet-stage, #octet-controls')) continue;
      const b = e.getBoundingClientRect();
      if (b.width < 2 || b.height < 2) continue;
      if (Math.min(r.right, b.right) - Math.max(r.left, b.left) > 4 && Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 4) {
        collisions.push((e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 40));
      }
    }
  }
  let empreinte = 0;
  if (cv && o) {
    const k = cv.width / cv.clientWidth;
    const d = cv.getContext('2d').getImageData(Math.max(0, (o.x - 80) * k), Math.max(0, (o.y - 100) * k), 160 * k, 120 * k).data;
    for (let i = 0; i < d.length; i += 16) empreinte = (empreinte * 31 + d[i] + d[i + 3]) | 0;
  }
  return { moteur: !!c, x: o?.x, y: o?.y, etat: o?.state, efface, empreinte, w: r?.width, h: r?.height, collisions, debordement: document.documentElement.scrollWidth - window.innerWidth };
};

fs.mkdirSync(PHOTOS, { recursive: true });
const navigateur = await chromium.launch();
const serveurs = {};
for (const [site, dossier] of Object.entries(SITES)) {
  if (!fs.existsSync(path.join(dossier, 'index.html'))) { console.error('Site non construit : ' + dossier); process.exit(2); }
  serveurs[site] = await serveur(dossier);
}

async function ouvrir(site, vue, options = {}) {
  const mobile = vue.width < 640;
  const { premiereVisite, ...opts } = options;
  const ctx = await navigateur.newContext({ viewport: vue, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block', locale: 'fr-FR', ...opts });
  /* La visite guidée (octet-onboarding.js) démarre seule à la première visite : contrôlée à part, déjà « vue » ailleurs. */
  if (!premiereVisite) await ctx.addInitScript(() => { try { localStorage.setItem('alphabette_octet_onboarding_done', 'qa'); } catch (e) {} });
  const page = await ctx.newPage();
  page.erreurs = []; page.tiers = new Set(); page.manquants = [];
  page.on('pageerror', (e) => page.erreurs.push(e.message.slice(0, 160)));
  page.atlas = {};
  page.on('response', (r) => { if (r.status() === 404 && /octet/i.test(r.url())) page.manquants.push(r.url()); });
  page.on('requestfinished', async (q) => { const a = q.url().match(/octet-(core|extras-1|extras-2).webp/); if (a) { const rep = await q.response(); const t = await q.sizes().catch(() => null); page.atlas[a[1]] = { statut: rep && rep.status(), octets: t ? t.responseBodySize : -1 }; } });
  /* La page est servie sous son vrai nom (alphabette.fr / .eu) : Octet s'y comporte comme en ligne. Rien ne sort du poste. */
  await page.route('**/*', async (r) => {
    const u = new URL(r.request().url());
    if (!/^https?:$/.test(u.protocol)) return r.continue();
    const m = u.hostname.match(/^(?:www.)?alphabette.(fr|eu)$/);
    if (!m) { page.tiers.add(u.hostname + u.pathname.slice(0, 40)); return r.abort(); }
    /* PHP ne tourne pas ici : les relais serveur répondent « indisponible », comme en panne. */
    if (u.pathname.endsWith('.php')) return r.fulfill({ status: 503, contentType: 'application/json', body: 'null' });
    const rep = await r.fetch({ url: `http://127.0.0.1:${serveurs[m[1]].address().port}${u.pathname}${u.search}` }).catch(() => null);
    return rep ? r.fulfill({ response: rep, headers: { ...rep.headers(), 'access-control-allow-origin': '*' } }) : r.abort().catch(() => {});
  });
  await page.goto(`https://alphabette.${site}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.octetInstance, null, { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(1500);
  return { ctx, page };
}

async function ouvrirMenu(page) {
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => { document.getElementById('octet-actor')?.classList.remove('octet-efface'); document.getElementById('octet-v2-hitbox')?.click(); });
    await page.waitForTimeout(500);
    if (await page.evaluate(() => document.getElementById('octet-bubble')?.classList.contains('open'))) return true;
  }
  return false;
}

for (const site of Object.keys(SITES)) {
  for (const [vue, taille] of [['bureau', { width: 1280, height: 800 }], ['mobile', { width: 375, height: 812 }]]) {
    const tag = `${site}/${vue}`;
    const { ctx, page } = await ouvrir(site, taille);
    const e0 = await page.evaluate(etat);
    verifier(e0.moteur, 'moteur', tag, 'window.octetInstance absent');
    verifier(e0.w >= 48 && e0.h >= 48, 'tactile', tag, `${e0.w}x${e0.h}`);
    const ok = (a, max) => a && a.statut === 200 && a.octets > 0 && a.octets < max * 1024;
    verifier(ok(page.atlas.core, 120), 'atlas', tag, 'base : ' + JSON.stringify(page.atlas.core));

    /* Vie réelle et collisions, sur une dizaine de secondes. */
    const releves = [e0];
    for (let i = 0; i < 24; i++) { await page.waitForTimeout(400); releves.push(await page.evaluate(etat)); }
    const vies = new Set(releves.slice(0, 6).map((r) => `${Math.round(r.x)},${Math.round(r.y)},${r.empreinte}`));
    verifier(vies.size > 1, 'vie', tag, 'figée sur 2 secondes');
    for (const e of ['extras-1', 'extras-2']) verifier(ok(page.atlas[e], 200), 'atlas', tag, e + ' : ' + JSON.stringify(page.atlas[e]));
    const collisions = releves.flatMap((r) => r.collisions);
    verifier(collisions.length === 0, 'collision', tag, [...new Set(collisions)].join(' | '));
    const visibles = releves.filter((r) => !r.efface).length / releves.length;
    verifier(visibles >= 0.6, 'presence', tag, `visible ${Math.round(visibles * 100)} % du temps`);
    verifier(releves.some((r) => r.empreinte !== 0), 'dessin', tag, 'calque vide');

    /* Menu existant : ouverture, toutes les actions, fermeture par Échap. */
    const ouvert = verifier(await ouvrirMenu(page), 'menu', tag, 'le carnet ne s’ouvre pas');
    if (ouvert) {
      const actions = await page.$$eval('#octet-bubble-body button, #octet-bubble-body a', (l) => l.map((e) => e.textContent.trim()).filter(Boolean));
      const attendues = site === 'eu' ? [/Signaler un souci/, /Confort de lecture/, /astuce/, /Voir les applications/, /secrets/, /visite guidée/, /repos/]
        : [/Voir les applications/, /Laboratoire/, /idée d.application/, /Signaler un souci/, /Confort de lecture/, /astuce/, /secrets/, /balade/, /visite guidée/, /repos/];
      for (const re of attendues) verifier(actions.some((a) => re.test(a)), 'action', tag, `${re} absente : ${actions.join(' / ')}`);
      const dedans = await page.evaluate(() => { const r = document.getElementById('octet-bubble').getBoundingClientRect(); return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; });
      verifier(dedans, 'menu', tag, 'le carnet dépasse de l’écran');
      for (const nom of [/Confort de lecture/, /astuce/, /secrets/, /Signaler un souci/]) {
        const b = page.locator('#octet-bubble-body button', { hasText: nom }).first();
        if (!(await b.count())) continue;
        const avant = await page.evaluate(() => document.getElementById('octet-bubble-body').innerHTML);
        await b.click();
        await page.waitForTimeout(300);
        verifier(avant !== await page.evaluate(() => document.getElementById('octet-bubble-body').innerHTML), 'action', tag, `${nom} sans effet`);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(250);
        if (!(await ouvrirMenu(page))) { verifier(false, 'menu', tag, 'réouverture impossible'); break; }
      }
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      verifier(!(await page.evaluate(() => document.getElementById('octet-bubble').classList.contains('open'))), 'menu', tag, 'Échap ne ferme pas');
    }

    /* BIG puis mode nuit. */
    for (const [nom, selecteur] of [['big', 'button[aria-label^="BIG"]'], ['nuit', 'button[aria-label*="mode nuit" i]']]) {
      const b = page.locator(selecteur).first();
      if (!verifier(await b.isVisible().catch(() => false), nom, tag, 'bouton absent')) continue;
      await page.evaluate(() => window.scrollTo(0, 0));
      await b.click({ timeout: 4000 }).catch((e) => verifier(false, nom, tag, e.message));
      await page.waitForTimeout(1200);
      const e = await page.evaluate(etat);
      verifier(e.debordement <= 0, nom, tag, `débordement ${e.debordement}px`);
    }

    /* ab_prefs et ab_membre : cookies de réglages et d'inscription déjà posés par le site, sans lien avec Octet. */
    const cookies = (await ctx.cookies()).filter((c) => !/^ab_(prefs|membre)$/.test(c.name)).length;
    verifier(cookies === 0, 'cookies', tag, (await ctx.cookies()).map((c) => c.name + '@' + c.domain).join(', '));
    verifier(page.tiers.size === 0, 'tiers', tag, [...page.tiers].join(', '));
    verifier(page.manquants.length === 0, '404', tag, page.manquants.join(', '));
    verifier(page.erreurs.length === 0, 'js', tag, page.erreurs.join(' | '));
    mesures[tag] = { erreursJs: page.erreurs.length, requetesTierces: page.tiers.size, cookies, collisions: collisions.length, visiblePourcent: Math.round(visibles * 100) };
    await ctx.close();
  }

  /* Moins d'animations : Octet ne se déplace plus. */
  const { ctx, page } = await ouvrir(site, { width: 1280, height: 800 }, { reducedMotion: 'reduce' });
  const a = await page.evaluate(etat);
  await page.waitForTimeout(2500);
  const b = await page.evaluate(etat);
  verifier(a.moteur && Math.hypot(b.x - a.x, b.y - a.y) < 1 && a.empreinte === b.empreinte, 'calme', site, `${a.x},${a.y} → ${b.x},${b.y} (${a.etat} → ${b.etat})`);
  verifier(page.erreurs.length === 0, 'js', site + '/calme', page.erreurs.join(' | '));
  await ctx.close();
}

/* La table des poses est servie et cohérente (le moteur la porte aussi en lui). */
{
  const r = await fetch(`http://127.0.0.1:${serveurs.fr.address().port}/assets/img/octet-atlas.json`);
  verifier(r.status === 200, 'atlas', 'json', r.status);
}

/* Studio photo. */
for (const f of fs.readdirSync(PHOTOS)) if (f.endsWith('.png')) fs.rmSync(path.join(PHOTOS, f));
/** Planche-contact jour et nuit : toutes les poses découpées, côte à côte. */
{
  const p = await navigateur.newPage({ viewport: { width: 1344, height: 1600 } });
  const u = (n) => 'data:image/webp;base64,' + fs.readFileSync(path.join(SITES.fr, 'assets/img', n)).toString('base64');
  for (const [nom, fond] of [['planche-contact-jour.png', '#fbf1dc'], ['planche-contact-nuit.png', '#1f1510']]) {
    await p.setContent(`<body style="margin:0;background:${fond}"><img src="${u('octet-core.webp')}" style="display:block"><img src="${u('octet-extras-1.webp')}" style="display:block"><img src="${u('octet-extras-2.webp')}" style="display:block">`);
    await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(PHOTOS, nom), fullPage: true });
  }
  await p.close();
}
/** Pose figée sur le bord supérieur d'une vraie carte de la page, photo serrée. */
async function photo(fichier, state, { nuit = false, enLAir = 0, pose = null, site = 'fr' } = {}) {
  const { ctx, page } = await ouvrir(site, { width: 1280, height: 800 }, { deviceScaleFactor: 2 });
  if (nuit) { await page.locator('button[aria-label*="mode nuit" i]').first().click(); await page.waitForTimeout(800); }
  await page.evaluate(() => { const c = document.querySelector('[data-octet-perch="card"], [data-octet-card], article'); c && c.scrollIntoView({ block: 'center' }); });
  await page.waitForTimeout(2200); // les extras sont chargés
  const pos = await page.evaluate(({ state, enLAir, pose }) => {
    const r = document.querySelector('[data-octet-perch="card"], [data-octet-card], article').getBoundingClientRect();
    const x = r.left + Math.min(r.width * 0.35, 150), y = r.top;
    document.querySelectorAll('.octet-toast, .octet-pill').forEach((e) => e.remove());
    document.activeElement?.blur();
    window.octetInstance.debugSetPose(state, x, y - enLAir, { groundY: y, taille: 104, pose, extras: true });
    return { x, y };
  }, { state, enLAir, pose });
  await page.waitForTimeout(500);
  await page.evaluate(() => window.octetInstance._draw());
  await page.screenshot({ path: path.join(PHOTOS, fichier), clip: { x: Math.max(0, pos.x - 150), y: Math.max(0, pos.y - 190 - enLAir), width: 300, height: 260 + enLAir } });
  await ctx.close();
}
for (const site of ['fr', 'eu']) {
  const { ctx, page } = await ouvrir(site, { width: 1280, height: 800 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(PHOTOS, `v4-${site}-bureau.png`) });
  await ctx.close();
}
/* Visite guidée d'Octet (octet-onboarding.js) : démarre seule à la 1re visite, 3 étapes, bulle jamais coupée, Échap ferme. */
for (const site of ['fr', 'eu']) {
  for (const vue of [{ width: 360, height: 740 }, { width: 1280, height: 800 }]) {
    const tag = `${site}/visite-${vue.width}`;
    const { ctx, page } = await ouvrir(site, vue, { premiereVisite: true });
    const vue1 = await page.waitForSelector('#octet-visite:not([hidden])', { timeout: 8000 }).then(() => true, () => false);
    if (verifier(vue1, 'visite', tag, 'la visite ne démarre pas seule')) {
      for (let i = 0; i < 3; i++) {
        await page.waitForTimeout(2300);
        const e = await page.evaluate(() => {
          const b = document.getElementById('octet-visite'), r = b.getBoundingClientRect();
          const petits = [...b.querySelectorAll('button')].filter((x) => x.offsetWidth < 48 || x.offsetHeight < 48).map((x) => x.textContent);
          return { dedans: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, petits, debord: document.documentElement.scrollWidth > innerWidth,
            role: b.getAttribute('role'), live: b.querySelector('[aria-live]') ? 1 : 0, droite: b.querySelector('[data-ov=droite]').textContent, x: window.octet && window.octet.x };
        });
        verifier(e.dedans && !e.debord, 'visite', tag, `étape ${i + 1} : bulle coupée ou débordement`);
        verifier(!e.petits.length, 'visite', tag, `boutons < 48 px : ${e.petits.join(', ')}`);
        verifier(e.role === 'dialog' && e.live, 'visite', tag, 'role=dialog ou aria-live absent');
        verifier(Number.isFinite(e.x), 'visite', tag, 'position d’Octet invalide');
        verifier(e.droite === ['Suivant 1/3', 'Suivant 2/3', 'C’est parti !'.replace('’', "'")][i], 'visite', tag, `bouton étape ${i + 1} : ${e.droite}`);
        if (i === 0) await page.screenshot({ path: path.join(PHOTOS, `visite-${site}-${vue.width}.png`) });
        if (i < 2) await page.keyboard.press('ArrowRight');
      }
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      const fin = await page.evaluate(() => ({ cachee: document.getElementById('octet-visite').hidden, cle: localStorage.getItem('alphabette_octet_onboarding_done') }));
      verifier(fin.cachee && !!fin.cle, 'visite', tag, 'Échap ne ferme pas ou la visite n’est pas mémorisée');
      await page.reload();
      await page.waitForTimeout(2500);
      verifier(await page.evaluate(() => { const b = document.getElementById('octet-visite'); return !b || b.hidden; }), 'visite', tag, 'la visite revient au rechargement');
      verifier(page.erreurs.length === 0, 'visite', tag, page.erreurs.join(' | '));
    }
    await ctx.close();
  }
}
await photo('v4-sit-edge.png', 'SIT_EDGE', { pose: 'sit_edge' });
await photo('v4-peek-ledge.png', 'SIT_EDGE', { pose: 'peek_ledge' });
await photo('v4-hang-ledge.png', 'CLIMB', { pose: 'hang_ledge' });
await photo('v4-jump-ombre.png', 'JUMP', { enLAir: 45 });
await photo('v4-lanterne-nuit.png', 'IDLE', { nuit: true, pose: 'lantern_night' });
await photo('v4-eu-spyglass.png', 'IDLE', { pose: 'spyglass', site: 'eu' });
{
  const { ctx, page } = await ouvrir('eu', { width: 375, height: 812 }, { deviceScaleFactor: 2 });
  await page.evaluate(() => document.getElementById('octet-actor')?.classList.remove('octet-efface'));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(PHOTOS, 'v4-eu-mobile.png') });
  await ouvrirMenu(page);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(PHOTOS, 'v4-eu-mobile-carnet.png') });
  await ctx.close();
}

await navigateur.close();
Object.values(serveurs).forEach((s) => s.close());
const sortie = { status: failures.length ? 'VETO' : 'PASS', mesures, failures, captures: fs.readdirSync(PHOTOS) };
console.log(JSON.stringify(sortie, null, 1));
process.exit(failures.length ? 1 : 0);
