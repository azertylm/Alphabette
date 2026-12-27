export interface Palette { cle: string; nom: string; accent: string; encre: string; fond: string; doux: string }

/** Palettes d'Alphabette, dessinées pour cette appli. Contraste vérifié par tests/recreer-un-site. */
export const PALETTES: Palette[] = [
  { cle: 'foret', nom: 'Forêt', accent: '#1f5f46', encre: '#17261f', fond: '#f7faf6', doux: '#e3eee5' },
  { cle: 'ocean', nom: 'Océan', accent: '#1b4f7d', encre: '#14222e', fond: '#f6f9fc', doux: '#dfeaf4' },
  { cle: 'prune', nom: 'Prune', accent: '#6b2a5b', encre: '#2a1825', fond: '#fcf7fb', doux: '#f1e1ed' },
  { cle: 'brique', nom: 'Brique', accent: '#96391a', encre: '#2d1b13', fond: '#fdf8f4', doux: '#f5e4d9' },
  { cle: 'olive', nom: 'Olive', accent: '#565e16', encre: '#23260f', fond: '#fafaf2', doux: '#ecedd5' },
  { cle: 'framboise', nom: 'Framboise', accent: '#a01846', encre: '#2d1219', fond: '#fff7f9', doux: '#fbe0e8' },
];

export function rvb(h: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}
export function contraste(a: string, b: string): number {
  const l = (h: string) => {
    const [r, v, bl] = rvb(h).map((x) => { const c = x / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * v + 0.0722 * bl;
  };
  const [x, y] = [l(a), l(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
function tsl(h: string): { teinte: number; saturation: number; lumiere: number } {
  const [r, v, b] = rvb(h).map((x) => x / 255);
  const max = Math.max(r, v, b), min = Math.min(r, v, b), d = max - min, lumiere = (max + min) / 2;
  if (d === 0) return { teinte: 0, saturation: 0, lumiere };
  const t = max === r ? ((v - b) / d + 6) % 6 : max === v ? (b - r) / d + 2 : (r - v) / d + 4;
  return { teinte: t * 60, saturation: d / (1 - Math.abs(2 * lumiere - 1)), lumiere };
}
/** Couleur de marque probable du site d'origine : la plus utilisée qui soit vraiment colorée, ni trop claire ni trop sombre. */
export function couleurDominante(couleurs: string[]): string | null {
  return couleurs.find((c) => { const t = tsl(c); return t.saturation > 0.35 && t.lumiere > 0.2 && t.lumiere < 0.75; }) ?? null;
}
/** Trop proche de la couleur d'origine : même famille de teinte (écart de moins de 28°). */
export function tropProche(accent: string, origine: string | null): boolean {
  if (!origine) return false;
  const e = Math.abs(tsl(accent).teinte - tsl(origine).teinte);
  return Math.min(e, 360 - e) < 28;
}
export function palettesPermises(couleurs: string[]): Palette[] {
  const o = couleurDominante(couleurs);
  return PALETTES.filter((p) => !tropProche(p.accent, o));
}
