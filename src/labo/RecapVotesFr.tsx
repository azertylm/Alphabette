import React from 'react';
import type { VotesFr } from './votesFr';

/** Récapitulatif replié : les applications pour lesquelles on a voté, les plus votées puis les plus récentes d'abord. */
export const RecapVotesFr: React.FC<{ votes: VotesFr; noms: Record<string, string>; liens: Record<string, string> }> = ({ votes, noms, liens }) => {
  const classement = Object.entries(votes)
    .filter(([id]) => noms[id])
    .sort(([, a], [, b]) => b.votes - a.votes || b.date.localeCompare(a.date));
  return (
    <details className="votes-fr-recap">
      <summary>
        <span>🗳️ Les plus votées pour .fr</span>
        <span className="votes-fr-recap__nb">{classement.length} <span className="accueil__cache">application(s) votée(s)</span></span>
      </summary>
      <div className="votes-fr-recap__corps">
        <p>Classement de vos votes, gardés sur cet appareil. Ils ne sont envoyés à personne.</p>
        {classement.length === 0 ? (
          <p>Aucun vote pour l'instant : utilisez « Voter pour son passage sur alphabette.fr » sur une carte.</p>
        ) : (
          <ol>
            {classement.map(([id, v]) => (
              <li key={id}>
                <a href={liens[id]}>{noms[id]}</a>
                <span>{v.votes} vote{v.votes > 1 ? 's' : ''}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </details>
  );
};
