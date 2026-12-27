/** Archive .zip sans compression (format « stored »), sans bibliothèque. */
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function crc(o: Uint8Array): number { let c = 0xffffffff; for (const b of o) c = TABLE[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

export function zipper(fichiers: Record<string, string>, quand = new Date()): Blob {
  const enc = new TextEncoder(), morceaux: Uint8Array[] = [], annuaire: Uint8Array[] = [];
  const heure = (quand.getHours() << 11) | (quand.getMinutes() << 5) | (quand.getSeconds() >> 1);
  const jour = ((quand.getFullYear() - 1980) << 9) | ((quand.getMonth() + 1) << 5) | quand.getDate();
  let position = 0;
  const bloc = (champs: [number, 2 | 4][], suite: Uint8Array) => {
    const n = champs.reduce((s, [, t]) => s + t, 0), o = new Uint8Array(n + suite.length), v = new DataView(o.buffer);
    let i = 0;
    for (const [x, t] of champs) { if (t === 2) v.setUint16(i, x, true); else v.setUint32(i, x, true); i += t; }
    o.set(suite, n);
    return o;
  };
  for (const [nom, texte] of Object.entries(fichiers)) {
    const n = enc.encode(nom), d = enc.encode(texte), c = crc(d);
    const commun: [number, 2 | 4][] = [[20, 2], [0x0800, 2], [0, 2], [heure, 2], [jour, 2], [c, 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]];
    const tete = bloc([[0x04034b50, 4], ...commun], n);
    annuaire.push(bloc([[0x02014b50, 4], [20, 2], ...commun, [0, 2], [0, 2], [0, 2], [0, 4], [position, 4]], n));
    morceaux.push(tete, d);
    position += tete.length + d.length;
  }
  const taille = annuaire.reduce((s, a) => s + a.length, 0), nb = annuaire.length;
  const fin = bloc([[0x06054b50, 4], [0, 2], [0, 2], [nb, 2], [nb, 2], [taille, 4], [position, 4], [0, 2]], new Uint8Array());
  return new Blob([...morceaux, ...annuaire, fin] as BlobPart[], { type: 'application/zip' });
}
