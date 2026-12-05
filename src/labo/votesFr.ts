/**
 * @file votesFr.ts
 * « Voter pour son passage sur alphabette.fr » (alphabette.eu) : un vote par application et par appareil,
 * gardé uniquement dans localStorage. Rien n'est envoyé : ce vote ne compte pas dans le seuil des avis
 * et ne déclenche jamais un transfert vers alphabette.fr.
 */
import { useCallback, useEffect, useState } from 'react';

export const CLE_VOTES_FR = 'alphabette_votes_fr';

export interface VoteFr { votes: number; date: string }
export type VotesFr = Record<string, VoteFr>;

function lire(): VotesFr {
  try {
    const brut: unknown = JSON.parse(localStorage.getItem(CLE_VOTES_FR) ?? '{}');
    if (!brut || typeof brut !== 'object' || Array.isArray(brut)) return {};
    return Object.fromEntries(
      Object.entries(brut as Record<string, Partial<VoteFr> | null>)
        .filter(([, v]) => typeof v?.votes === 'number' && v.votes > 0)
        .map(([id, v]) => [id, { votes: v!.votes as number, date: String(v!.date ?? '') }]),
    );
  } catch {
    return {};
  }
}

export function useVotesFr() {
  const [votes, setVotes] = useState<VotesFr>(lire);
  const [echec, setEchec] = useState(false);

  // Un vote donné dans un autre onglet se voit ici aussi.
  useEffect(() => {
    const maj = (e: StorageEvent) => { if (e.key === CLE_VOTES_FR || e.key === null) setVotes(lire()); };
    window.addEventListener('storage', maj);
    return () => window.removeEventListener('storage', maj);
  }, []);

  const basculer = useCallback((id: string) => {
    const suite = lire();
    if (suite[id]) delete suite[id];
    else suite[id] = { votes: 1, date: new Date().toISOString() };
    try {
      localStorage.setItem(CLE_VOTES_FR, JSON.stringify(suite));
      setVotes(suite);
      setEchec(false);
    } catch {
      setEchec(true); // stockage refusé ou plein : on n'affiche pas un vote qui n'est pas gardé
    }
  }, []);

  return { votes, basculer, echec };
}
