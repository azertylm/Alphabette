import React from 'react';
import type { RegistryApp } from '../types';
import { RegistryIcon } from '../components/RegistryIcon';
import { ImageLegere } from '../components/ImageLegere';
import { BadgeMetal, NutriBadge, NutriFiche, noterTest } from '@alphabette/shell';
import type { ResultatNutri } from '@alphabette/shell';
import { GouvernanceFiche, PastilleStatut } from './GouvernanceFiche';
import { LaboAvis } from './LaboAvis';
import { ilYaCourt } from './labo';
import type { DonneesAtelier, DonneesGouvernance, DonneesLabo, PassageApp, ResumeApp } from './labo';

/**
 * @file CarteLabo.tsx
 * Carte d'application d'alphabette.eu (Laboratoire) : UNE seule carte, compacte, pour TOUTES les applis
 * (elle est rendue par la boucle du registre dans Accueil.tsx, aucune carte codée en dur).
 *
 * Hiérarchie (fermée par défaut, moins d'un écran de téléphone) :
 *  1. en-tête : vignette + titre + « par … » (une seule fois) + UNE ligne statut · note ;
 *  2. description (2 lignes au plus) ;
 *  3. accroche + gros bouton « 💬 Donner mon avis (10 sec) » (CTA n°1) ;
 *  4. « ▶ Tester l'appli » + « ♥ » (pilule compacte) ;
 *  5. tiroir « ✨ Détails Labo · … ▾ » (évolution IA, Avant / Après, Atelier, gouvernance, Signaler…).
 */

export interface CarteLaboProps {
  app: RegistryApp;
  nom: string;
  /** Nom du créateur affiché sous le titre (déjà résolu : « Alphabette » pour les applis maison). */
  createur: string;
  /** Adresse de la Carte Collector du créateur, si elle existe. */
  createurHref?: string;
  cheminApp: string;
  resultatNutri: ResultatNutri | null;
  resume?: ResumeApp;
  seuilFr: number;
  gouv: DonneesGouvernance | null;
  atelier: DonneesAtelier;
  passage?: PassageApp;
  soutiens: number;
  dejaSoutenu: boolean;
  messageSoutien?: string;
  donnees: DonneesLabo;
  serveurAvis: boolean;
  /** Votes « passage sur alphabette.fr » gardés sur cet appareil pour cette application. */
  votesFr: number;
  onVoterFr: () => void;
  onSoutenir: () => void;
  onAvantApres: () => void;
  onSignaler: () => void;
}

/** Une ligne : « 2 / 10 avis pour passer sur alphabette.fr » + barre. Le chiffre est le nombre réel d'avis positifs (4-5 étoiles) reçus. */
const JaugePassage: React.FC<{ positifs: number; seuil: number }> = ({ positifs, seuil }) => {
  const n = Math.max(0, Math.min(positifs, seuil));
  const atteint = positifs >= seuil;
  const texte = atteint ? `✓ ${seuil} / ${seuil} avis : prête à passer sur alphabette.fr` : `${n} / ${seuil} avis pour passer sur alphabette.fr`;
  return (
    <div className="carte-labo__jauge">
      <p className="carte-labo__jauge-texte" id={`jauge-${n}-${seuil}`}>{texte}</p>
      <div className="carte-labo__jauge-piste" role="progressbar" aria-valuemin={0} aria-valuemax={seuil} aria-valuenow={n}
        aria-valuetext={`${n} avis positifs sur ${seuil} pour passer sur alphabette.fr`} title="Avis positifs (4 ou 5 étoiles) reçus">
        <div className="carte-labo__jauge-barre" style={{ width: `${(n / seuil) * 100}%` }} />
      </div>
    </div>
  );
};

export const CarteLabo: React.FC<CarteLaboProps> = ({
  app, nom, createur, createurHref, cheminApp, resultatNutri, resume, seuilFr, gouv, atelier, passage, soutiens, dejaSoutenu, messageSoutien,
  donnees, serveurAvis, votesFr, onVoterFr, onSoutenir, onAvantApres, onSignaler,
}) => {
  const fiche = gouv?.apps[app.id];
  const evolution = donnees.evolutions[app.id]?.[0];
  const noteAtelier = atelier.apps[app.id]?.note;
  const lien = app.url || '#';
  const externe = app.communaute && !app.heberge ? { target: '_blank', rel: 'noopener noreferrer' } : {};
  const aNote = resume?.moyenne != null && resume.nb_notes > 0;

  // Libellé du tiroir : uniquement ce qui existe vraiment (aucun chiffre inventé).
  const resumeTiroir = ['✨ Détails Labo'];
  if (typeof noteAtelier === 'number') resumeTiroir.push(`Atelier ${noteAtelier}/100`);
  if (evolution) resumeTiroir.push(`Évolution IA (${ilYaCourt(evolution.date)})`);

  return (
    <article
      className="labo-carte carte-labo"
      data-octet-card="" data-octet-perch="card" data-octet-summary={app.description || undefined} data-octet-url={app.url || undefined}
      data-app-id={app.id}
    >
      <header className="carte-labo__tete">
        <span className={app.cover ? 'carte-labo__vignette carte-labo__vignette--cover' : 'carte-labo__vignette'} aria-hidden="true">
          {app.cover ? (
            <ImageLegere src={app.cover} sizes="84px" width={84} height={84} loading="lazy" decoding="async" alt="" />
          ) : (
            <RegistryIcon name={app.icon} />
          )}
        </span>
        <div className="carte-labo__id">
          <h3 className="carte-labo__titre" data-octet-title="">{nom}</h3>
          <p className="carte-labo__createur">
            par {createurHref ? <a href={createurHref} title={`Carte Collector de ${createur}`}>{createur}</a> : <strong>{createur}</strong>}
          </p>
          <p className="carte-labo__etat">
            {fiche && gouv ? (
              <PastilleStatut fiche={fiche} donnees={gouv} />
            ) : (
              <span className={app.vitrine ? 'collectif-statut collectif-statut--validee' : 'collectif-statut'}>
                {app.vitrine ? '✓ Validée' : app.badge === 'Nouveau' ? 'Nouveau' : '🧪 En test'}
              </span>
            )}
            {aNote && resume ? (
              <span className="carte-labo__note" aria-label={`Note moyenne ${resume.moyenne!.toLocaleString('fr-FR')} sur 5, ${resume.nb_notes} notes`}>
                <span aria-hidden="true">★</span> {resume.moyenne!.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}/5
              </span>
            ) : (
              <span className="carte-labo__note carte-labo__note--vide">Pas encore noté</span>
            )}
          </p>
        </div>
      </header>

      {app.description && <p className="carte-labo__desc">{app.description}</p>}

      {!app.vitrine && seuilFr > 0 && <JaugePassage positifs={resume?.positifs ?? 0} seuil={seuilFr} />}

      {!app.vitrine && (
        <div className="votes-fr">
          <button type="button" className={votesFr > 0 ? 'votes-fr__bouton votes-fr__bouton--vote' : 'votes-fr__bouton'} onClick={onVoterFr}
            aria-label={votesFr > 0 ? `Vote enregistré ✓ pour ${nom}. Appuyer pour retirer mon vote.` : `Voter pour son passage sur alphabette.fr : ${nom}`}>
            {votesFr > 0 ? 'Vote enregistré ✓' : 'Voter pour son passage sur alphabette.fr'}
          </button>
          <p className="votes-fr__compteur" role="status">
            {votesFr} vote{votesFr > 1 ? 's' : ''} sur cet appareil{votesFr > 0 ? ' · touchez pour retirer' : ''}
          </p>
        </div>
      )}

      <LaboAvis
        appId={app.id}
        nom={nom}
        chemin={cheminApp}
        resume={resume}
        donnees={donnees}
        serveurOk={serveurAvis}
        actions={
          <div className="carte-labo__actions">
            <a className="labo__bouton carte-labo__tester" href={lien} data-ab-prefetch="" {...externe} onClick={() => noterTest({ appId: app.id, nom, chemin: cheminApp })}>
              <span aria-hidden="true">▶</span> Tester l'appli
            </a>
            <button type="button" className="labo__bouton carte-labo__coeur" disabled={dejaSoutenu} onClick={onSoutenir}
              aria-label={`Soutenir ${nom} (${soutiens} soutiens)`}>
              <span aria-hidden="true">♥</span> <span className="collectif-compteur">{soutiens}</span>
            </button>
          </div>
        }
        tiroir={(contenu) => (
          <>
            {messageSoutien && <p className="labo__petit" role="status">{messageSoutien}</p>}
            <details className="carte-labo__tiroir">
              <summary>
                <span className="carte-labo__tiroir-titre">{resumeTiroir.join(' · ')}</span>
                <span className="carte-labo__tiroir-fleche" aria-hidden="true">▾</span>
              </summary>
              <div className="carte-labo__tiroir-corps">
                {contenu}
                <p className="carte-labo__badges">
                  {app.badges?.map((b) => <BadgeMetal key={b} type={b} />)}
                  <NutriBadge resultat={resultatNutri} />
                  {app.communaute && !fiche?.badge && <span className="collectif-statut collectif-statut--communaute">Communauté</span>}
                  {fiche?.badge && gouv && (
                    <span className="collectif-statut collectif-statut--communaute" title={`${gouv.regle.titre} ${gouv.regle.texte}`}>
                      {fiche.badge.emoji} {fiche.badge.libelle}
                    </span>
                  )}
                  {app.heberge && <span className="collectif-statut" title="Hébergée par Alphabette dans un cadre isolé">🔒 Isolée</span>}
                  {atelier.jury[app.id]?.teste_au_labo && (
                    <span className="collectif-statut collectif-statut--validee"
                      title={`Contrôles automatiques de l'Atelier qualité réussis (contrôle technique ${atelier.jury[app.id].controle_technique}/100) — ce n'est pas une certification`}>
                      ✓ Testé au Labo
                    </span>
                  )}
                </p>
                <NutriFiche resultat={resultatNutri} />
                {fiche && gouv && <GouvernanceFiche fiche={fiche} donnees={gouv} dansTiroir />}
                <div className="carte-labo__outils">
                  {passage && (
                    <button type="button" className="labo__bouton carte-labo__compact" aria-haspopup="dialog" onClick={onAvantApres}
                      aria-label={`Avant / Après : ce qui a changé sur ${nom} au dernier passage des agents`}>
                      ↔ Avant / Après
                    </button>
                  )}
                  {typeof noteAtelier === 'number' && (
                    <a href={`/atelier/${app.id}/`} title="Rapport de l'Atelier qualité : sécurité, téléphone, lisibilité, vitesse">
                      🔧 Atelier : {noteAtelier}/100
                    </a>
                  )}
                  {app.communaute && (
                    <a href={`/badge/?app=${encodeURIComponent(app.id)}`} title="Badge « Passé au Crash-Test » à intégrer sur son site ou GitHub">
                      🏅 Badge Crash-Test
                    </a>
                  )}
                  <button type="button" className="ri-bouton" data-remonter-idee={nom} aria-haspopup="dialog">💡 Remonter l'idée</button>
                  <button type="button" className="carte-labo__signaler" onClick={onSignaler}>⚑ Signaler</button>
                </div>
              </div>
            </details>
          </>
        )}
      />
    </article>
  );
};
