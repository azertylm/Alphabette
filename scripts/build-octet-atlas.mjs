#!/usr/bin/env node
/**
 * Planche d'Octet → atlas 1024 × 512 (8 poses de 256 × 256) pour public/shared/octet-engine-v3.js.
 *   node scripts/build-octet-atlas.mjs [--debug]
 * Source : assets/img/octet-sheet-source.(png|jpg|webp), grille 2 × 4, toutes les poses tournées à droite.
 * Sortie : public/assets/img/octet-atlas.webp + .json.  Aucune dépendance de plus : le traitement d'image
 * se fait dans le Chromium de Playwright (canvas), déjà utilisé par les contrôles du dépôt.
 * Étapes : fond (damier ou blanc) relié aux bords rendu transparent ; bords adoucis et décontaminés ;
 * une pose = la plus grande tache de sa case (+ petits éclats internes) ; même échelle pour les 8 ;
 * ancrage au sol (pieds y = 242), saut centré (y = 135), assise : bassin y = 205.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const source = ['png', 'jpg', 'webp'].map((e) => path.join(racine, 'assets/img/octet-sheet-source.' + e)).find((f) => fs.existsSync(f));
if (!source) { console.error('Planche introuvable : assets/img/octet-sheet-source.png'); process.exit(1); }
const sortie = path.join(racine, 'public/assets/img');
const debug = process.argv.includes('--debug');

const POSES = ['walk_0', 'walk_1', 'walk_2', 'walk_3', 'idle', 'crouch', 'jump', 'sit_edge'];
/* Ancre dans la case de 256 : [x, y, repère vertical dans la pose]. */
const ANCRES = { jump: [128, 135, 'centre'], sit_edge: [128, 205, 'bassin'] };
/* Assise : hauteur du bassin, en fraction de la hauteur de la pose depuis le haut (mesurée sur la planche). */
const BASSIN = Number(process.env.OCTET_BASSIN || 0.7);

const navigateur = await chromium.launch();
const page = await navigateur.newPage();
const type = source.endsWith('png') ? 'png' : source.endsWith('webp') ? 'webp' : 'jpeg';
const resultat = await page.evaluate(async ({ url, POSES, ANCRES, BASSIN, debug }) => {
  const im = new Image(); im.src = url; await im.decode();
  const W = im.width, H = im.height;
  const c = new OffscreenCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(im, 0, 0);
  const img = x.getImageData(0, 0, W, H), d = img.data, N = W * H;
  /* Bande du sol de chaque case : sous la ligne des pieds (lignes du haut et du bas de la grille). */
  const ombreSol = (i) => { const X = i % W, Y = (i / W) | 0, rel = (Y % (H / 2)) / (H / 2); return rel > 0.78 || (Y > H / 2 && X > W * 0.75 && rel > 0.6 && rel < 0.78); };
  const dejaAlpha = (() => { let t = 0; for (let i = 3; i < d.length; i += 4 * 97) if (d[i] < 250) t++; return t > 50; })();

  /* 1. Fond relié aux bords : pixels clairs et gris (damier blanc / gris) ou déjà transparents. */
  const fond = new Uint8Array(N);
  const estFond = (i) => { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], a = d[i * 4 + 3];
    return a < 20 || (!dejaAlpha && Math.max(r, g, b) - Math.min(r, g, b) < 20 && Math.min(r, g, b) > 196); };
  const file = new Int32Array(N); let tete = 0, queue = 0;
  const pousser = (i) => { if (!fond[i] && estFond(i)) { fond[i] = 1; file[queue++] = i; } };
  for (let X = 0; X < W; X++) { pousser(X); pousser((H - 1) * W + X); }
  for (let Y = 0; Y < H; Y++) { pousser(Y * W); pousser(Y * W + W - 1); }
  while (tete < queue) { const i = file[tete++], X = i % W; if (X > 0) pousser(i - 1); if (X < W - 1) pousser(i + 1); if (i >= W) pousser(i - W); if (i < N - W) pousser(i + W); }

  /* 1 bis. Fond enfermé (entre les pattes, sous la queue) : grandes zones claires et grises non reliées aux bords.
     Les reflets des yeux, petits, restent. */
  if (!dejaAlpha) {
    const vu = new Uint8Array(N);
    for (let s0 = 0; s0 < N; s0++) {
      if (fond[s0] || vu[s0] || !estFond(s0)) continue;
      tete = 0; queue = 0; file[queue++] = s0; vu[s0] = 1;
      while (tete < queue) { const i = file[tete++], X = i % W;
        for (const j of [X > 0 ? i - 1 : -1, X < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !vu[j] && !fond[j] && estFond(j)) { vu[j] = 1; file[queue++] = j; } }
      if (queue > 60) for (let k = 0; k < queue; k++) fond[file[k]] = 1;
    }
    /* Traits d'ombre au sol dessinés sous les pattes (gris, peu colorés) : Octet a sa propre ombre. */
    for (let i = 0; i < N; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], L = (r + g + b) / 3;
      if (!fond[i] && Math.max(r, g, b) - Math.min(r, g, b) < 40 && L > 130 && L < 236 && ombreSol(i)) fond[i] = 1; }
  }

  /* 2. Alpha : 0 sur le fond ; anneau de 2 px adouci et décontaminé (pas de halo gris). */
  const alpha = new Float32Array(N);
  for (let i = 0; i < N; i++) alpha[i] = fond[i] ? 0 : 1;
  if (!dejaAlpha) {
    for (let passe = 0; passe < 2; passe++) {
      const avant = alpha.slice();
      for (let Y = 1; Y < H - 1; Y++) for (let X = 1; X < W - 1; X++) {
        const i = Y * W + X; if (avant[i] < 1) continue;
        let n = 0, br = 0, bg = 0, bb = 0;
        for (const j of [i - 1, i + 1, i - W, i + W, i - W - 1, i - W + 1, i + W - 1, i + W + 1]) if (avant[j] === 0) { n++; br += d[j * 4]; bg += d[j * 4 + 1]; bb += d[j * 4 + 2]; }
        if (!n) continue;
        br /= n; bg /= n; bb /= n;
        const L = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3, Lb = (br + bg + bb) / 3;
        const a = Math.max(0, Math.min(1, (Lb - L) / Math.max(30, Lb - 110)));
        alpha[i] = a < 0.04 ? 0 : a + 1e-6 - (a === 1 ? 1e-6 : 0);
        if (a > 0.04 && a < 1) for (const [k, bk] of [[0, br], [1, bg], [2, bb]]) d[i * 4 + k] = Math.max(0, Math.min(255, (d[i * 4 + k] - (1 - a) * bk) / a));
      }
    }
  }
  for (let i = 0; i < N; i++) d[i * 4 + 3] = Math.round(d[i * 4 + 3] * alpha[i]);

  /* 3. Taches (8-connexes) de pixels visibles. */
  const lab = new Int32Array(N).fill(-1), taches = [];
  for (let s = 0; s < N; s++) {
    if (lab[s] >= 0 || d[s * 4 + 3] < 24) continue;
    const id = taches.length, t = { id, n: 0, x0: W, y0: H, x1: 0, y1: 0, sx: 0, sy: 0 };
    tete = 0; queue = 0; file[queue++] = s; lab[s] = id;
    while (tete < queue) {
      const i = file[tete++], X = i % W, Y = (i / W) | 0;
      t.n++; t.sx += X; t.sy += Y; if (X < t.x0) t.x0 = X; if (X > t.x1) t.x1 = X; if (Y < t.y0) t.y0 = Y; if (Y > t.y1) t.y1 = Y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const XX = X + dx, YY = Y + dy; if (XX < 0 || YY < 0 || XX >= W || YY >= H) continue;
        const j = YY * W + XX; if (lab[j] < 0 && d[j * 4 + 3] >= 24) { lab[j] = id; file[queue++] = j; }
      }
    }
    t.cx = t.sx / t.n; t.cy = t.sy / t.n; taches.push(t);
  }

  /* 4. Une pose par case : la plus grande tache, plus les éclats situés dans sa boîte (moustaches, reflets). */
  const poses = POSES.map((nom, k) => {
    const lig = k >> 2, col = k & 3;
    const dansCase = taches.filter((t) => ((t.cy / H) * 2 | 0) === lig && ((t.cx / W) * 4 | 0) === col);
    const p = dansCase.sort((a, b) => b.n - a.n)[0];
    const ids = new Set([p.id]);
    for (const t of dansCase) if (t !== p && t.n > 12 && t.cx > p.x0 && t.cx < p.x1 && t.cy > p.y0 && t.cy < p.y1 - (p.y1 - p.y0) * 0.06) ids.add(t.id);
    let sx = 0, sy = 0, n = 0;
    for (let Y = p.y0; Y <= p.y1; Y++) for (let X = p.x0; X <= p.x1; X++) { const i = Y * W + X; if (ids.has(lab[i])) { sx += X; sy += Y; n++; } }
    return { nom, ids, x0: p.x0, y0: p.y0, x1: p.x1, y1: p.y1, cx: sx / n, cy: sy / n, ecartees: dansCase.filter((t) => !ids.has(t.id) && t.n > 40).length };
  });

  /* 5. Ancre de chaque pose dans la planche source, puis une seule échelle pour les 8. */
  for (const p of poses) {
    const [ax, ay, rep] = ANCRES[p.nom] || [128, 242, 'pieds'];
    p.ax = ax; p.ay = ay;
    p.sxA = p.cx;
    p.syA = rep === 'pieds' ? p.y1 : rep === 'centre' ? (p.y0 + p.y1) / 2 : p.y0 + (p.y1 - p.y0) * BASSIN;
  }
  const M = 3;
  const echelle = Math.min(...poses.filter((p) => p.nom !== 'sit_edge').flatMap((p) => [
    (p.ax - M) / Math.max(1, p.sxA - p.x0), (256 - M - p.ax) / Math.max(1, p.x1 - p.sxA),
    (p.ay - M) / Math.max(1, p.syA - p.y0), (256 - M - p.ay) / Math.max(1, p.y1 - p.syA)
  ]));

  const assise = poses.find((p) => p.nom === 'sit_edge');
  assise.ay = Math.min(205, Math.floor(256 - M - (assise.y1 - assise.syA) * echelle));
  const atlas = new OffscreenCanvas(1024, 512), ax = atlas.getContext('2d');
  ax.imageSmoothingEnabled = true; ax.imageSmoothingQuality = 'high';
  const frames = {};
  poses.forEach((p, k) => {
    const w = p.x1 - p.x0 + 1, h = p.y1 - p.y0 + 1;
    const tmp = new OffscreenCanvas(w, h), tx = tmp.getContext('2d'), part = tx.createImageData(w, h);
    for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
      const i = (p.y0 + Y) * W + p.x0 + X, o = (Y * w + X) * 4;
      if (!p.ids.has(lab[i]) && !(d[i * 4 + 3] > 0 && d[i * 4 + 3] < 24 && lab[i] < 0)) continue;
      part.data[o] = d[i * 4]; part.data[o + 1] = d[i * 4 + 1]; part.data[o + 2] = d[i * 4 + 2]; part.data[o + 3] = d[i * 4 + 3];
    }
    tx.putImageData(part, 0, 0);
    const fx = (k & 3) * 256, fy = (k >> 2) * 256;
    ax.drawImage(tmp, fx + p.ax - (p.sxA - p.x0) * echelle, fy + p.ay - (p.syA - p.y0) * echelle, w * echelle, h * echelle);
    frames[p.nom] = { x: fx, y: fy, w: 256, h: 256, ancre: [p.ax, p.ay] };
  });
  if (debug) {
    ax.strokeStyle = 'rgba(255,0,0,.6)';
    for (let k = 0; k < 8; k++) { const fx = (k & 3) * 256, fy = (k >> 2) * 256, [a, b] = frames[POSES[k]].ancre; ax.strokeRect(fx + .5, fy + .5, 255, 255); ax.beginPath(); ax.moveTo(fx, fy + b + .5); ax.lineTo(fx + 256, fy + b + .5); ax.moveTo(fx + a + .5, fy); ax.lineTo(fx + a + .5, fy + 256); ax.stroke(); }
  }
  const blob = await atlas.convertToBlob({ type: 'image/webp', quality: 0.86 });
  const octets = new Uint8Array(await blob.arrayBuffer());
  let bin = ''; for (let i = 0; i < octets.length; i += 0x8000) bin += String.fromCharCode(...octets.subarray(i, i + 0x8000));
  return { webp: btoa(bin), frames, echelle, dejaAlpha, ecartees: poses.map((p) => p.nom + ':' + p.ecartees).join(' '), source: [W, H] };
}, { url: `data:image/${type};base64,` + fs.readFileSync(source).toString('base64'), POSES, ANCRES, BASSIN, debug });
await navigateur.close();

fs.mkdirSync(sortie, { recursive: true });
const nom = debug ? 'octet-atlas-debug.webp' : 'octet-atlas.webp';
fs.writeFileSync(path.join(sortie, nom), Buffer.from(resultat.webp, 'base64'));
if (!debug) fs.writeFileSync(path.join(sortie, 'octet-atlas.json'), JSON.stringify({ image: 'octet-atlas.webp', frameW: 256, frameH: 256, echelle: +resultat.echelle.toFixed(4), frames: resultat.frames }, null, 1) + '\n');
console.log(`${nom} : ${Math.round(fs.statSync(path.join(sortie, nom)).size / 1024)} Ko, source ${resultat.source.join('×')}, échelle ${resultat.echelle.toFixed(3)}, fond ${resultat.dejaAlpha ? 'transparent d’origine' : 'détouré'}, éclats écartés ${resultat.ecartees}`);
