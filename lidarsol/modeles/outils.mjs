/** Petite boîte à outils de modelage : formes pleines à facettes, fusionnées en un seul maillage coloré. */
import * as T from 'three';

export const C = '#e8ebfa', G = '#2a2d5c', N = '#14153a', S = '#ffb11a', V = '#7fd4ff', R = '#ff4d3d', L = '#a6e22e', B = '#2f7bff', P = '#a05bff', M = '#12c2b0', O = '#ff7a2e', K = '#ff5fa8', W = '#c98a4b';
/** Couleur lumineuse (elle éclaire par elle-même). */
export const lum = (c, g = 0.85) => [c, g];

export class Atelier {
  constructor() { this.pos = []; this.col = []; this.pile = [new T.Matrix4()]; }
  /** Groupe déplacé / tourné / mis à l'échelle. */
  g(x, y, z, rx, ry, rz, e, f) {
    if (typeof rx === 'function') { f = rx; rx = ry = rz = 0; e = 1; } else if (typeof e === 'function') { f = e; e = 1; }
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(e, e, e));
    this.pile.push(this.pile.at(-1).clone().multiply(m)); f(); this.pile.pop(); return this;
  }
  pose(geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const [hex, glow] = Array.isArray(c) ? c : [c, 0];
    let q = geo.index ? geo.toNonIndexed() : geo;
    q = q.clone().applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1))).applyMatrix4(this.pile.at(-1));
    const p = q.attributes.position.array, k = new T.Color(hex);
    const rgb = [k.r, k.g, k.b].map((v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
    for (let i = 0; i < p.length; i += 3) { this.pos.push(p[i], p[i + 1], p[i + 2]); this.col.push(...rgb, Math.round(glow * 255)); }
    return this;
  }
  /** Bloc à arêtes abattues. */
  b(w, h, d, c, ...r) {
    const k = Math.min(w, h, d) * 0.16, X = w / 2, Y = h / 2, Z = d / 2, x = X - k, y = Y - k, z = Z - k, v = [];
    const tri = (a, b, e) => {
      const n = new T.Vector3().subVectors(new T.Vector3(...b), new T.Vector3(...a)).cross(new T.Vector3().subVectors(new T.Vector3(...e), new T.Vector3(...a)));
      const m = [a[0] + b[0] + e[0], a[1] + b[1] + e[1], a[2] + b[2] + e[2]];
      if (n.x * m[0] + n.y * m[1] + n.z * m[2] < 0) v.push(...a, ...e, ...b); else v.push(...a, ...b, ...e);
    };
    const quad = (a, b, e, f) => { tri(a, b, e); tri(a, e, f); };
    for (const s of [-1, 1]) {
      quad([s * X, -y, -z], [s * X, y, -z], [s * X, y, z], [s * X, -y, z]); quad([-x, s * Y, -z], [x, s * Y, -z], [x, s * Y, z], [-x, s * Y, z]); quad([-x, -y, s * Z], [x, -y, s * Z], [x, y, s * Z], [-x, y, s * Z]);
      for (const t of [-1, 1]) {
        quad([s * X, t * y, -z], [s * X, t * y, z], [s * x, t * Y, z], [s * x, t * Y, -z]); quad([s * X, -y, t * z], [s * X, y, t * z], [s * x, y, t * Z], [s * x, -y, t * Z]); quad([-x, s * Y, t * z], [x, s * Y, t * z], [x, s * y, t * Z], [-x, s * y, t * Z]);
        for (const u of [-1, 1]) tri([s * X, t * y, u * z], [s * x, t * Y, u * z], [s * x, t * y, u * Z]);
      }
    }
    return this.pose(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)), c, ...r);
  }
  cy(a, b, h, c, x, y, z, rx, ry, rz, n = 20) { return this.pose(new T.CylinderGeometry(a, b, h, n), c, x, y, z, rx, ry, rz); }
  s(r, c, x, y, z, n = 2) { return this.pose(new T.IcosahedronGeometry(r, n), c, x, y, z); }
  to(R0, r, c, x, y, z, rx, ry, rz, arc = Math.PI * 2, n = 32) { return this.pose(new T.TorusGeometry(R0, r, 8, n, arc), c, x, y, z, rx, ry, rz); }
  /** Silhouette [x,y][] découpée dans une plaque épaisse. */
  f(pts, e, c, x, y, z, rx, ry, rz, trous = []) {
    const s = new T.Shape(pts.map((p) => new T.Vector2(...p))); for (const t of trous) s.holes.push(new T.Path(t.map((p) => new T.Vector2(...p))));
    const g = new T.ExtrudeGeometry(s, { depth: e, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 1 }); g.translate(0, 0, -e / 2);
    return this.pose(g, c, x, y, z, rx, ry, rz);
  }
  /** Tube le long d'une courbe. */
  tube(pts, r, c, n = 24, ferme = false) { return this.pose(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), ferme), n, r, 7, ferme), c); }
  tour(profil, c, n = 24, ...r) { return this.pose(new T.LatheGeometry(profil.map((p) => new T.Vector2(...p)), n), c, ...r); }
}
export const cercle = (r, n = 28, x = 0, y = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]);
export const etoile = (R0, r, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? r : R0; return [q * Math.cos(a), q * Math.sin(a)]; });
export const autour = (n, f, dep = 0) => { for (let i = 0; i < n; i++) f(dep + (i / n) * 2 * Math.PI, i); };
export const coeur = (k = 1) => Array.from({ length: 36 }, (_, i) => { const t = (i / 36) * 2 * Math.PI; return [k * 0.062 * 16 * Math.sin(t) ** 3, k * 0.062 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; }).reverse();
export const bouclier = (k = 1) => [[0, -1.15], [0.55, -0.72], [0.88, -0.1], [0.9, 0.72], [0.45, 0.82], [0, 1.02], [-0.45, 0.82], [-0.9, 0.72], [-0.88, -0.1], [-0.55, -0.72]].map(([x, y]) => [x * k, y * k]);
