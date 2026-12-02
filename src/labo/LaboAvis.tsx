import React, { useState } from 'react';
import { ouvrirTiroirAvis } from '@alphabette/shell';
import { type DonneesLabo, type ResumeApp, dejaPlus1, dejaVoteAb, ilYa, plus1, voterAb } from './labo';

/**
 * @file LaboAvis.tsx
 * Module d'avis affiché sous chaque application sur alphabette.eu :
 * accroche + bouton « Donner mon avis (10 sec) » qui ouvre le tiroir express partagé
 * (packages/shell/src/labo/tiroirAvis.ts : note en 1 tap, puces, dictée, envoi), puis,
 * dans le tiroir « Détails Labo » : dernière évolution, maturité, bêta, top 3 des demandes avec +1.
 * Tout ce qui est affiché vient des vrais avis ou des fichiers des agents :
 * sans donnée, rien n'est montré (aucun chiffre ni message inventé).
 */

const ICONE: Record<string, string> = { Bug: '🐞', Idée: '💡', Design: '🎨', Autre: '💬' };

interface Props {
  appId: string;
  nom: string;
  chemin: string;
  resume?: ResumeApp;
  donnees: DonneesLabo;
  /** false si le serveur des avis ne répond pas (le bouton est alors remplacé par un message). */
  serveurOk: boolean;
  /** Ligne d'actions secondaires (Tester, Soutenir), rendue juste sous le bouton d'avis. */
  actions?: React.ReactNode;
  /** Enveloppe le contenu technique (évolution IA, notes, maturité, bêta, demandes en cours) dans un tiroir replié, rendu en dernier. */
  tiroir?: (contenu: React.ReactNode) => React.ReactNode;
}

export const LaboAvis: React.FC<Props> = ({ appId, nom, chemin, resume, donnees, serveurOk, actions, tiroir }) => {
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [ab, setAb] = useState(resume?.ab);
  const [message, setMessage] = useState('');

  const evolution = donnees.evolutions[appId]?.[0];
  const score = donnees.maturite[appId]?.score;
  const beta = donnees.betas[appId];
  const top = resume?.top ?? [];
  const abVotes = ab ?? resume?.ab;

  const voter = async (id: string) => {
    if (dejaPlus1(id)) return;
    try {
      const r = await plus1(id);
      setVotes((v) => ({ ...v, [id]: r.upvotes }));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Vote impossible pour le moment.');
    }
  };

  const choisirVersion = async (choix: 'actuelle' | 'beta') => {
    if (dejaVoteAb(appId)) return;
    try {
      const r = await voterAb(appId, choix);
      setAb(r.ab);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Vote impossible pour le moment.');
    }
  };

  const detailsLabo = (
    <>
      {donnees.notes[appId]?.[0]?.technique?.length ? (
        <details className="labo__notes">
          <summary>Notes techniques · {ilYa(donnees.notes[appId][0].date)}</summary>
          <ul>{donnees.notes[appId][0].technique.map((l) => <li key={l}>{l}</li>)}</ul>
        </details>
      ) : null}

      {typeof score === 'number' && <p className="labo__ligne"><span className="labo__maturite">Maturité {score}/100</span></p>}

      {beta && (
        <div className="labo__beta">
          <a className="labo__bouton labo__bouton--beta" href={beta.chemin}>
            🧪 Tester la nouvelle version générée par l'IA [Version Bêta]
          </a>
          {beta.resume && <p className="labo__petit">{beta.resume}</p>}
          <div className="labo__ab" role="group" aria-label="Quelle version préférez-vous ?">
            <button type="button" className="labo__puce" disabled={dejaVoteAb(appId)} onClick={() => choisirVersion('actuelle')}>
              Je préfère l'actuelle{abVotes ? ` (${abVotes.actuelle})` : ''}
            </button>
            <button type="button" className="labo__puce" disabled={dejaVoteAb(appId)} onClick={() => choisirVersion('beta')}>
              Je préfère la bêta{abVotes ? ` (${abVotes.beta})` : ''}
            </button>
          </div>
        </div>
      )}

      {top.length > 0 && (
        <ul className="labo__top" aria-label={`Demandes en cours pour ${nom}`}>
          {top.slice(0, 3).map((avis) => {
            const deja = dejaPlus1(avis.id);
            return (
              <li key={avis.id}>
                <span className="labo__texte">
                  <span aria-hidden="true">{ICONE[avis.category] ?? '💬'}</span> {avis.comment}
                </span>
                <button
                  type="button"
                  className="labo__plus1"
                  onClick={() => voter(avis.id)}
                  disabled={deja}
                  aria-label={`Je veux ça aussi : ${avis.comment.slice(0, 60)}`}
                  title="Je veux ça aussi !"
                >
                  +1 <small>· {votes[avis.id] ?? avis.upvotes}</small>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );

  return (
    <div className="labo carte-labo__avis" data-octet-zone="avis">
      {evolution && (
        <p className="labo__evolution carte-labo__impact">
          <span aria-hidden="true">💬</span> <strong>Suite aux retours du Labo</strong> → {evolution.message} <span className="carte-labo__impact-date">({ilYa(evolution.date)})</span>
        </p>
      )}
      {serveurOk ? (
        <div className="carte-labo__cta">
          <p className="carte-labo__accroche" id={`accroche-${appId}`}>Votre avis fait évoluer cette appli — dites-nous ce qui manque ou coince :</p>
          <button type="button" className="labo__bouton labo__bouton--envoyer carte-labo__avis-bouton" aria-haspopup="dialog"
            aria-describedby={`accroche-${appId}`} onClick={() => ouvrirTiroirAvis({ appId, nom, chemin })}>
            <span aria-hidden="true">💬</span> <span className="carte-labo__avis-texte">Donner mon avis</span> <small>(10 sec)</small>
          </button>
        </div>
      ) : (
        <p className="labo__petit">Les avis s'ouvrent bientôt pour cette application.</p>
      )}

      {message && <p className="labo__message labo__message--erreur" role="status">{message}</p>}

      {actions}
      {tiroir ? tiroir(detailsLabo) : detailsLabo}
    </div>
  );
};
