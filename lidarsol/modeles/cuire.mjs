/** Fabrique les fichiers <clé>.bin (12 octets par sommet : x,y,z,0 en int16 puis r,v,b,lueur en uint8). */
import * as T from 'three';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Atelier } from './outils.mjs';
import { DECORS, FORMES, GENERIQUE, SOCLE } from './formes.mjs';

/** Galet irrégulier (toujours le même : bruit calculé, pas tiré au sort). */
Atelier.Caillou = class extends T.IcosahedronGeometry {
  constructor() { super(0.85, 3); const p = this.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.09 * Math.sin(3 * x + 1) * Math.cos(2.6 * y) + 0.07 * Math.sin(4 * z + 2 * x); p.setXYZ(i, x * k * 1.12, y * k * 0.8, z * k); } }
};
export function cuire(cle) {
  const a = new Atelier(); (FORMES[cle] ?? DECORS[cle] ?? (cle === 'socle' ? SOCLE : GENERIQUE))(a);
  let r = 0; const c = [0, 0, 0], lo = [9, 9, 9], hi = [-9, -9, -9];
  for (let i = 0; i < a.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], a.pos[i]); hi[i % 3] = Math.max(hi[i % 3], a.pos[i]); }
  for (const k of [0, 1, 2]) c[k] = (lo[k] + hi[k]) / 2;
  for (let i = 0; i < a.pos.length; i += 3) r = Math.max(r, Math.hypot(a.pos[i] - c[0], a.pos[i + 1] - c[1], a.pos[i + 2] - c[2]));
  const n = a.pos.length / 3, buf = Buffer.alloc(n * 12);
  for (let i = 0; i < n; i++) { for (const k of [0, 1, 2]) buf.writeInt16LE(Math.round(((a.pos[i * 3 + k] - c[k]) / r) * 32000), i * 12 + k * 2); for (let k = 0; k < 4; k++) buf[i * 12 + 8 + k] = a.col[i * 4 + k]; }
  return buf;
}
export async function cuireTout(dossier, cles) {
  await mkdir(dossier, { recursive: true }); let total = 0;
  for (const cle of new Set([...Object.keys(FORMES), ...Object.keys(DECORS), 'socle', 'generique', ...cles])) { const b = cuire(cle); total += b.length; await writeFile(path.join(dossier, `${cle}.bin`), b); }
  return total;
}
if (process.argv[1]?.endsWith('cuire.mjs')) console.log(Math.round((await cuireTout(process.argv[2], [])) / 1024), 'Ko');
