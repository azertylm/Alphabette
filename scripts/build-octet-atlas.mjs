#!/usr/bin/env node
/**
 * Planches d'Octet (assets/img/octet-raw/) → 2 atlas WebP pour public/shared/octet-engine-v4.js :
 *   public/assets/img/octet-core.webp   (poses de base, chargées tout de suite)
 *   public/assets/img/octet-extras-1.webp et -2.webp (poses expressives, chargées ensuite ; < 200 Ko chacune, règle du dépôt)
 *   public/assets/img/octet-atlas.json  + la table recopiée dans le moteur (pas de requête en plus).
 *   node scripts/build-octet-atlas.mjs [--planche]   (--planche : planche-contact jour/nuit dans .claude/octet-shots/)
 * Traitement dans le Chromium de Playwright (canvas), sans dépendance de plus :
 * fond (damier ou blanc) relié aux bords et zones de fond enfermées → transparent ; bords adoucis et décontaminés ;
 * traits de sol sous les pattes retirés (le moteur dessine sa propre ombre) ; poses tournées à gauche retournées ;
 * même taille de souris d'une planche à l'autre ; cases de 224 px, pieds à y = 210.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const RAW = path.join(racine, 'assets/img/octet-raw');
const SORTIE = path.join(racine, 'public/assets/img');
const MOTEUR = path.join(racine, 'public/shared/octet-engine-v4.js');

/* Planches : grille [lignes, colonnes] et poses dans l'ordre de lecture.
   Ancrages : sol (pieds), air (centre), assise (bassin), suspendu (pattes agrippées), grimpe, pousse (pattes avant).
   r : pose debout qui sert d'étalon de taille ; m : regarde à gauche, retournée ; s : garder ce qui est dessiné au sol. */
const PLANCHES = [
  ['01-mouvements.jpg', [2, 4], ['walk_0', 'walk_1', 'walk_2', 'walk_3', 'idle:r', 'crouch', 'jump:air', 'sit_edge:assise']],
  ['02-communaute.jpg', [2, 2], ['applause:r', 'sign_blank:r:m', 'proud_hips:r', 'puzzled:r']],
  ['03-emotions.jpg', [2, 2], ['tiptoe', 'duck:m', 'wave_both:r', 'startled:r']],
  ['04-cosy.jpg', [2, 2], ['stretch_yawn:r', 'coffee_mug', 'tummy_kick', 'sit_relaxed']],
  ['05-accueil.jpg', [2, 2], ['wave:r', 'thumbs_up:r:m', 'shy', 'wink:r:m']],
  ['06-atelier.jpg', [2, 2], ['cogwheel:r', 'spyglass:r', 'present:r', 'push_card:pousse']],
  ['07-acrobaties.jpg', [2, 2], ['somersault:air', 'dash', 'victory_jump:air', 'dizzy:r']],
  ['08-alphabette.jpg', [2, 2], ['read_book', 'listen_ear:r', 'lantern_night:r', 'write_quill:r']],
  ['09-idees.jpg', [2, 2], ['surprised_run', 'laugh:r', 'think:r', 'eureka:r']],
  ['10-rebords.jpg', [2, 2], ['hang_ledge:suspendu', 'climb_ledge:grimpe', 'peek_ledge', 'tightrope:r']],
  ['11-course.jpg', [2, 2], ['leap:air', 'sprint', 'brake:s', 'panting:r']]
];
const CORE = ['walk_0', 'walk_1', 'walk_2', 'walk_3', 'sprint', 'brake', 'idle', 'crouch', 'jump', 'wave', 'sit_edge', 'panting'];
const CASE = 224, SOL = 210, DEBOUT = 168;
/* Ancre de chaque type dans la case : [x, y] (y de l'assise calculé pour que pattes et queue tiennent). */
const ANCRES = { sol: [112, SOL], air: [112, 112], assise: [112, null], suspendu: [112, 12], grimpe: [112, 70], pousse: [204, SOL] };

const navigateur = await chromium.launch();
const page = await navigateur.newPage();
await page.evaluate(() => { window.__poses = {}; });
const etalons = {};

for (const [fichier, [L, C], noms] of PLANCHES) {
  const src = path.join(RAW, fichier);
  const url = 'data:image/jpeg;base64,' + fs.readFileSync(src).toString('base64');
  const poses = noms.map((n) => { const [nom, ...f] = n.split(':'); return { nom, type: f.find((x) => ANCRES[x]) || 'sol', ref: f.includes('r'), miroir: f.includes('m'), sol: f.includes('s') }; });
  const res = await page.evaluate(async ({ url, L, C, poses }) => {
    const im = new Image(); im.src = url; await im.decode();
    const W = im.width, H = im.height, N = W * H, cw = W / C, ch = H / L;
    const c = new OffscreenCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, W, H).data;
    const rgb = d.slice();
    const file = new Int32Array(N); let tete = 0, queue = 0;

    /* 1. Fond : pixels clairs et gris (damier) reliés aux bords. */
    const fond = new Uint8Array(N);
    const estFond = (i) => { const r = rgb[i * 4], g = rgb[i * 4 + 1], b = rgb[i * 4 + 2]; return Math.max(r, g, b) - Math.min(r, g, b) < 22 && Math.min(r, g, b) > 186; };
    const pousser = (i) => { if (!fond[i] && estFond(i)) { fond[i] = 1; file[queue++] = i; } };
    for (let X = 0; X < W; X++) { pousser(X); pousser((H - 1) * W + X); }
    for (let Y = 0; Y < H; Y++) { pousser(Y * W); pousser(Y * W + W - 1); }
    while (tete < queue) { const i = file[tete++], X = i % W; if (X > 0) pousser(i - 1); if (X < W - 1) pousser(i + 1); if (i >= W) pousser(i - W); if (i < N - W) pousser(i + W); }
    /* Fond enfermé (entre les pattes, sous le bras) : grandes zones grises/blanches ; les reflets des yeux, petits, restent. */
    const seuil = 0.00022 * ch * ch, vu = new Uint8Array(N);
    for (let s0 = 0; s0 < N; s0++) {
      if (fond[s0] || vu[s0] || !estFond(s0)) continue;
      tete = 0; queue = 0; file[queue++] = s0; vu[s0] = 1;
      while (tete < queue) { const i = file[tete++], X = i % W;
        for (const j of [X > 0 ? i - 1 : -1, X < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !vu[j] && !fond[j] && estFond(j)) { vu[j] = 1; file[queue++] = j; } }
      /* Seulement si la zone ressemble au damier (cases blanches ET grises) : un ventre crème très pâle reste. */
      let blanc = 0, gris = 0;
      for (let k = 0; k < queue; k++) { const i = file[k], mn = Math.min(rgb[i * 4], rgb[i * 4 + 1], rgb[i * 4 + 2]), mx = Math.max(rgb[i * 4], rgb[i * 4 + 1], rgb[i * 4 + 2]); if (mn > 242) blanc++; else if (mx < 232) gris++; }
      if (queue > seuil && blanc > queue * 0.12 && gris > queue * 0.12) for (let k = 0; k < queue; k++) fond[file[k]] = 1;
    }

    /* Taches 8-connexes de pixels non-fond. */
    const lab = new Int32Array(N);
    const etiqueter = () => {
      lab.fill(-1); const t = [];
      for (let s = 0; s < N; s++) {
        if (lab[s] >= 0 || fond[s]) continue;
        const o = { id: t.length, n: 0, x0: W, y0: H, x1: 0, y1: 0, sx: 0, sy: 0 };
        tete = 0; queue = 0; file[queue++] = s; lab[s] = o.id;
        while (tete < queue) {
          const i = file[tete++], X = i % W, Y = (i / W) | 0;
          o.n++; o.sx += X; o.sy += Y; if (X < o.x0) o.x0 = X; if (X > o.x1) o.x1 = X; if (Y < o.y0) o.y0 = Y; if (Y > o.y1) o.y1 = Y;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const XX = X + dx, YY = Y + dy; if (XX < 0 || YY < 0 || XX >= W || YY >= H) continue;
            const j = YY * W + XX; if (lab[j] < 0 && !fond[j]) { lab[j] = o.id; file[queue++] = j; }
          }
        }
        o.cx = o.sx / o.n; o.cy = o.sy / o.n; t.push(o);
      }
      return t;
    };
    const principales = (t) => poses.map((p, k) => {
      const l = (k / C) | 0, co = k % C;
      return t.filter((o) => ((o.cy / ch) | 0) === l && ((o.cx / cw) | 0) === co).sort((a, b) => b.n - a.n)[0];
    });
    /* 2. Traits de sol : gris-brun pâles dans le bas de chaque pose (sauf poses qui gardent leur sol). */
    let taches = etiqueter(), mains = principales(taches);
    poses.forEach((p, k) => {
      const m = mains[k]; if (!m || p.sol) return;
      const h = m.y1 - m.y0, bas = m.y1 - h * 0.13, l = (k / C) | 0, co = k % C;
      for (let Y = Math.floor(bas); Y < Math.min(H, (l + 1) * ch); Y++) for (let X = Math.floor(co * cw); X < (co + 1) * cw; X++) {
        const i = Y * W + X; if (fond[i]) continue;
        const r = rgb[i * 4], g = rgb[i * 4 + 1], b = rgb[i * 4 + 2], Lu = (r + g + b) / 3;
        if (Math.max(r, g, b) - Math.min(r, g, b) < 34 && Lu > 120 && Lu < 232) fond[i] = 1;
      }
    });
    taches = etiqueter(); mains = principales(taches);

    /* 3. Alpha adouci sur 2 px, couleur décontaminée (aucun halo gris ou blanc la nuit). */
    const alpha = new Float32Array(N);
    for (let i = 0; i < N; i++) alpha[i] = fond[i] ? 0 : 1;
    for (let passe = 0; passe < 2; passe++) {
      const avant = alpha.slice();
      for (let Y = 1; Y < H - 1; Y++) for (let X = 1; X < W - 1; X++) {
        const i = Y * W + X; if (avant[i] < 1) continue;
        let n = 0, br = 0, bg = 0, bb = 0;
        for (const j of [i - 1, i + 1, i - W, i + W, i - W - 1, i - W + 1, i + W - 1, i + W + 1]) if (avant[j] === 0) { n++; br += rgb[j * 4]; bg += rgb[j * 4 + 1]; bb += rgb[j * 4 + 2]; }
        if (!n) continue;
        br /= n; bg /= n; bb /= n;
        const Lp = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3, Lb = (br + bg + bb) / 3;
        const a = Math.max(0, Math.min(1, (Lb - Lp) / Math.max(30, Lb - 110)));
        alpha[i] = a < 0.05 ? 0 : a;
        if (alpha[i] > 0 && a < 1) for (const [k, bk] of [[0, br], [1, bg], [2, bb]]) d[i * 4 + k] = Math.max(0, Math.min(255, (d[i * 4 + k] - (1 - a) * bk) / a));
      }
    }

    /* 4. Une pose = la tache principale de sa case + les éclats intérieurs (moustaches, reflets). */
    const sortie = [];
    poses.forEach((p, k) => {
      const m = mains[k];
      const ids = new Set([m.id]);
      const l = (k / C) | 0, co = k % C;
      for (const o of taches) if (o !== m && o.n > 6 && ((o.cy / ch) | 0) === l && ((o.cx / cw) | 0) === co && o.cx > m.x0 && o.cx < m.x1 && o.cy > m.y0 && o.cy < m.y1) ids.add(o.id);
      const w = m.x1 - m.x0 + 1, h = m.y1 - m.y0 + 1;
      const can = new OffscreenCanvas(w, h), cx = can.getContext('2d'), part = cx.createImageData(w, h);
      let sx = 0, n = 0, lx = 0, ly = 0, ln = 0;
      for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
        const i = (m.y0 + Y) * W + m.x0 + X; if (!ids.has(lab[i]) || alpha[i] === 0) continue;
        const o = (Y * w + (p.miroir ? w - 1 - X : X)) * 4;
        part.data[o] = d[i * 4]; part.data[o + 1] = d[i * 4 + 1]; part.data[o + 2] = d[i * 4 + 2]; part.data[o + 3] = Math.round(255 * alpha[i]);
        sx += p.miroir ? w - 1 - X : X; n++;
        if (d[i * 4] > 215 && d[i * 4 + 1] > 160 && d[i * 4 + 2] < 130) { lx += p.miroir ? w - 1 - X : X; ly += Y; ln++; } // lumière jaune (lanterne)
      }
      /* Lanterne : le halo peint sur le damier devient une lueur jaune transparente (le moteur ajoute la sienne). */
      if (p.nom === 'lantern_night' && ln > 30) {
        const LX = lx / ln, LY = ly / ln, R2 = (h * 0.34) ** 2;
        for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
          if ((X - LX) ** 2 + (Y - LY) ** 2 > R2 || X < LX - h * 0.03 || Y < LY - h * 0.12) continue; // le ventre, à gauche, n'est pas touché
          const o = (Y * w + X) * 4, r = part.data[o], g = part.data[o + 1], b = part.data[o + 2];
          if (!part.data[o + 3] || (r + g + b) / 3 < 185) continue; // métal gardé
          if (r - b < 18) { part.data[o + 3] = 0; continue; } // bord blanchâtre du halo peint
          const k = Math.max(0, Math.min(1, (r - b - 15) / 90)); // bord blanchâtre du halo → transparent
          part.data[o] = 255; part.data[o + 1] = 205; part.data[o + 2] = 95; part.data[o + 3] = Math.round(part.data[o + 3] * k * 0.75);
        }
      }
      cx.putImageData(part, 0, 0);
      window.__poses[p.nom] = { can, w, h, cx: sx / n, lumiere: p.nom === 'lantern_night' && ln > 30 ? [lx / ln, ly / ln] : null };
      sortie.push({ nom: p.nom, w, h, ecartes: taches.filter((o) => !ids.has(o.id) && o.n > 300 && ((o.cy / ch) | 0) === l && ((o.cx / cw) | 0) === co).length });
    });
    return sortie;
  }, { url, L, C, poses });
  /* Échelle de la planche : ses poses debout mesurent DEBOUT px. */
  const refs = res.filter((r, k) => poses[k].ref);
  const echelle = DEBOUT / (refs.reduce((s, r) => s + r.h, 0) / refs.length);
  res.forEach((r, k) => { etalons[r.nom] = { ...poses[k], echelle }; });
  console.log(`${fichier} : ${res.map((r) => r.nom + (r.ecartes ? `(${r.ecartes} éclat écarté)` : '')).join(', ')} — échelle ${echelle.toFixed(3)}`);
}

const extras = Object.keys(etalons).filter((n) => !CORE.includes(n));
const resultat = await page.evaluate(({ etalons, CORE, extras, ANCRES, CASE, SOL }) => {
  const frames = {};
  const atlas = (noms, cols, cle) => {
    const lignes = Math.ceil(noms.length / cols);
    const can = new OffscreenCanvas(cols * CASE, lignes * CASE), x = can.getContext('2d');
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    noms.forEach((nom, k) => {
      const p = window.__poses[nom], e = etalons[nom], s = e.echelle;
      const fx = (k % cols) * CASE, fy = ((k / cols) | 0) * CASE;
      const ax0 = e.type === 'pousse' ? p.w : p.cx;
      const ay0 = e.type === 'sol' || e.type === 'pousse' ? p.h : e.type === 'air' ? p.h / 2 : e.type === 'assise' ? p.h * 0.7 : e.type === 'suspendu' ? p.h * 0.03 : p.h * 0.3;
      let [axF, ayF] = ANCRES[e.type];
      const M = 2;
      /* Réduction (comp < 1) seulement si la pose ne tient pas dans sa case ; le moteur la ré-agrandit. */
      const limY = ayF == null ? [CASE - M - (p.h - ay0) * s, M + ay0 * s] : null;
      if (ayF == null) ayF = Math.min(150, Math.floor(CASE - M - (p.h - ay0) * s));
      const comp = Math.min(1, (axF - M) / (ax0 * s || 1), (CASE - M - axF) / (((p.w - ax0) * s) || 1), (ayF - M) / ((ay0 * s) || 1), (CASE - M - ayF) / (((p.h - ay0) * s) || 1));
      const k2 = s * comp;
      x.drawImage(p.can, fx + axF - ax0 * k2, fy + ayF - ay0 * k2, p.w * k2, p.h * k2);
      frames[nom] = { atlas: cle, x: fx, y: fy, anchorX: axF, anchorY: ayF, scaleComp: +comp.toFixed(3), type: e.type,
        ...(p.lumiere ? { lumiere: [Math.round(axF + (p.lumiere[0] - ax0) * k2), Math.round(ayF + (p.lumiere[1] - ay0) * k2)] } : {}) };
    });
    return can;
  };
  const enB64 = async (can, q) => { const b = new Uint8Array(await (await can.convertToBlob({ type: 'image/webp', quality: q })).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
  const moitie = Math.ceil(extras.length / 2);
  const core = atlas(CORE, 4, 'core'), e1 = atlas(extras.slice(0, moitie), 6, 'extras1'), e2 = atlas(extras.slice(moitie), 6, 'extras2');
  return Promise.all([enB64(core, 0.86), enB64(e1, 0.82), enB64(e2, 0.82)]).then(([c, a, b]) => ({ core: c, extras1: a, extras2: b, frames }));
}, { etalons, CORE, extras, ANCRES, CASE, SOL });

fs.mkdirSync(SORTIE, { recursive: true });
fs.writeFileSync(path.join(SORTIE, 'octet-core.webp'), Buffer.from(resultat.core, 'base64'));
for (const f of ['octet-extras.webp']) fs.rmSync(path.join(SORTIE, f), { force: true });
fs.writeFileSync(path.join(SORTIE, 'octet-extras-1.webp'), Buffer.from(resultat.extras1, 'base64'));
fs.writeFileSync(path.join(SORTIE, 'octet-extras-2.webp'), Buffer.from(resultat.extras2, 'base64'));
const json = { frameW: CASE, frameH: CASE, sol: SOL, atlas: { core: 'octet-core.webp', extras1: 'octet-extras-1.webp', extras2: 'octet-extras-2.webp' }, frames: resultat.frames };
fs.writeFileSync(path.join(SORTIE, 'octet-atlas.json'), JSON.stringify(json, null, 1) + '\n');
/* La table est recopiée dans le moteur : il n'a rien à télécharger de plus que les deux images. */
if (fs.existsSync(MOTEUR)) {
  const m = fs.readFileSync(MOTEUR, 'utf8');
  const table = '  const FRAMES = ' + JSON.stringify(resultat.frames) + ';\n';
  fs.writeFileSync(MOTEUR, m.replace(/(\/\* ATLAS:debut[^\n]*\n)[\s\S]*?(\s*\/\* ATLAS:fin \*\/)/, (_, a, b) => a + table.replace(/\n$/, '') + b));
}
const ko = (f) => Math.round(fs.statSync(path.join(SORTIE, f)).size / 1024);
console.log(`${Object.keys(resultat.frames).length} poses : octet-core.webp ${ko('octet-core.webp')} Ko (${CORE.length}), octet-extras-1.webp ${ko('octet-extras-1.webp')} Ko + octet-extras-2.webp ${ko('octet-extras-2.webp')} Ko (${extras.length})`);

if (process.argv.includes('--planche')) {
  const dossier = path.join(racine, '.claude/octet-shots');
  fs.mkdirSync(dossier, { recursive: true });
  const p2 = await navigateur.newPage({ viewport: { width: 1344, height: 1600 } });
  const u = (f) => 'data:image/webp;base64,' + fs.readFileSync(path.join(SORTIE, f)).toString('base64');
  for (const [nom, fond] of [['planche-contact-jour.png', '#fbf1dc'], ['planche-contact-nuit.png', '#1f1510']]) {
    await p2.setContent(`<body style="margin:0;background:${fond}"><img src="${u('octet-core.webp')}" style="display:block"><img src="${u('octet-extras-1.webp')}" style="display:block"><img src="${u('octet-extras-2.webp')}" style="display:block">`);
    await p2.waitForTimeout(400);
    await p2.screenshot({ path: path.join(dossier, nom), fullPage: true });
  }
  console.log('planches-contact : .claude/octet-shots/planche-contact-{jour,nuit}.png');
}
await navigateur.close();
