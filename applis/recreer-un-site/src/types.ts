export type TypeSection =
  | 'accueil' | 'services' | 'produits' | 'tarifs' | 'temoignages' | 'faq' | 'galerie' | 'equipe' | 'horaires'
  | 'chiffres' | 'etapes' | 'actualites' | 'contact' | 'inscription' | 'histoire' | 'texte';

/** Carte d'un site, rendue par serveur/php/recreer-recon.php. Jamais un texte, une image ni une ligne de code d'origine. */
export interface Carte {
  version: number;
  hote: string;
  date: string;
  conditions: string | null;
  pages: { type: string; sections: { type: TypeSection; elements: number }[]; mobile: boolean }[];
  fonctions: Record<string, number>;
  pages_ignorees: number;
  style: { couleurs: string[]; police: string };
  a_eviter: { noms: string[]; domaine: string; empreintes: number[] };
}

export interface Marque {
  nom: string;
  activite: string;
  phrase: string;
  ville: string;
  telephone: string;
  email: string;
  palette: string;
}

export type Amelioration = 'appel' | 'faq' | 'horaires' | 'grandTexte' | 'haut';

export interface Projet {
  id: string;
  date: string;
  demo: boolean;
  carte: Carte;
  marque: Marque;
  /** Vrai quand l'étape 9 (Brand) a été validée par l'utilisateur. */
  marqueValidee: boolean;
  textes: Record<string, string>;
  ameliorations: Amelioration[];
}

export interface ACompleter { cle: string; invite: string }
export interface Recreation { fichiers: Record<string, string>; aCompleter: ACompleter[]; faites: Record<string, 'oui' | 'partiel'> }
export interface Controle { nom: string; ok: boolean; detail: string }
export interface Reste { ou: string; quoi: string }
export interface LigneDiff { fonction: string; zone: string; priorite: 'must' | 'should' | 'could'; etat: 'yes' | 'partial' | 'no'; note: string }
