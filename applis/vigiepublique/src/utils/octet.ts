// Liaison avec Octet (médiateur) : voir /shared/octet-widget.js. L'appli n'envoie que de vrais événements.
import { useEffect, useRef } from 'react';

export type OctetEvenement = {
  type: 'loading' | 'detector-signal' | 'empty-or-error' | 'deontology' | 'explain' | 'bridge' | 'idle';
  selector?: string;
  label?: string;
  source?: string;
  count?: number;
  message?: string;
  linkLabel?: string;
  term?: string;
  plainText?: string;
  sourceUrl?: string;
  targetApp?: string;
  targetUrl?: string;
  entityName?: string;
  silencieux?: boolean;
};

export function octet(detail: OctetEvenement) {
  window.dispatchEvent(new CustomEvent('octet:event', { detail }));
}

/** Réponse de l'écran courant quand on touche Octet. */
export function useOctetTap(reponse: () => Omit<OctetEvenement, 'type'> | null) {
  const ref = useRef(reponse);
  ref.current = reponse;
  useEffect(() => {
    const surTap = (e: Event) => {
      const detail = ref.current();
      if (!detail) return;
      e.preventDefault();
      octet({ ...detail, type: 'explain' });
    };
    window.addEventListener('octet:tap', surTap);
    return () => window.removeEventListener('octet:tap', surTap);
  }, []);
}

/** Paramètre d'adresse borné, sans caractères de contrôle. Toujours affiché comme du texte. */
export function parametre(nom: string, max: number): string {
  return (new URLSearchParams(window.location.search).get(nom) || '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .trim()
    .slice(0, max);
}

export const RAPPEL_EXPORT =
  'Fait public sourcé ≠ preuve d’infraction : vérifiez toujours la source officielle avant de publier.';

let termesDocument: string[] = [];
/** Mots relevés par la dernière analyse locale (en mémoire seulement, rien n'est enregistré). */
export const memoriserTermes = (termes: string[]) => { termesDocument = termes; };
export const termesReleves = () => termesDocument;
