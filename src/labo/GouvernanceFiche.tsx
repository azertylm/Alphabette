import React from 'react';
import type { DonneesGouvernance, FicheGouvernance } from './labo';

/**
 * Gouvernance .eu / .fr, visible sur chaque carte d'alphabette.eu :
 *  - le statut (incubation → test communautaire → validée) ;
 *  - pour une application de créateur : son auteur et le badge « Application de créateur » (elle reste sur alphabette.eu) ;
 *  - les 3 critères mesurés, avec ce qu'il reste à faire, lisibles sans jargon.
 * Rien n'est affiché tant que les mesures de la nuit ne sont pas publiées (aucun statut inventé).
 */
export function PastillesGouvernance({ fiche, donnees }: { fiche: FicheGouvernance; donnees: DonneesGouvernance }) {
  const statut = donnees.statuts.find((s) => s.id === fiche.statut);
  return (
    <>
      <span className={fiche.statut === 'validee' ? 'collectif-statut collectif-statut--validee' : 'collectif-statut'} title={statut?.phrase}>
        {statut?.emoji} {statut?.libelle}
      </span>
      {fiche.badge && (
        <span className="collectif-statut collectif-statut--communaute" title={`${donnees.regle.titre} ${donnees.regle.texte}`}>
          {fiche.badge.emoji} {fiche.badge.libelle}
        </span>
      )}
    </>
  );
}

/** Une seule pastille de statut (incubation, test communautaire, validée), pour l'en-tête compact de la carte. */
export function PastilleStatut({ fiche, donnees }: { fiche: FicheGouvernance; donnees: DonneesGouvernance }) {
  const statut = donnees.statuts.find((s) => s.id === fiche.statut);
  return (
    <span className={fiche.statut === 'validee' ? 'collectif-statut collectif-statut--validee' : 'collectif-statut'} title={statut?.phrase}>
      {statut?.emoji} {statut?.libelle}
    </span>
  );
}

/** Détail des 3 critères. `dansTiroir` : le tiroir « Détails Labo » sert déjà de titre, pas de second dépliant. */
export function GouvernanceFiche({ fiche, donnees, dansTiroir = false }: { fiche: FicheGouvernance; donnees: DonneesGouvernance; dansTiroir?: boolean }) {
  const etape = Array.isArray(fiche.prochaine_etape) ? fiche.prochaine_etape : [];
  const Racine = dansTiroir ? 'div' : 'details';
  return (
    <Racine className="collectif-gouvernance">
      {!dansTiroir && <summary>Où en est cette application ?</summary>}
      <p className="labo__petit">{donnees.statuts.find((s) => s.id === fiche.statut)?.phrase}</p>
      {!fiche.proprietaire && (
        <p className="labo__petit"><strong>Créée par {fiche.auteur}.</strong> {donnees.regle.texte}</p>
      )}
      <ul className="collectif-gouvernance__criteres">
        {(Object.keys(fiche.criteres) as (keyof FicheGouvernance['criteres'])[]).map((k) => {
          const c = fiche.criteres[k];
          return (
            <li key={k}>
              <span aria-hidden="true">{c.ok ? '✅' : '⬜'}</span>{' '}
              <strong>{donnees.criteres[k]?.libelle ?? k}</strong>
              <span className="visually-hidden">{c.ok ? ' : critère rempli' : ' : critère pas encore rempli'}</span>
              {!c.ok && c.manque.length > 0 && <span className="labo__petit"> — {c.manque.join(' ; ')}</span>}
            </li>
          );
        })}
      </ul>
      {etape.length > 0 && <p className="labo__petit"><strong>Pour progresser :</strong> {etape.join(' ; ')}.</p>}
      {typeof fiche.prochaine_etape === 'string' && <p className="labo__petit">{fiche.prochaine_etape}</p>}
    </Racine>
  );
}
