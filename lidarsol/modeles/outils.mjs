/** Petite boîte à outils de modelage : formes pleines à facettes, fusionnées en un seul maillage coloré. */
import * as T from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const C = '#e8ebfa', G = '#2a2d5c', N = '#14153a', S = '#ff9d0a', V = '#7fd4ff', R = '#ff4d3d', L = '#93cf1f', B = '#2f7bff', P = '#a05bff', M = '#12c2b0', O = '#ff7a2e', K = '#ff5fa8', W = '#c98a4b';
/** Couleur lumineuse (elle éclaire par elle-même). */
export const lum = (c, g = 0.85) => [c, g];

/** Matières : [couleur, lueur, brillance]. Brillance 0…1 = satiné → verni ; 2 = métal poli. */
export const mat = (c, brillance, lueur = 0) => [c, lueur, brillance];

/** Boîte aux arêtes douces : les faces restent planes, les biseaux arrondissent la lumière (44 triangles seulement). */
function boite(w, h, d, k) {
  const X = w / 2, Y = h / 2, Z = d / 2, x = X - k, y = Y - k, z = Z - k, pos = [], nor = [], idx = [], cle = new Map();
  const som = (sx, sy, sz, axe) => { const id = `${sx}${sy}${sz}${axe}`; if (!cle.has(id)) { cle.set(id, pos.length / 3); pos.push(sx * (axe === 0 ? X : x), sy * (axe === 1 ? Y : y), sz * (axe === 2 ? Z : z)); nor.push(axe === 0 ? sx : 0, axe === 1 ? sy : 0, axe === 2 ? sz : 0); } return cle.get(id); };
  const tri = (a, b, c) => { const P = (i) => new T.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]), A = P(a), n = P(b).sub(A).cross(P(c).sub(A)); if (n.dot(A.clone().add(P(b)).add(P(c))) < 0) idx.push(a, c, b); else idx.push(a, b, c); };
  const quad = (a, b, c, e) => { tri(a, b, c); tri(a, c, e); };
  for (const s of [-1, 1]) {
    quad(som(s, -1, -1, 0), som(s, 1, -1, 0), som(s, 1, 1, 0), som(s, -1, 1, 0)); quad(som(-1, s, -1, 1), som(1, s, -1, 1), som(1, s, 1, 1), som(-1, s, 1, 1)); quad(som(-1, -1, s, 2), som(1, -1, s, 2), som(1, 1, s, 2), som(-1, 1, s, 2));
    for (const t of [-1, 1]) {
      quad(som(s, t, -1, 0), som(s, t, 1, 0), som(s, t, 1, 1), som(s, t, -1, 1)); quad(som(s, -1, t, 0), som(s, 1, t, 0), som(s, 1, t, 2), som(s, -1, t, 2)); quad(som(-1, s, t, 1), som(1, s, t, 1), som(1, s, t, 2), som(-1, s, t, 2));
      for (const u of [-1, 1]) tri(som(s, t, u, 0), som(s, t, u, 1), som(s, t, u, 2));
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g.toNonIndexed();
}

/** Profil de tour toujours parcouru dans le bon sens (la matière à gauche), sinon la lumière serait à l'envers. */
export const sens = (p) => { let s = 0; p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % p.length]; s += x * v - u * y; }); return (s < 0 ? [...p].reverse() : p).map((q) => new T.Vector2(Math.max(0, q[0]), q[1])); };

export class Atelier {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.bri = []; this.pile = [new T.Matrix4()]; }
  /** Groupe déplacé / tourné / mis à l'échelle. */
  g(x, y, z, rx, ry, rz, e, f) {
    if (typeof rx === 'function') { f = rx; rx = ry = rz = 0; e = 1; } else if (typeof e === 'function') { f = e; e = 1; }
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(e, e, e));
    this.pile.push(this.pile.at(-1).clone().multiply(m)); f(); this.pile.pop(); return this;
  }
  /** pli : angle au-delà duquel une arête reste vive (en dessous, la surface est lissée). */
  pose(geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, pli = 0.72) {
    const [hex, lueur = 0, bri = this.brillance ?? 0.55] = Array.isArray(c) ? c : [c];
    let q = geo.index ? geo.toNonIndexed() : geo.clone(); if (pli) q = toCreasedNormals(q, pli);
    q.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1))).applyMatrix4(this.pile.at(-1));
    const p = q.attributes.position.array, n = q.attributes.normal.array, k = new T.Color(hex);
    const rgb = [k.r, k.g, k.b].map((v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
    for (let i = 0; i < p.length; i += 3) { this.pos.push(p[i], p[i + 1], p[i + 2]); this.nor.push(n[i], n[i + 1], n[i + 2]); this.col.push(...rgb, Math.round(lueur * 255)); this.bri.push(bri); }
    return this;
  }
  /** Bloc aux arêtes adoucies. */
  b(w, h, d, c, x, y, z, rx, ry, rz) { return this.pose(boite(w, h, d, Math.min(Math.min(w, h, d) * 0.22, this.biseau ?? 0.07)), c, x, y, z, rx, ry, rz, 0); }
  cy(a, b, h, c, x, y, z, rx, ry, rz, n = 20) { // cylindre à bords arrondis (les prismes à moins de 9 côtés restent vifs)
    if (n < 9) return this.pose(new T.CylinderGeometry(a, b, h, n), c, x, y, z, rx, ry, rz);
    const k = Math.min(0.045, h * 0.3, Math.max(a, b) * 0.35), A = Math.max(a - k, 0), B = Math.max(b - k, 0), H = h / 2, s = this.eco ? Math.max(8, Math.min(48, Math.round(9 + 14 * Math.max(a, b)))) : Math.max(n, Math.min(56, Math.round(18 + 30 * Math.max(a, b)))), plat = this.eco && Math.max(a, b) < 0.4;
    if (plat) return this.pose(new T.CylinderGeometry(a, b, h, s), c, x, y, z, rx, ry, rz, 0.95);
    const pr = [[0, -H], [B, -H]]; if (b > k) pr.push([b - k * 0.3, -H + k * 0.3], [b, -H + k]); if (a > k) pr.push([a, H - k], [a - k * 0.3, H - k * 0.3]); pr.push([A, H], [0, H]);
    return this.pose(new T.LatheGeometry(pr.map((p) => new T.Vector2(...p)), s), c, x, y, z, rx, ry, rz, 0.95);
  }
  s(r, c, x, y, z, n = 2) { return this.pose(new T.IcosahedronGeometry(r, r > 0.5 ? 7 : r > 0.25 ? 5 : r > 0.12 ? 3 : 2), c, x, y, z, 0, 0, 0, 1.2); }
  to(R0, r, c, x, y, z, rx, ry, rz, arc = Math.PI * 2, n = 32) { return this.pose(new T.TorusGeometry(R0, r, this.eco ? (r < 0.06 ? 4 : 6) : n < 9 ? 6 : 10, this.eco ? Math.min(n, Math.round(14 + R0 * 10)) : n < 9 ? n : Math.round(Math.max(n, (n / 32) * 56)), arc), c, x, y, z, rx, ry, rz, n < 9 ? 0.72 : 1.3); }
  /** Silhouette [x,y][] découpée dans une plaque épaisse, au bord arrondi. */
  f(pts, e, c, x, y, z, rx, ry, rz, trous = [], bord = 0.05) {
    const s = new T.Shape(pts.map((p) => new T.Vector2(...p))); for (const t of trous) s.holes.push(new T.Path(t.map((p) => new T.Vector2(...p))));
    const k = Math.min(bord, e * 0.35), g = new T.ExtrudeGeometry(s, { depth: e - 2 * k + 0.0001, bevelEnabled: true, bevelThickness: k, bevelSize: k, bevelOffset: -k * 0.4, bevelSegments: this.eco ? 1 : 3 }); g.translate(0, 0, -e / 2 + k);
    return this.pose(g, c, x, y, z, rx, ry, rz, 0.62);
  }
  /** Tube le long d'une courbe, aux bouts arrondis. */
  tube(pts, r, c, n = 24, ferme = false) {
    const courbe = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), ferme); this.pose(new T.TubeGeometry(courbe, this.eco ? Math.min(n, 12) : Math.round(n * 1.5), r, this.eco ? 7 : r > 0.09 ? 14 : 8, ferme), c, 0, 0, 0, 0, 0, 0, 1.3);
    if (!ferme && !this.eco) for (const t of [0, 1]) { const p = courbe.getPoint(t); this.pose(new T.IcosahedronGeometry(r, r > 0.09 ? 3 : 1), c, p.x, p.y, p.z, 0, 0, 0, 1.3); } return this;
  }
  /** Tour de potier au profil lissé (galbes, coques, dômes). */
  tl(profil, c, x, y, z, rx, ry, rz) { const q = new T.CatmullRomCurve3(profil.map((p) => new T.Vector3(p[0], p[1], 0)), false, 'centripetal').getPoints(profil.length * (this.eco ? 3 : 7)); return this.pose(new T.LatheGeometry(sens(q.map((p) => [p.x, p.y])), this.eco ? 30 : 52), c, x, y, z, rx, ry, rz, 0.9); }
  tour(profil, c, n = 24, ...r) { return this.pose(new T.LatheGeometry(sens(profil), n < 9 ? n : Math.round(Math.max(n * 1.8, 44))), c, r[0], r[1], r[2], r[3], r[4], r[5], 0.62); }
}
/** Métaux polis. */
export const OR = ['#ffb52e', 0, 2], ARGENT = ['#dfe6f5', 0, 2], CUIVRE = ['#ff9468', 0, 2];
export const cercle = (r, n = 28, x = 0, y = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]);
export const etoile = (R0, r, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? r : R0; return [q * Math.cos(a), q * Math.sin(a)]; });
export const autour = (n, f, dep = 0) => { for (let i = 0; i < n; i++) f(dep + (i / n) * 2 * Math.PI, i); };
export const coeur = (k = 1) => Array.from({ length: 90 }, (_, i) => { const t = (i / 90) * 2 * Math.PI; return [k * 0.062 * 16 * Math.sin(t) ** 3, k * 0.062 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; }).reverse();
export const bouclier = (k = 1) => [[0, -1.15], [0.55, -0.72], [0.88, -0.1], [0.9, 0.72], [0.45, 0.82], [0, 1.02], [-0.45, 0.82], [-0.9, 0.72], [-0.88, -0.1], [-0.55, -0.72]].map(([x, y]) => [x * k, y * k]);
