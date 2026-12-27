export type Cat = 'E' | 'T' | 'C' | 'I' | 'V' | 'A' | 'R' | 'Q' | 'S' | 'F';
export interface Fiche { i: number; c: Cat; t: string; d: string; o: string; v?: number; x?: 1 }
export interface Champ { l: string; d: string; r: string[] }
export interface Contenu { texte: string; champs: Champ[] }
export interface Bilan { recuperes: number; gardes: number; ecartes: Record<string, number>; date: string; avec_champs: number; categories: Record<string, number> }
export interface Bibliotheque { bilan: Bilan; parLot: number; prompts: Fiche[]; rang: Map<number, number>; cherche: string[][] }

export const CATEGORIES: { c: Cat; nom: string; aide: string }[] = [
  { c: 'Q', nom: 'Vie quotidienne', aide: 'Maison, voyages, cuisine, loisirs' },
  { c: 'E', nom: 'Écrire', aide: 'Lettres, histoires, corrections' },
  { c: 'A', nom: 'Apprendre', aide: 'Cours, langues, explications' },
  { c: 'S', nom: 'Santé et bien-être', aide: 'Forme, sommeil, détente' },
  { c: 'F', nom: 'Argent et démarches', aide: 'Budget, contrats, réclamations' },
  { c: 'T', nom: 'Travailler', aide: 'CV, réunions, entreprise' },
  { c: 'R', nom: 'Rechercher', aide: 'Résumer, vérifier, comparer' },
  { c: 'I', nom: 'Images', aide: 'Affiches, photos, dessins' },
  { c: 'V', nom: 'Vidéo', aide: 'Films courts, animations' },
  { c: 'C', nom: 'Coder', aide: 'Sites, applications, jeux' },
];
export const nomCat = (c: Cat) => CATEGORIES.find((x) => x.c === c)!.nom;

/** Choisis à la main : utiles tout de suite, courts, sans jargon. */
export const POUR_DEBUTER = [282, 1756, 1752, 2350, 845, 1517, 2293, 3237];
/** Un prompt du jour parmi des sujets de la vie courante, relus un par un. */
const DU_JOUR = [2306, 2364, 2351, 2384, 2385, 2386, 2448, 2467, 2509, 2525, 2527, 2543, 2544, 2563, 2607, 2623, 2624, 2625, 2640, 2641, 2642, 2662, 2692, 2722, 2724, 2751, 2753, 2773, 2774, 2795, 2822, 2823, 2841, 2843, 2858, 2859, 2876, 2878, 2896, 2897, 2898, 2926, 2927, 3060, 3061, 3084, 3141, 3187, 215, 155, 77, 48, 2422, 2305, 2542, 2409, 2236, 2365, 2359, 2565];

export const sansAccent = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae');

export async function charger(): Promise<Bibliotheque> {
  const r = await fetch('./donnees/index.json');
  if (!r.ok) throw new Error('index');
  const b = await r.json();
  b.rang = new Map(b.prompts.map((p: Fiche, n: number) => [p.i, n]));
  b.cherche = b.prompts.map((p: Fiche) => [sansAccent(p.t), sansAccent(p.d), sansAccent(`${p.o} ${nomCat(p.c)}`)]);
  return b;
}

const lots = new Map<number, Promise<[string, Champ[]?][]>>();
export async function contenu(b: Bibliotheque, i: number): Promise<Contenu> {
  const rang = b.rang.get(i)!;
  const n = Math.floor(rang / b.parLot);
  if (!lots.has(n)) {
    const p = fetch(`./donnees/t/${n}.json`).then((r) => { if (!r.ok) throw new Error('lot'); return r.json(); });
    p.catch(() => lots.delete(n));
    lots.set(n, p);
  }
  const [texte, champs] = (await lots.get(n)!)[rang % b.parLot];
  return { texte, champs: champs ?? [] };
}

const VIDES = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'un', 'une', 'et', 'en', 'pour', 'a', 'au', 'aux', 'sur', 'mon', 'ma', 'mes', 'dans', 'avec', 'd', 'l', 'je', 'veux', 'comment', 'faire']);
export function chercher(b: Bibliotheque, question: string, cat: Cat | null): Fiche[] {
  const tous = sansAccent(question).split(/[^a-z0-9+#]+/).filter(Boolean);
  const utiles = tous.filter((m) => !VIDES.has(m));
  const mots = (utiles.length ? utiles : tous).map((m) => (m.length > 4 ? m.replace(/[sx]$/, '') : m));
  // À égalité, la vie courante passe avant le code : un débutant cherche une recette, pas une application de recettes.
  const ordre = (p: Fiche) => CATEGORIES.findIndex((x) => x.c === p.c);
  if (!mots.length) return cat ? b.prompts.filter((p) => p.c === cat) : [...b.prompts].sort((x, y) => ordre(x) - ordre(y));
  const res: [number, Fiche][] = [];
  b.prompts.forEach((p, n) => {
    if (cat && p.c !== cat) return;
    const [t, d, o] = b.cherche[n];
    let s = 0;
    for (const m of mots) {
      const debut = (x: string) => x.startsWith(m) || x.includes(` ${m}`) || x.includes(`'${m}`) || x.includes(`-${m}`);
      const pt = debut(t) ? 10 : debut(d) ? 5 : debut(o) ? 3 : m.length > 3 && (t.includes(m) || d.includes(m)) ? 1 : 0;
      if (!pt) return;
      s += pt;
    }
    res.push([s, p]);
  });
  return res.sort((x, y) => y[0] - x[0] || ordre(x[1]) - ordre(y[1])).map((x) => x[1]);
}

export function duJour(b: Bibliotheque): Fiche {
  const liste = DU_JOUR.filter((i) => b.rang.has(i));
  const a = new Date();
  const jour = Math.floor(Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) / 86400000);
  return b.prompts[b.rang.get(liste[jour % liste.length])!];
}

export const LIGNE_FR = 'Réponds-moi en français.';
/** Une image, une vidéo ou du code se fabrique avec les réglages d'exemple ; ailleurs, l'IA doit demander. */
export const gardeExemples = (c: Cat) => 'IVC'.includes(c);
/** Exemple court (« 200 », « friendly ») : un réglage. Exemple long : la situation de quelqu'un d'autre, jamais envoyée à la place du visiteur. */
export const reglage = (ch: Champ, c: Cat) => (/^(Votre l|L)angue$/.test(ch.l) && /^english$/i.test(ch.d) ? 'français' : gardeExemples(c) || ch.d.length <= 25 ? ch.d : '');
export function composer(c: Contenu, valeurs: string[], francais: boolean, cat: Cat): string {
  let t = c.texte;
  c.champs.forEach((ch, n) => {
    const nom = ch.r[0].replace(/^\$\{|^\{\{|^\[|\}+$|\]$/g, '').split(':')[0].replace(/_/g, ' ').trim();
    const v = (valeurs[n] ?? '').trim() || reglage(ch, cat) || (gardeExemples(cat) ? '' : `[${nom}: ask me]`);
    if (v) for (const brut of ch.r) t = t.split(brut).join(v);
  });
  return francais ? `${t}\n\n${LIGNE_FR}` : t;
}

const CLE = 'alphabette.bibliotheque-prompts.favoris';
export function lireFavoris(): number[] {
  try { const f = JSON.parse(localStorage.getItem(CLE) ?? '[]'); return Array.isArray(f) ? f.filter((x) => Number.isInteger(x)) : []; } catch { return []; }
}
export function ecrireFavoris(f: number[]): boolean {
  try { localStorage.setItem(CLE, JSON.stringify(f)); return true; } catch { return false; }
}

export async function copier(texte: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(texte); return true; } catch { /* ancien navigateur */ }
  const z = document.createElement('textarea');
  z.value = texte; z.style.cssText = 'position:fixed;top:0;opacity:0'; z.setAttribute('readonly', '');
  document.body.appendChild(z); z.select();
  try { return document.execCommand('copy'); } catch { return false; } finally { z.remove(); }
}
