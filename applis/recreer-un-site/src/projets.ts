import type { Projet } from './types';

const CLE = 'recreer.projets.v1';
/** Les projets restent sur l'appareil ; huit au plus. */
export function lireProjets(): Projet[] {
  try { const l = JSON.parse(localStorage.getItem(CLE) ?? '[]'); return Array.isArray(l) ? l.filter((p) => p?.carte?.version === 1 && p.marque) : []; } catch { return []; }
}
export function ecrireProjets(l: Projet[]): boolean {
  try { localStorage.setItem(CLE, JSON.stringify(l.slice(0, 8))); return true; } catch { return false; }
}
