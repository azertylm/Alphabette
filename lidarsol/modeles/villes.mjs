/**
 * Les sept îles. Langage commun : le béton blanc et les courbes de Jean Balladur à La Grande-Motte
 * (pyramides, claustras, pilotis), poussé vers une ville du futur posée sur l'eau.
 * Chaque île est un anneau autour d'un lagon ; un plateau tournant porte les objets, un bâtiment signature ferme le fond.
 */
import * as T from 'three';
import { Atelier, ARGENT, autour, cercle, lum, OR, sens } from './outils.mjs';

const PI = Math.PI, BETON = ['#f3ebe0', 0, 0.12], OMBRE = ['#d9cdbf', 0, 0.1], SABLE = ['#efd3a4', 0, 0], VERRE = ['#14304f', 0, 1], NUIT = ['#1b2350', 0, 0.35], PIN = ['#3f8f5c', 0, 0.05], PIN2 = ['#2f7a55', 0, 0.05], TRONC = ['#8a5a3c', 0, 0], HERBE = ['#7fb069', 0, 0], TERRE = ['#d9825b', 0, 0.1];
const LAMPE = ['#ffa654', 1, 0.3], FENETRE = ['#ff8428', 0.95, 0.6];
/** Hasard toujours identique d'une cuisson à l'autre. */
const hasard = (g) => () => ((g = (g * 16807) % 2147483647) / 2147483647);

class Ville extends Atelier {
  constructor(R, accent, g = 7) { super(); this.R = R; this.accent = accent; this.al = hasard(g); this.biseau = 0.05; this.brillance = 0.12; this.eco = true; }
  /** Pin parasol : trois coussins plats sur un tronc penché. */
  pin(x, z, h = 2.4, y = 0.62) { const p = (this.al() - 0.5) * 0.5, c = this.al() > 0.5 ? PIN : PIN2, r = 0.62 + this.al() * 0.3; this.tube([[x, y - 0.1, z], [x + p * 0.4, y + h * 0.5, z], [x + p, y + h, z]], 0.075, TRONC, 8); for (const [dx, dy, dz, e] of [[0, 0.1, 0, 1], [0.55, -0.08, 0.2, 0.66], [-0.5, -0.05, -0.15, 0.7], [0.05, 0.02, 0.5, 0.55]]) this.coussin(x + p + dx * r, y + h + dy, z + dz * r, r * e, c); return this; }
  coussin(x, y, z, r, c) { const g = new T.SphereGeometry(r, 12, 7); g.scale(1, 0.5, 1); return this.pose(g, c, x, y, z, 0, 0, 0, 1.2); }
  boule(x, y, z, r, c) { const g = new T.SphereGeometry(r, r > 0.3 ? 20 : 10, r > 0.3 ? 12 : 7); return this.pose(g, c, x, y, z, 0, 0, 0, 1.2); }
  /** Lampadaire à globe, comme sur les quais des années 70. */
  lampe(x, z, h = 1.25, y = 0.62) { this.cy(0.035, 0.05, h, NUIT, x, y + h / 2, z, 0, 0, 0, 10); return this.boule(x, y + h + 0.13, z, 0.16, LAMPE); }
  /** Voilier. */
  voilier(x, z, e, a) { return this.g(x, 0, z, 0, a, 0, e, () => { this.tl([[0, -0.12], [0.35, -0.08], [0.5, 0.16], [0.46, 0.18], [0, 0.1]], BETON); this.cy(0.02, 0.03, 2.1, NUIT, 0, 1.15, 0, 0, 0, 0, 8).f([[0.05, 0.3], [1.0, 0.35], [0.05, 2.1]], 0.03, BETON).f([[-0.06, 0.35], [-0.65, 0.4], [-0.06, 1.8]], 0.03, this.accent); }); }
  /** L'anneau : quai en gradins, lagon au centre, rails du plateau tournant. */
  anneau() {
    const R = this.R, i = R - 1.35, o = R + 1.75, p = [[i - 0.5, -0.6], [i - 0.5, 0.1], [i - 0.44, 0.16], [i - 0.24, 0.16], [i - 0.2, 0.2], [i - 0.2, 0.36], [i - 0.14, 0.42], [i, 0.42], [i, 0.56], [i + 0.06, 0.62], [o - 0.06, 0.62], [o, 0.56]];
    for (let k = 0; k < 4; k++) p.push([o + k * 0.34, 0.5 - k * 0.15], [o + k * 0.34 + 0.29, 0.5 - k * 0.15], [o + k * 0.34 + 0.34, 0.45 - k * 0.15]); p.push([o + 1.4, -0.6]);
    this.pose(new T.LatheGeometry(sens(p), 128), BETON, 0, 0, 0, 0, 0, 0, 0.5);
    this.to(o - 0.28, 0.022, this.accent, 0, 0.62, 0, PI / 2, 0, 0, PI * 2, 100).to(i + 0.14, 0.02, this.accent, 0, 0.62, 0, PI / 2, 0, 0, PI * 2, 90);
    // liseré lumineux sous la margelle du lagon
    this.to(i - 0.47, 0.035, LAMPE, 0, 0.02, 0, PI / 2, 0, 0, PI * 2, 96); return this;
  }
  /** Terre ferme derrière l'anneau : trois terrasses aux courbes libres. */
  terre(prof = 11, larg = 11) {
    const R = this.R, bord = (k) => { const pts = []; for (let i = 0; i < 64; i++) { const t = (i / 64) * 2 * PI, r = 1 + 0.07 * Math.sin(3 * t + R) + 0.05 * Math.sin(5 * t + 1); pts.push(new T.Vector2(larg * k * r * Math.cos(t), (prof * 0.62) * k * r * Math.sin(t))); } return pts; };
    const plaque = (k, y0, y1, c, dz) => { const g = new T.ExtrudeGeometry(new T.Shape(new T.SplineCurve([...bord(k), bord(k)[0]]).getPoints(150)), { depth: y1 - y0, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2, curveSegments: 1 }); g.rotateX(-PI / 2); this.pose(g, c, 0, y0, -R - prof * 0.52 + dz, 0, 0, 0, 0.7); };
    plaque(1.07, -0.6, 0.06, SABLE, 0); plaque(0.97, -0.3, 0.34, BETON, 0); plaque(0.9, 0.2, 0.62, BETON, -0.1); return this;
  }
  jardin(x, z, w, d) { this.b(w, 0.22, d, BETON, x, 0.7, z).b(w - 0.18, 0.1, d - 0.18, HERBE, x, 0.8, z); return this; }
  tl2(p, c, ...r) { return this.tl(p, c, ...r); }
  /** Pyramide habitée : bandeaux blancs ondulés aux angles ronds, loggias en retrait, fenêtres allumées. */
  pyramide(x, z, w, etages, d, courbe, a = 0, pas = 0.5) {
    return this.g(x, 0.62, z, 0, a, 0, 1, () => { for (let i = 0; i < etages; i++) {
      const t = i / etages, [g, r] = courbe(t), W = Math.max(0.9, w * (r - g)), cx = w * ((g + r) / 2 - 0.5), D = d * (1 - t * 0.4), y = i * pas, n = Math.max(1, Math.round(W / 1.15)), dec = i % 2 ? 0.5 : 0;
      const contour = (e) => { const k = Math.min(D * 0.5, W * 0.5) * 0.55, x0 = cx - W / 2 - e, x1 = cx + W / 2 + e, z1 = D / 2 + e, p = [], m = n * 6; for (let q = 0; q <= m; q++) { const u = q / m, xx = x0 + k + (x1 - x0 - 2 * k) * u; p.push([xx, z1 + 0.11 * Math.sin((u * n + dec) * 2 * PI) * Math.sin(u * PI) ** 0.5]); } for (let q = 1; q < 6; q++) { const f = (q / 6) * PI / 2; p.push([x1 - k + k * Math.sin(f), z1 - k + k * Math.cos(f)]); } p.push([x1, z1 - k], [x1, -z1], [x0, -z1], [x0, z1 - k]); for (let q = 1; q < 6; q++) { const f = (q / 6) * PI / 2; p.push([x0 + k - k * Math.cos(f), z1 - k + k * Math.sin(f)]); } return p.map(([X, Z]) => new T.Vector2(X, -Z)); };
      const plaque = (e, h, y0, c, pli) => { const s = new T.ExtrudeGeometry(new T.Shape(contour(e)), { depth: h, bevelEnabled: false }); s.rotateX(-PI / 2); this.pose(s, c, 0, y0, 0, 0, 0, 0, pli); };
      plaque(-0.2, pas - 0.2, y, VERRE, 0.9); plaque(0, 0.23, y + pas - 0.23, BETON, 0.7);
      for (let k = 0; k <= n; k++) { const u = cx - W / 2 + 0.3 + ((W - 0.6) * k) / n; this.b(0.07, pas - 0.2, 0.3, BETON, u, y + (pas - 0.22) / 2, D / 2 - 0.16); }
      for (let k = 0; k < n; k++) if (this.al() < 0.46) { const l = ((W - 0.6) / n) * (0.35 + 0.45 * this.al()); this.b(l, (pas - 0.23) * 0.8, 0.03, FENETRE, cx - W / 2 + 0.3 + ((W - 0.6) / n) * (k + 0.5), y + (pas - 0.23) * 0.5, D / 2 - 0.1 - 0.02); }
    } const [g, r] = courbe(1), X = w * ((g + r) / 2 - 0.5), Y = etages * pas; this.cy(0.34, 0.42, 0.34, BETON, X, Y + 0.17, 0).cy(0.02, 0.05, 1.3, NUIT, X, Y + 0.9, 0).boule(X, Y + 1.55, 0, 0.09, LAMPE); }); }
  /** Arcade parabolique, posée sur un arc de cercle. */
  arche(w, h, e, c, x, y, z, ry) { const p = []; for (let k = 0; k <= 22; k++) { const u = (k / 22) * 2 - 1; p.push([u * w * 0.4, h * 0.86 * (1 - u * u * u * u)]); } return this.f([[-w / 2, 0], [-w * 0.4, 0], ...p.slice(1, -1), [w * 0.4, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].reverse(), e, c, x, y, z, 0, ry, 0); }
}

const quais = (a, n = 9) => { autour(n, (t) => { if (Math.sin(t) > 0.62 || Math.sin(t) < -0.55) return; a.lampe((a.R + 1.35) * Math.cos(t), (a.R + 1.35) * Math.sin(t)); }, PI / n); for (const s of [-1, 1]) { a.jardin(s * (a.R + 2.3), -a.R * 0.62 - 1.2, 1.3, 1.9); a.pin(s * (a.R + 2.3), -a.R * 0.62 - 1.3, 2.5, 0.8).pin(s * (a.R + 2.75), -a.R * 0.62 - 2.4, 1.9, 0.62); } return a; };
const pente = (g, d, c = 1.35) => (t) => [g * t ** c, 1 - d * t ** c];

export const ILES = {
  // 1. Le quotidien : la ville des pyramides
  0: (a) => { a.anneau().terre(12, 11.5); const z = -a.R - 6.2; a.pyramide(-0.9, z, 9.2, 17, 3.0, (t) => [0.60 * t ** 0.72, 1 - 0.27 * t ** 2.1], 0.10); a.pyramide(6.9, z - 0.9, 6.0, 10, 2.6, (t) => [0.16 * t ** 1.8, 1 - 0.60 * t ** 0.75], -0.28); a.pyramide(-8.2, z + 0.5, 5.2, 8, 2.5, (t) => [0.56 * t ** 0.8, 1 - 0.18 * t ** 1.8], 0.42); quais(a); a.pin(2.9, z + 2.4, 2.2).pin(-4.6, z + 2.6, 2.6).pin(9.3, z + 1.2, 1.8); a.voilier(-a.R - 7.6, 1.2, 1.15, 0.5).voilier(a.R + 7.4, 3.0, 0.9, -0.6); },
  // 2. Vos droits : la rotonde aux arcades
  1: (a) => { a.anneau().terre(12, 11); const z = -a.R - 6.4; a.g(0, 0.62, z, 0, 0, 0, 1, () => {
      a.cy(4.7, 4.9, 0.3, BETON, 0, 0.15, 0).cy(4.3, 4.4, 0.24, BETON, 0, 0.4, 0); const n = 18; autour(n, (t) => a.arche(1.42, 2.7, 0.3, BETON, 3.95 * Math.sin(t), 0.5, 3.95 * Math.cos(t), t)); autour(n, (t, i) => { if (i % 2) a.b(0.6, 1.5, 0.06, FENETRE, 2.95 * Math.sin(t), 1.35, 2.95 * Math.cos(t), 0, t, 0); }); a.cy(3.0, 3.0, 2.9, VERRE, 0, 1.9, 0);
      a.pose(new T.LatheGeometry(sens([[4.25, 3.15], [4.32, 3.22], [4.32, 3.5], [4.2, 3.6], [3.1, 3.66], [3.06, 3.9]]), 72), BETON, 0, 0, 0, 0, 0, 0, 0.5); a.to(4.33, 0.05, a.accent, 0, 3.36, 0, PI / 2, 0, 0, PI * 2, 80);
      autour(20, (t) => a.b(0.1, 0.62, 0.22, BETON, 2.95 * Math.sin(t), 4.05, 2.95 * Math.cos(t), 0, t, 0)); a.cy(2.75, 2.75, 0.7, LAMPE, 0, 4.0, 0); a.tl([[3.05, 4.3], [2.95, 5.0], [2.3, 5.95], [1.2, 6.55], [0.3, 6.75], [0, 6.78]], BETON); a.cy(0.3, 0.42, 0.5, OR, 0, 6.95, 0).cy(0.03, 0.09, 1.4, OR, 0, 7.8, 0); });
    for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) a.b(0.9, 0.5 + k * 0.0, 0.9, BETON, s * (6.4 + k * 1.15), 0.86, z + 0.6 + k * 0.3).b(0.5, 2.6 - k * 0.35, 0.5, BETON, s * (6.4 + k * 1.15), 2.2 - k * 0.17, z + 0.6 + k * 0.3); a.pin(s * 5.6, z + 3.2, 2.4); } quais(a); a.voilier(a.R + 7.8, -1, 1.1, 0.3); },
  // 3. Les intelligences : les tours-mémoire
  2: (a) => { a.anneau().terre(12, 12); const z = -a.R - 6.2, tour = (x, dz, h, r, l) => a.g(x, 0.62, z + dz, () => { a.cy(r, r * 1.02, h, NUIT, 0, h / 2, 0); for (let y = 0.35; y < h - 0.2; y += 0.62) a.to(r + 0.02, 0.06, BETON, 0, y, 0, PI / 2, 0, 0, PI * 2, 26); autour(3, (t) => a.b(0.09, h - 0.5, 0.09, [l, 1, 0.3], (r + 0.05) * Math.sin(t), h / 2, (r + 0.05) * Math.cos(t)), 0.35); a.cy(r * 1.25, r * 1.1, 0.2, BETON, 0, h + 0.1, 0).tl([[r, 0], [r * 0.95, r * 0.4], [r * 0.6, r * 0.8], [0, r * 0.95]], BETON, 0, h + 0.18, 0).boule(0, h + r + 0.42, 0, 0.2, [l, 1, 0.3]); });
      tour(-0.4, 0, 8.2, 1.25, '#b18bff'); tour(3.1, -0.9, 6.1, 1.0, '#6fe3ff'); tour(-4.1, -0.5, 5.2, 1.05, '#ff9bd0'); tour(6.4, 0.5, 4.1, 0.85, '#b18bff'); tour(-7.3, 0.6, 3.4, 0.85, '#6fe3ff');
      for (const [x0, y0, x1, y1, d] of [[-0.4, 4.6, 3.1, 4.3, -0.45], [-4.1, 3.6, -0.4, 5.6, -0.2], [3.1, 2.9, 6.4, 2.8, -0.2], [-7.3, 2.3, -4.1, 2.6, 0]]) a.tube([[x0, y0, z + d], [(x0 + x1) / 2, (y0 + y1) / 2 + 0.55, z + d + 0.2], [x1, y1, z + d]], 0.2, BETON, 16); quais(a); a.pin(-2.4, z + 2.8, 2.0).pin(4.9, z + 2.6, 2.4); a.voilier(-a.R - 7.6, 0, 1, 0.7); },
  // 4. Infos et médias : la tour d'émission et ses paraboles
  3: (a) => { a.anneau().terre(12, 11); const z = -a.R - 6.0; a.g(-1.2, 0.62, z, () => { a.tl([[1.5, 0], [0.75, 1.6], [0.5, 4.0], [0.46, 6.2]], BETON); for (const [y, r, h] of [[4.5, 1.9, 0.34], [5.35, 2.35, 0.44], [6.2, 1.5, 0.3]]) { a.cy(r * 0.93, r * 0.6, h * 1.1, VERRE, 0, y, 0).cy(r, r, 0.14, BETON, 0, y + h * 0.62, 0).to(r - 0.05, 0.05, y > 5 && y < 6 ? LAMPE : a.accent, 0, y + h * 0.4, 0, PI / 2, 0, 0, PI * 2, 60); } a.cy(0.09, 0.3, 2.8, BETON, 0, 7.7, 0).cy(0.03, 0.06, 1.3, a.accent, 0, 9.6, 0).boule(0, 10.3, 0, 0.13, ['#ff5a4d', 1, 0.3]); });
      const para = (x, dz, e, ry) => a.g(x, 0.62, z + dz, 0, ry, 0, e, () => { a.cy(0.5, 0.75, 0.9, BETON, 0, 0.45, 0).g(0, 1.7, 0, 0.75, 0, 0, () => { a.tl([[0, 0], [0.6, 0.08], [1.2, 0.36], [1.62, 0.82], [1.56, 0.86], [1.12, 0.44], [0.58, 0.16], [0, 0.08]], BETON); autour(3, (t) => a.tube([[1.2 * Math.cos(t), 0.4, 1.2 * Math.sin(t)], [0, 1.5, 0]], 0.03, NUIT, 4)); a.boule(0, 1.55, 0, 0.16, a.accent); }); }); para(4.4, 0.6, 1.35, 0.5); para(7.6, -0.6, 0.95, 0.9); para(-6.3, 0.5, 1.15, -0.5);
      a.g(1.6, 0.62, z - 2.4, () => { a.b(5.6, 2.5, 0.8, BETON, 0, 1.25, 0); for (let k = 0; k < 9; k++) a.b(0.44, 1.7, 0.1, k % 3 ? VERRE : FENETRE, -2.4 + k * 0.6, 1.3, 0.4); }); quais(a); a.pin(-8.6, z + 1.4, 2.1).pin(2.2, z + 2.9, 1.9); a.voilier(a.R + 7.2, 1, 1.05, -0.4); },
  // 5. Les jeux : la fête au bord de l'eau (la grande roue tourne : voir ROUE)
  4: (a) => { a.anneau().terre(13, 13); const z = -a.R - 6.4; a.g(-2.2, 0.62, z, () => { for (const s of [-1, 1]) for (const k of [-1, 1]) a.tube([[k * 1.9, 0, s * 0.9], [0, 4.6, s * 0.42]], 0.13, BETON, 4); a.cy(0.26, 0.26, 1.3, a.accent, 0, 4.6, 0, PI / 2); a.b(5, 0.3, 2.6, BETON, 0, 0.1, 0); });
      const cab = (x, dz, c, e = 1) => a.g(x, 0.62, z + dz, 0, 0, 0, e, () => { a.cy(1.0, 1.0, 1.3, BETON, 0, 0.65, 0); autour(12, (t, i) => a.b(0.28, 1.0, 0.06, i % 2 ? c : FENETRE, 0.99 * Math.sin(t), 0.66, 0.99 * Math.cos(t), 0, t, 0)); a.tl([[1.35, 1.3], [1.28, 1.44], [0.7, 1.95], [0.22, 2.5], [0, 2.8]], c); a.boule(0, 2.85, 0, 0.13, LAMPE); }); cab(4.0, 1.0, '#ff5fa8', 1.15); cab(6.9, 0, '#ff9d0a', 0.95); cab(-7.6, 0.6, '#12b9ac', 1.1);
      for (const [x, y, c] of [[2.7, 0, '#a05bff'], [3.75, 0, '#2f7bff'], [4.8, 0, '#ff4d3d'], [3.2, 1, '#ff9d0a'], [4.25, 1, '#12b9ac'], [3.75, 2, '#ff5fa8']]) a.b(1, 1, 1, [c, 0, 0.6], x + 5.6, 1.12 + y, z - 1.7, 0, 0.1, 0); quais(a); a.pin(1.6, z + 2.8, 2.2).pin(-5.4, z + 2.9, 2.0); a.voilier(-a.R - 7.8, 2, 1.1, 0.4); },
  // 6. La création : le musée en spirale
  5: (a) => { a.anneau().terre(12, 11); const z = -a.R - 6.2; a.g(-0.6, 0.62, z, () => { a.b(8.6, 0.9, 4.2, BETON, 0.6, 0.45, 0.2); for (let k = 0; k < 8; k++) a.b(0.6, 0.5, 0.08, k % 2 ? VERRE : FENETRE, -2.7 + k * 0.95, 0.5, 2.3); for (let i = 0; i < 5; i++) { const r = 2.05 + i * 0.27, y = 0.95 + i * 0.92; a.cy(r - 0.28, r - 0.36, 0.42, i % 2 ? VERRE : FENETRE, 0, y + 0.18, 0).pose(new T.LatheGeometry(sens([[r - 0.5, y + 0.36], [r - 0.06, y + 0.36], [r, y + 0.42], [r + 0.1, y + 0.9], [r + 0.05, y + 0.95], [r - 0.5, y + 0.95]]), 64), BETON, 0, 0, 0, 0, 0, 0, 0.55); } a.tl([[2.7, 5.5], [1.6, 6.1], [0, 6.35]], VERRE); });
      const crayon = (x, dz, h, c, i) => a.g(x, 0.62, z + dz, 0, 0.3, i, 1, () => a.cy(0.42, 0.42, h, c, 0, h / 2, 0, 0, 0, 0, 6).cy(0.05, 0.42, 0.95, '#f0cfa0', 0, h + 0.47, 0, 0, 0, 0, 6).cy(0.0, 0.14, 0.3, NUIT, 0, h + 0.86, 0, 0, 0, 0, 6)); crayon(5.3, 0.6, 4.6, a.accent, -0.05); crayon(6.6, -0.2, 3.5, '#2f7bff', 0.04); crayon(-6.1, 0.4, 3.9, '#12b9ac', 0.06); quais(a); a.pin(-4.2, z + 3.0, 2.2).pin(7.9, z + 1.6, 1.9); a.voilier(a.R + 7.4, 0, 1.1, 0.2); },
  // 7. Le temps et l'espace : l'observatoire (la sphère armillaire tourne : voir ROUE)
  6: (a) => { a.anneau().terre(12, 11); const z = -a.R - 6.2; a.g(3.4, 0.62, z, () => { a.cy(2.5, 2.7, 1.9, BETON, 0, 0.95, 0).to(2.55, 0.07, a.accent, 0, 1.85, 0, PI / 2, 0, 0, PI * 2, 60); autour(16, (t, i) => a.b(0.34, 0.95, 0.08, i % 3 ? VERRE : FENETRE, 2.6 * Math.sin(t), 0.95, 2.6 * Math.cos(t), 0, t, 0)); const g = new T.SphereGeometry(2.45, 56, 24, 0, PI * 2, 0, PI / 2); a.pose(g, BETON, 0, 1.95, 0, 0, 0, 0, 1.2); a.b(0.62, 2.55, 2.5, VERRE, 0.0, 3.05, 1.12, -0.35, 0, 0); a.g(0, 3.1, 1.1, 0.95, 0, 0, () => a.cy(0.3, 0.36, 2.6, ARGENT, 0, 1.0, 0).cy(0.42, 0.36, 0.3, a.accent, 0, 2.3, 0)); });
      a.g(-3.3, 0.62, z + 0.3, () => { a.cy(2.1, 2.3, 0.35, BETON, 0, 0.17, 0).cy(0.32, 0.9, 1.3, BETON, 0, 0.9, 0); }); for (const [x, dz, h] of [[7.4, 0.8, 1.7], [-7.4, 0.4, 2.2], [-8.3, 1.4, 1.4]]) a.cy(0.7, 0.8, h, BETON, x, 0.62 + h / 2, z + dz).tl([[0.72, 0], [0.62, 0.4], [0.3, 0.66], [0, 0.72]], a.accent, x, 0.62 + h, z + dz); quais(a); a.pin(0.2, z + 3.0, 2.1).pin(-5.9, z + 2.6, 2.3); a.voilier(-a.R - 7.4, 1, 1, 0.5); },
};
/** Pièces mobiles, centrées sur leur axe. */
export const MOBILES = {
  // Grande roue (île des jeux) : tourne autour de z
  roue: (a) => { a.biseau = 0.05; a.brillance = 0.4; for (const s of [-0.34, 0.34]) { a.to(3.5, 0.09, BETON, 0, 0, s, 0, 0, 0, PI * 2, 90).to(2.7, 0.05, BETON, 0, 0, s, 0, 0, 0, PI * 2, 80); autour(12, (t) => a.tube([[0.2 * Math.cos(t), 0.2 * Math.sin(t), s], [3.5 * Math.cos(t), 3.5 * Math.sin(t), s]], 0.035, BETON, 2)); } autour(12, (t, i) => { a.boule(3.62 * Math.cos(t + 0.26), 3.62 * Math.sin(t + 0.26), 0, 0.1, LAMPE); a.cy(0.36, 0.3, 0.52, ['#ff5fa8', '#ff9d0a', '#12b9ac', '#2f7bff'][i % 4], 3.5 * Math.cos(t), 3.5 * Math.sin(t), 0, PI / 2).cy(0.05, 0.05, 0.8, ARGENT, 3.5 * Math.cos(t), 3.5 * Math.sin(t), 0, PI / 2); }); },
  // Sphère armillaire (île du temps)
  sphere: (a) => { a.brillance = 0.6; a.to(2.1, 0.09, OR, 0, 0, 0, PI / 2, 0, 0, PI * 2, 90).to(2.1, 0.07, OR, 0, 0, 0, 0.4, 0, 0, PI * 2, 90).to(1.85, 0.07, OR, 0, 0, 0, 0, PI / 2, 0, PI * 2, 90).to(1.6, 0.13, '#5b63d6', 0, 0, 0, 1.15, 0.5, 0, PI * 2, 90).boule(0, 0, 0, 0.55, LAMPE).boule(1.35, 0.3, 0.4, 0.16, '#2f7bff').boule(-0.9, -0.5, 0.7, 0.13, '#ff7a4d'); },
};
/** Plateau tournant et socle des objets (par rayon). */
export const plateau = (a, R) => { a.brillance = 0.35; const i = R - 1.12, o = R + 1.12; a.pose(new T.LatheGeometry(sens([[i, 0.55], [i, 0.68], [i + 0.05, 0.72], [o - 0.05, 0.72], [o, 0.68], [o, 0.55]]), 120), ['#2a2f6b', 0, 0.75], 0, 0, 0, 0, 0, 0, 0.6); for (const r of [i + 0.13, o - 0.13]) a.to(r, 0.022, ['#ff8420', 1, 0.3], 0, 0.72, 0, PI / 2, 0, 0, PI * 2, 110); };
export const SOCLE = (a) => { a.pose(new T.LatheGeometry(sens([[0, 0.44], [0.54, 0.44], [0.6, 0.42], [0.63, 0.36], [0.6, 0.1], [0.66, 0.03], [0.68, 0]]), 60), ['#f6efe5', 0, 0.55], 0, 0, 0, 0, 0, 0, 0.8); a.to(0.625, 0.022, ['#ff8420', 1, 0.3], 0, 0.08, 0, PI / 2, 0, 0, PI * 2, 60); };
/** Pont courbe entre deux îles : tablier d'un seul tenant, garde-corps, piles et lampadaires. */
export const pont = (a, de, vers) => {
  const c = new T.QuadraticBezierCurve3(new T.Vector3(...de), new T.Vector3((de[0] + vers[0]) / 2 + (vers[0] > de[0] ? 9 : -9), 1.1, (de[2] + vers[2]) / 2), new T.Vector3(...vers)), n = 44, sec = [[-0.68, -0.1], [0.68, -0.1], [0.68, 0.26], [0.6, 0.26], [0.6, 0.06], [-0.6, 0.06], [-0.6, 0.26], [-0.68, 0.26]], v = [];
  const pt = (i, k) => { const p = c.getPoint(i / n), t = c.getTangent(i / n), l = Math.hypot(t.x, t.z), [u, h] = sec[k % sec.length]; return [p.x + (t.z / l) * -u, p.y + h, p.z + (t.x / l) * u]; };
  for (let i = 0; i < n; i++) for (let k = 0; k < sec.length; k++) { const A = pt(i, k), B = pt(i, k + 1), C = pt(i + 1, k + 1), D = pt(i + 1, k); v.push(...A, ...C, ...B, ...A, ...D, ...C); }
  a.pose(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)), BETON, 0, 0, 0, 0, 0, 0, 0.5);
  for (let i = 0; i < 12; i++) { const p = c.getPoint((i + 0.5) / 12), t = c.getTangent((i + 0.5) / 12); a.cy(0.46, 0.2, 1.7, BETON, p.x, p.y - 0.92, p.z, 0, 0, 0, 14); a.lampe(p.x + 0.64 * t.z, p.z - 0.64 * t.x, 0.9, p.y); }
};
export { Ville, cercle, lum };
