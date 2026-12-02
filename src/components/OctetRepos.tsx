import React, { useEffect, useState } from 'react';

interface ApiOctet { estAuRepos(): boolean; auRepos(): void; reveiller(): void }
const api = (): ApiOctet | undefined => (window as unknown as { AlphabetteOctet?: ApiOctet }).AlphabetteOctet;

/** Lien discret du pied de page : « Mettre Octet au repos » / « Réveiller Octet » (état dans alphabette_octet_v1). */
export const OctetRepos: React.FC = () => {
  const [repos, setRepos] = useState(false);
  useEffect(() => {
    const maj = () => setRepos(!!api()?.estAuRepos());
    maj();
    window.addEventListener('alphabette:octet-change', maj);
    return () => window.removeEventListener('alphabette:octet-change', maj);
  }, []);
  return (
    <button
      type="button"
      className="octet-repos-lien"
      aria-pressed={repos}
      onClick={() => (repos ? api()?.reveiller() : api()?.auRepos())}
    >
      {repos ? 'Réveiller Octet' : 'Mettre Octet au repos'}
    </button>
  );
};
