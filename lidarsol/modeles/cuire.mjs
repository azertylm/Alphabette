/**
 * Cuit tous les objets et les îles dans lidarsol/cuits/ (gardé dans le dépôt : la publication ne fait que copier).
 *   node lidarsol/modeles/cuire.mjs            tout
 *   node lidarsol/modeles/cuire.mjs goat ile0  seulement ceux-là
 */
import * as T from 'three';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ACCENTS, centre, rayonPour } from '../monde/plan.mjs';
import { QUARTIERS } from '../monde/quartiers.mjs';
import { FORMES, GENERIQUE } from './formes.mjs';
import { affiner, enfourner } from './four.mjs';
import { Atelier } from './outils.mjs';
import { ILES, MOBILES, plateau, pont, SOCLE, Ville } from './villes.mjs';

/** Galet irrégulier (toujours le même : bruit calculé, pas tiré au sort). */
Atelier.Caillou = class extends T.IcosahedronGeometry {
  constructor() { super(0.85, 9); const p = this.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.09 * Math.sin(3 * x + 1) * Math.cos(2.6 * y) + 0.07 * Math.sin(4 * z + 2 * x); p.setXYZ(i, x * k * 1.12, y * k * 0.8, z * k); } }
};
export function cuire(cle) {
  const a = new Atelier(); (FORMES[cle] ?? GENERIQUE)(a); return enfourner(a, { rayons: 56, portee: 0.9 });
}
const nb = (i) => QUARTIERS[i].applis.length;
const DECORS = {
  ...Object.fromEntries(QUARTIERS.map((q, i) => [`ile${i}`, () => { const a = new Ville(rayonPour(nb(i)), ACCENTS[i], 7 + i); ILES[i](a); if (i < QUARTIERS.length - 1) { const [x0, z0] = centre(i), [x1, z1] = centre(i + 1), R = rayonPour(nb(i)), S = rayonPour(nb(i + 1)); pont(a, [0, 0.58, -R - 12.4], [x1 - x0, 0.45, z1 - z0 + S + 2.4]); } return enfourner(affiner(a, 1.7), { rayons: 36, portee: 3.2, centrer: false, sol: -0.05 }); }])),
  // Île sans architecture propre, pour un quartier ajouté plus tard
  ile7: () => { const a = new Ville(4.1, ACCENTS[7], 19); ILES[0](a); return enfourner(affiner(a, 1.7), { rayons: 36, portee: 3.2, centrer: false, sol: -0.05 }); },
  ...Object.fromEntries([3.4, 4.1, 5.0].map((R) => [`plateau${R * 10}`, () => { const a = new Atelier(); plateau(a, R); return enfourner(a, { rayons: 24, portee: 0.4, centrer: false }); }])),
  socle: () => { const a = new Atelier(); SOCLE(a); return enfourner(a, { rayons: 32, portee: 0.5, centrer: false }); },
  ...Object.fromEntries(Object.entries(MOBILES).map(([k, f]) => [k, () => { const a = new Ville(1, '#fff', 3); f(a); return enfourner(a, { rayons: 32, portee: 0.8, centrer: false }); }])),
};
if (process.argv[1]?.endsWith('cuire.mjs')) {
  const ici = path.dirname(new URL(import.meta.url).pathname), dossier = path.join(ici, '../cuits'), choix = process.argv.slice(2); await mkdir(dossier, { recursive: true }); let total = 0;
  for (const cle of choix.length ? choix : [...Object.keys(FORMES), 'generique', ...Object.keys(DECORS)]) { const t = Date.now(), b = DECORS[cle]?.() ?? cuire(cle); total += b.length; await writeFile(path.join(dossier, `${cle}.bin`), b); if (DECORS[cle]) console.log(cle, Math.round(b.length / 1024), 'Ko', b.readUInt32LE(4) / 3, 'triangles', Date.now() - t, 'ms'); }
  console.log(Math.round(total / 1024), 'Ko au total');
}
