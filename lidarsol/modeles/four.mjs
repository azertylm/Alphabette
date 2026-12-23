/**
 * Le four : ombres douces calculées sommet par sommet (lancer de rayons), puis fichier compact.
 * Fichier : u32 sommets, u32 indices, f32 rayon, u32 octets par indice ; sommets de 16 octets
 * (x y z int16, ombre u16, normale int8×3, brillance u8, r v b lueur u8) ; indices u16 ou u32.
 */
function arbre(P) {
  const n = P.length / 9, ord = Uint32Array.from({ length: n }, (_, i) => i), cen = new Float32Array(n * 3), noeuds = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) cen[i * 3 + k] = (P[i * 9 + k] + P[i * 9 + 3 + k] + P[i * 9 + 6 + k]) / 3;
  const faire = (d, f) => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = d; i < f; i++) for (let v = 0; v < 9; v++) { const x = P[ord[i] * 9 + v], k = v % 3; if (x < lo[k]) lo[k] = x; if (x > hi[k]) hi[k] = x; }
    const id = noeuds.length; noeuds.push([...lo, ...hi, 0, 0, d, f]); if (f - d <= 4) return id;
    const cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9]; for (let i = d; i < f; i++) for (let k = 0; k < 3; k++) { const x = cen[ord[i] * 3 + k]; if (x < cl[k]) cl[k] = x; if (x > ch[k]) ch[k] = x; }
    const e = ch.map((x, k) => x - cl[k]), a = e[0] > e[1] ? (e[0] > e[2] ? 0 : 2) : e[1] > e[2] ? 1 : 2; if (e[a] < 1e-6) return id;
    const part = ord.subarray(d, f); part.sort((x, y) => cen[x * 3 + a] - cen[y * 3 + a]); const m = (d + f) >> 1; const g = faire(d, m), r = faire(m, f); noeuds[id][6] = g; noeuds[id][7] = r; return id;
  };
  faire(0, n); const N = new Float64Array(noeuds.length * 10); noeuds.forEach((x, i) => N.set(x, i * 10));
  const T = new Float64Array(n * 9); for (let i = 0; i < n; i++) { const o = ord[i] * 9; for (let k = 0; k < 3; k++) { T[i * 9 + k] = P[o + k]; T[i * 9 + 3 + k] = P[o + 3 + k] - P[o + k]; T[i * 9 + 6 + k] = P[o + 6 + k] - P[o + k]; } }
  return { N, T };
}
const pile = new Int32Array(128);
/** Distance du premier obstacle, ou max. */
function touche({ N, T }, ox, oy, oz, dx, dy, dz, max) {
  const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let sp = 0, best = max; pile[sp++] = 0;
  while (sp) {
    const n = pile[--sp] * 10; let a = (N[n] - ox) * ix, b = (N[n + 3] - ox) * ix, t0 = Math.min(a, b), t1 = Math.max(a, b); a = (N[n + 1] - oy) * iy; b = (N[n + 4] - oy) * iy; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); a = (N[n + 2] - oz) * iz; b = (N[n + 5] - oz) * iz; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
    if (t1 < Math.max(t0, 0) || t0 > best) continue; if (N[n + 6]) { pile[sp++] = N[n + 6]; pile[sp++] = N[n + 7]; continue; }
    for (let i = N[n + 8]; i < N[n + 9]; i++) {
      const o = i * 9, e1x = T[o + 3], e1y = T[o + 4], e1z = T[o + 5], e2x = T[o + 6], e2y = T[o + 7], e2z = T[o + 8], px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue;
      const inv = 1 / det, tx = ox - T[o], ty = oy - T[o + 1], tz = oz - T[o + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) * inv; if (t > 1e-5 && t < best) best = t;
    }
  }
  return best;
}
/** Coupe les grands triangles : l'ombre douce a besoin de sommets là où elle varie. */
export function affiner(a, max) {
  const P = [], N = [], C = [], B = []; const lot = []; for (let i = 0; i < a.pos.length / 9; i++) lot.push(0, 1, 2);
  const som = (i) => ({ p: a.pos.slice(i * 3, i * 3 + 3), n: a.nor.slice(i * 3, i * 3 + 3), c: a.col.slice(i * 4, i * 4 + 4), b: a.bri[i] });
  const mil = (u, v) => ({ p: u.p.map((x, k) => (x + v.p[k]) / 2), n: u.n.map((x, k) => (x + v.n[k]) / 2), c: u.c, b: u.b }), d2 = (u, v) => (u.p[0] - v.p[0]) ** 2 + (u.p[1] - v.p[1]) ** 2 + (u.p[2] - v.p[2]) ** 2;
  const M = max * max, aller = (u, v, w, prof) => { const x = d2(u, v), y = d2(v, w), z = d2(w, u), m = Math.max(x, y, z); if (m <= M || prof > 14) { for (const s of [u, v, w]) { P.push(...s.p); N.push(...s.n); C.push(...s.c); B.push(s.b); } return; } if (m === x) { const h = mil(u, v); aller(u, h, w, prof + 1); aller(h, v, w, prof + 1); } else if (m === y) { const h = mil(v, w); aller(u, v, h, prof + 1); aller(u, h, w, prof + 1); } else { const h = mil(w, u); aller(u, v, h, prof + 1); aller(h, v, w, prof + 1); } };
  for (let i = 0; i < a.pos.length / 3; i += 3) aller(som(i), som(i + 1), som(i + 2), 0);
  a.pos = P; a.nor = N; a.col = C; a.bri = B; return a;
}
export function enfourner(a, { rayons = 48, portee = 1.1, centrer = true, force = 1, sol = null } = {}) {
  const n = a.pos.length / 3, c = [0, 0, 0]; let r = 0;
  if (centrer) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < a.pos.length; i++) { const k = i % 3; lo[k] = Math.min(lo[k], a.pos[i]); hi[k] = Math.max(hi[k], a.pos[i]); } for (const k of [0, 1, 2]) c[k] = (lo[k] + hi[k]) / 2; }
  for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(a.pos[i * 3] - c[0], a.pos[i * 3 + 1] - c[1], a.pos[i * 3 + 2] - c[2])); r *= 1.0001;
  // Sommets partagés
  const cles = new Map(), uni = [], idx = new Uint32Array(n);
  for (let i = 0; i < n; i++) { const q = [0, 1, 2].map((k) => Math.round(((a.pos[i * 3 + k] - c[k]) / r) * 32767)), l = Math.hypot(a.nor[i * 3], a.nor[i * 3 + 1], a.nor[i * 3 + 2]) || 1, m = [0, 1, 2].map((k) => Math.round((a.nor[i * 3 + k] / l) * 127)), b = Math.round((a.bri[i] / 2) * 255), k = `${q}|${m}|${b}|${a.col.slice(i * 4, i * 4 + 4)}`; let id = cles.get(k); if (id === undefined) { id = uni.length; cles.set(k, id); uni.push({ q, m, b, i }); } idx[i] = id; }
  const ab = arbre(a.pos), dirs = Array.from({ length: rayons }, (_, k) => { const u = (k + 0.5) / rayons, t = k * 2.399963, s = Math.sqrt(u); return [s * Math.cos(t), s * Math.sin(t), Math.sqrt(1 - u)]; });
  const tri = []; for (let i = 0; i < n; i += 3) if (idx[i] !== idx[i + 1] && idx[i + 1] !== idx[i + 2] && idx[i] !== idx[i + 2]) tri.push(idx[i], idx[i + 1], idx[i + 2]);
  const large = uni.length > 65535 ? 4 : 2, buf = Buffer.alloc(16 + uni.length * 16 + tri.length * large);
  buf.writeUInt32LE(uni.length, 0); buf.writeUInt32LE(tri.length, 4); buf.writeFloatLE(r, 8); buf.writeUInt32LE(large, 12);
  uni.forEach(({ q, m, b, i }, j) => {
    const nx = m[0] / 127, ny = m[1] / 127, nz = m[2] / 127, l = Math.hypot(nx, ny, nz) || 1, N = [nx / l, ny / l, nz / l], h = Math.abs(N[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; let U = [h[1] * N[2] - h[2] * N[1], h[2] * N[0] - h[0] * N[2], h[0] * N[1] - h[1] * N[0]]; const ul = Math.hypot(...U); U = U.map((x) => x / ul); const V = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]];
    const g = (j * 0.618034 * 6.2832) % 6.2832, cg = Math.cos(g), sg = Math.sin(g), e = 0.004 * Math.max(1, portee), o = [0, 1, 2].map((k) => a.pos[i * 3 + k] + N[k] * e); let s = 0;
    for (const d of dirs) { const x = d[0] * cg - d[1] * sg, y = d[0] * sg + d[1] * cg, D = [0, 1, 2].map((k) => U[k] * x + V[k] * y + N[k] * d[2]); let t = touche(ab, o[0], o[1], o[2], D[0], D[1], D[2], portee); if (sol !== null && D[1] < 0) t = Math.min(t, Math.max(0, (sol - o[1]) / D[1])); s += Math.sqrt(t / portee); }
    const v = Math.max(0, Math.min(1, 1 - force * (1 - s / rayons)));
    const at = 16 + j * 16; for (const k of [0, 1, 2]) { buf.writeInt16LE(q[k], at + k * 2); buf.writeInt8(m[k], at + 8 + k); } buf.writeUInt16LE(Math.round(v * 85) * 3 * 257, at + 6); buf[at + 11] = b; for (let k = 0; k < 4; k++) buf[at + 12 + k] = a.col[i * 4 + k];
  });
  const base = 16 + uni.length * 16; tri.forEach((v, k) => (large === 4 ? buf.writeUInt32LE(v, base + k * 4) : buf.writeUInt16LE(v, base + k * 2)));
  return buf;
}
