/** Étapes Test, Diff et Brand : contrôles faits pour de vrai sur les fichiers produits. */
import { contraste, couleurDominante, PALETTES, tropProche } from './couleurs';
import { PAGES, SECTIONS } from './generer';
import type { Carte, Controle, LigneDiff, Projet, Recreation, Reste, TypeSection } from './types';

const ACCENTS: Record<string, string> = { à: 'a', â: 'a', ä: 'a', é: 'e', è: 'e', ê: 'e', ë: 'e', î: 'i', ï: 'i', ô: 'o', ö: 'o', ù: 'u', û: 'u', ü: 'u', ç: 'c', œ: 'oe', æ: 'ae' };
/** Même découpage en mots que mots() de recreer-recon.php : les empreintes doivent tomber juste. */
export function mots(t: string): string[] {
  return t.toLowerCase().replace(/[àâäéèêëîïôöùûüçœæ]/g, (c) => ACCENTS[c]).split(/[^a-z0-9]+/).filter(Boolean);
}
export function fnv(t: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

/** Mots de métier : un site « boulangerie.fr » n'est pas propriétaire du mot « boulangerie ». */
const COMMUNS = new Set(('accueil actualites agence artisan association atelier avocat bar beaute bien boulangerie boutique cafe chocolaterie club coiffeur coiffure contact cuisine '
  + 'demo ecole electricien epicerie exemple fleuriste formation garage hotel immobilier institut jardin jardinage librairie magasin maison menuiserie mode musique patisserie peinture '
  + 'photo photographe plomberie plombier produits questions restaurant sante services site sport studio tarifs traiteur voyage web').split(' '));
export function nomsProteges(carte: Carte): string[] {
  return carte.a_eviter.noms.filter((n) => { const m = mots(n); return m.length > 0 && !(m.length === 1 && (COMMUNS.has(m[0]) || m[0].length < 3)); });
}
function contient(texte: string[], nom: string[]): boolean {
  const t = ` ${texte.join(' ')} `, colle = nom.join('');
  return t.includes(` ${nom.join(' ')} `) || (colle.length >= 5 && texte.some((m) => m.includes(colle)));
}

/** Phrases lisibles d'un fichier : textes, titres, libellés et adresses. */
function phrases(nom: string, contenu: string): string[] {
  if (!nom.endsWith('.html')) return nom.endsWith('.txt') ? contenu.split(/\r?\n/) : [];
  const d = new DOMParser().parseFromString(contenu, 'text/html');
  const r = [...d.querySelectorAll('title,h1,h2,h3,p,li,summary,label,button,a,td,th,span,text')].map((n) => n.textContent ?? '');
  d.querySelectorAll('[aria-label],[alt],[content],[href],[data-envoi]').forEach((n) => ['aria-label', 'alt', 'content', 'href', 'data-envoi'].forEach((a) => r.push(n.getAttribute(a) ?? '')));
  return r;
}

/** Étape 9 : cherche tout ce qui resterait du site d'origine. Un seul reste bloque la livraison. */
export function balayer(projet: Projet, r: Recreation): Reste[] {
  const restes = new Map<string, Reste>();
  const noter = (ou: string, quoi: string) => restes.set(quoi, restes.get(quoi) ?? { ou, quoi });
  const { carte, marque } = projet;
  const noms = nomsProteges(carte).map((n) => ({ n, m: mots(n) }));
  const empreintes = new Set(carte.a_eviter.empreintes);
  for (const [fichier, contenu] of Object.entries(r.fichiers)) {
    if (carte.a_eviter.domaine && contenu.toLowerCase().includes(carte.a_eviter.domaine)) noter(fichier, `l'adresse du site d'origine (${carte.a_eviter.domaine})`);
    for (const p of phrases(fichier, contenu)) {
      const m = mots(p);
      for (const { n, m: nm } of noms) if (contient(m, nm)) noter(fichier, `le nom « ${n} »`);
      let suite = 0;
      for (let i = 0; i + 6 <= m.length; i++) {
        suite = empreintes.has(fnv(m.slice(i, i + 6).join(' '))) ? suite + 1 : 0;
        // 3 empreintes de suite = 8 mots identiques dans le même ordre : ce n'est plus un hasard.
        if (suite === 3) noter(fichier, `une phrase d'origine : « ${m.slice(i - 2, i + 6).join(' ')} »`);
      }
    }
  }
  const palette = PALETTES.find((p) => p.cle === marque.palette) ?? PALETTES[0];
  if (tropProche(palette.accent, couleurDominante(carte.style.couleurs))) noter('style.css', `une couleur trop proche de celle d'origine (${palette.nom})`);
  return [...restes.values()];
}

/** Étape 6, première partie : liens, boutons, libellés, titres, contrastes. */
export function tester(projet: Projet, r: Recreation): Controle[] {
  const pages = Object.entries(r.fichiers).filter(([n]) => n.endsWith('.html')).map(([n, c]) => ({ n, d: new DOMParser().parseFromString(c, 'text/html') }));
  const casses: string[] = [], sansNom: string[] = [], sansLibelle: string[] = [], titres: string[] = [];
  let liens = 0, boutons = 0;
  for (const { n, d } of pages) {
    d.querySelectorAll('a').forEach((a) => {
      liens++;
      const h = a.getAttribute('href') ?? '';
      if (/^(https:|mailto:.+@|tel:\+?\d{4,})/.test(h)) return;
      const [f, ancre] = h.split('#');
      const cible = f ? pages.find((p) => p.n === f) : { n, d };
      if (!h || !cible || (ancre && !cible.d.getElementById(ancre))) casses.push(`${n} → ${h || 'lien vide'}`);
    });
    d.querySelectorAll('button,a').forEach((b) => { boutons++; if (!(b.textContent?.trim() || b.getAttribute('aria-label'))) sansNom.push(n); });
    d.querySelectorAll('input,textarea').forEach((c) => { if (!c.closest('label')) sansLibelle.push(n); });
    if (d.querySelectorAll('h1').length !== 1) titres.push(n);
  }
  const p = PALETTES.find((x) => x.cle === projet.marque.palette) ?? PALETTES[0];
  const c = Math.min(contraste(p.accent, p.fond), contraste(p.encre, p.fond));
  const un = (l: string[]) => [...new Set(l)].slice(0, 3).join(', ');
  return [
    { nom: 'Liens', ok: !casses.length, detail: casses.length ? `à corriger : ${un(casses)}` : `${liens} liens, tous mènent quelque part` },
    { nom: 'Boutons', ok: !sansNom.length, detail: sansNom.length ? `sans nom dans ${un(sansNom)}` : `${boutons} boutons et liens ont un nom clair` },
    { nom: 'Formulaires', ok: !sansLibelle.length, detail: sansLibelle.length ? `champ sans libellé dans ${un(sansLibelle)}` : 'chaque champ a son libellé' },
    { nom: 'Titres', ok: !titres.length, detail: titres.length ? `à revoir dans ${un(titres)}` : 'un seul grand titre par page' },
    { nom: 'Contrastes', ok: c >= 4.5, detail: `${c.toFixed(1).replace('.', ',')} pour 1 au plus faible (il faut 4,5)` },
  ];
}

const FONCTIONS: Record<string, [string, LigneDiff['priorite'], string]> = {
  menu: ['Menu entre les pages', 'must', ''],
  formulaire: ['Écrire par formulaire', 'must', 'ajoutez votre e-mail à l’étape 9 pour recevoir les messages'],
  panier: ['Panier et paiement', 'must', 'demande un serveur et un service de paiement'],
  compte: ['Compte personnel', 'should', 'demande un serveur ; aucun mot de passe n’est recréé ici'],
  recherche: ['Recherche', 'should', ''],
  telephone: ['Appel en un geste', 'should', 'ajoutez votre numéro à l’étape 9'],
  images: ['Images', 'should', 'des dessins neufs tiennent la place de vos photos'],
  carte: ['Plan d’accès', 'should', 'ajoutez votre ville à l’étape 9'],
  video: ['Vidéo', 'could', 'emplacement prêt, votre vidéo reste à ajouter'],
  langues: ['Plusieurs langues', 'could', 'non prévu'],
  reseaux: ['Liens vers les réseaux sociaux', 'could', 'non prévu : ce sont vos comptes à relier'],
};
const NOTES: Partial<Record<TypeSection, string>> = {
  temoignages: 'aucun avis inventé : la place est prête pour de vrais avis',
  galerie: 'des dessins neufs tiennent la place de vos photos',
  contact: 'ajoutez votre e-mail à l’étape 9 pour recevoir les messages',
  inscription: 'prépare un e-mail ; une vraie liste d’envoi demande un service',
};

/** Étape 7 : la matrice des fonctions, mesurée sur les pages produites. */
export function comparer(carte: Carte, r: Recreation): LigneDiff[] {
  const etat = (c: string): LigneDiff['etat'] => (r.faites[c] === 'oui' ? 'yes' : r.faites[c] ? 'partial' : 'no');
  const lignes: LigneDiff[] = [];
  for (const p of carte.pages) {
    const page = PAGES[p.type];
    lignes.push({ fonction: `Page ${page?.titre ?? p.type}`, zone: 'Pages', priorite: 'must', etat: page && r.fichiers[page.fichier] ? 'yes' : 'no', note: '' });
  }
  for (const t of new Set(carte.pages.flatMap((p) => p.sections.map((s) => s.type)))) {
    lignes.push({ fonction: SECTIONS[t], zone: 'Sections', priorite: 'should', etat: etat(t), note: etat(t) === 'yes' ? '' : NOTES[t] ?? '' });
  }
  for (const [c, [fonction, priorite, note]] of Object.entries(FONCTIONS)) {
    if (carte.fonctions[c]) lignes.push({ fonction, zone: 'Fonctions', priorite, etat: etat(c), note: etat(c) === 'yes' ? '' : note });
  }
  return lignes;
}
/** Même calcul que replica-diff : indispensable 3, important 2, confort 1 ; partiel compte pour moitié. */
export function score(lignes: LigneDiff[]): number {
  const poids = { must: 3, should: 2, could: 1 }, credit = { yes: 1, partial: 0.5, no: 0 };
  const total = lignes.reduce((s, l) => s + poids[l.priorite], 0);
  return total ? Math.round((1000 * lignes.reduce((s, l) => s + poids[l.priorite] * credit[l.etat], 0)) / total) / 10 : 0;
}
