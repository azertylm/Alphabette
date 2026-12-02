import React, { useEffect, useRef, useState } from 'react';
import { BoutonMicro, NOMS_FOURNISSEURS, categorieDuType, doublonsProbables, incidentRecent, ticketsOuverts, useVoiceFeedback, type TicketOuvert } from '@alphabette/shell';
import {
  AVIS_PAR_HEURE,
  AVIS_PAR_JOUR,
  CATEGORIES,
  DELAI_HUMAIN_MS,
  type Categorie,
  type DonneesLabo,
  type ResumeApp,
  avisCetteHeure,
  avisRestants,
  dejaPlus1,
  dejaVoteAb,
  envoyerAvis,
  ilYa,
  noterAvisHeure,
  plus1,
  voterAb,
} from './labo';

/**
 * @file LaboAvis.tsx
 * Module d'avis affiché sous chaque application sur alphabette.eu :
 * note moyenne, dernière évolution, score de maturité, bêta, top 3 des demandes
 * avec +1, puis (sur demande) le formulaire : étoiles, catégorie, commentaire.
 * Tout ce qui est affiché vient des vrais avis ou des fichiers des agents :
 * sans donnée, rien n'est montré (aucun chiffre ni message inventé).
 */

const AIDE: Record<Categorie, string> = {
  Bug: "Qu'est-ce qui ne marche pas ? Sur quel écran, après quel geste ?",
  Idée: 'Quelle amélioration vous serait vraiment utile ?',
  Design: "Qu'est-ce qui est difficile à lire, à trouver ou à toucher ?",
  Autre: 'Votre remarque…',
};

const ICONE: Record<string, string> = { Bug: '🐞', Idée: '💡', Design: '🎨', Autre: '💬' };

/** Pseudo du Tableau d'Honneur, gardé sur cet appareil seulement pour ne pas le retaper. */
const CLE_PSEUDO = 'labo_pseudo';
const pseudoGarde = () => { try { return localStorage.getItem(CLE_PSEUDO) ?? ''; } catch { return ''; } };
/** Même règle que feedback.php (pseudo_propre) : '' = valable. */
export function refusPseudo(p: string): string {
  const t = p.trim();
  if (!t) return '';
  if (/@|https?:|www\.|\.(fr|com|eu|net|org)\b|\d{5,}/iu.test(t)) return 'Le pseudo ne doit contenir ni e-mail, ni adresse, ni numéro.';
  if (!/^[\p{L}\p{N} ._'’-]{2,24}$/u.test(t)) return 'Le pseudo : 2 à 24 lettres ou chiffres (espaces, points, tirets permis).';
  return '';
}

interface Props {
  appId: string;
  nom: string;
  chemin: string;
  resume?: ResumeApp;
  donnees: DonneesLabo;
  /** false si le serveur des avis ne répond pas (le formulaire est alors masqué). */
  serveurOk: boolean;
  ouvert: boolean;
  onOuvrir: (ouvert: boolean) => void;
  onMaj: () => void;
  /** Ligne d'actions secondaires (Tester, Soutenir), rendue juste sous le bouton d'avis (et sous le formulaire ouvert). */
  actions?: React.ReactNode;
  /** Enveloppe le contenu technique (évolution IA, notes, maturité, bêta, demandes en cours) dans un tiroir replié, rendu en dernier. */
  tiroir?: (contenu: React.ReactNode) => React.ReactNode;
}

export const LaboAvis: React.FC<Props> = ({ appId, nom, chemin, resume, donnees, serveurOk, ouvert, onOuvrir, onMaj, actions, tiroir }) => {
  const [note, setNote] = useState<number | null>(null);
  const [survol, setSurvol] = useState<number | null>(null);
  const [categorie, setCategorie] = useState<Categorie>('Idée');
  const [commentaire, setCommentaire] = useState('');
  const [version, setVersion] = useState<'main' | 'beta'>('main');
  const [piege, setPiege] = useState('');
  const [pseudo, setPseudo] = useState(pseudoGarde);
  // Retour vocal : la dictée remplit catégorie, commentaire et urgence ; le visiteur relit avant d'envoyer.
  const [urgence, setUrgence] = useState<number | null>(null);
  const voix = useVoiceFeedback({
    onResultat: ({ avis }) => {
      setCategorie(categorieDuType(avis.type));
      setCommentaire(avis.resume);
      setUrgence(avis.urgence);
      setDifferent(false);
    },
  });
  const [etat, setEtat] = useState<'repos' | 'envoi' | 'merci' | 'erreur'>('repos');
  const [message, setMessage] = useState('');
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [ab, setAb] = useState(resume?.ab);
  // Dédoublonnage en direct : tickets ouverts de l'appli, comparés au texte pendant la saisie.
  const tickets = useRef<TicketOuvert[] | null>(null);
  const [doublons, setDoublons] = useState<(TicketOuvert & { score: number })[]>([]);
  const [different, setDifferent] = useState(false);
  // Boîte à avis en 10 secondes : moment d'ouverture (délai humain) et zone de texte à viser après un bouton rapide.
  const ouvertLe = useRef(0);
  const zoneTexte = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (ouvert) ouvertLe.current = Date.now();
  }, [ouvert]);
  const choisirRapide = (choix: 'utile' | 'idee' | 'coince') => {
    if (choix === 'utile') { setNote(5); setCategorie('Autre'); }
    else if (choix === 'idee') { setCategorie('Idée'); }
    else { setCategorie('Bug'); }
    if (choix !== 'utile') window.setTimeout(() => zoneTexte.current?.focus(), 0);
  };
  useEffect(() => {
    if (!ouvert || tickets.current) return;
    tickets.current = [];
    ticketsOuverts(appId).then((t) => (tickets.current = t)).catch(() => undefined);
  }, [ouvert, appId]);
  useEffect(() => {
    if (!ouvert || different) return;
    const t = window.setTimeout(() => setDoublons(doublonsProbables(commentaire, tickets.current ?? [], 0.75)), 350);
    return () => window.clearTimeout(t);
  }, [commentaire, ouvert, different]);
  const soutenirDoublon = async (id: string) => {
    await voter(id);
    setDoublons([]);
    setCommentaire('');
    setEtat('merci');
    setMessage('Merci ! Votre « +1 » fait remonter ce problème : il sera traité en priorité.');
    onOuvrir(false);
  };

  const evolution = donnees.evolutions[appId]?.[0];
  const score = donnees.maturite[appId]?.score;
  const beta = donnees.betas[appId];
  const top = resume?.top ?? [];
  const abVotes = ab ?? resume?.ab;

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (note === null && commentaire.trim().length < 5) {
      setEtat('erreur');
      setMessage('Choisissez une note ou écrivez quelques mots.');
      return;
    }
    if (doublons.length && !different) {
      setEtat('erreur');
      setMessage('Ce point est déjà signalé : ajoutez votre « +1 » ci-dessus, ou dites-nous que c’est autre chose.');
      return;
    }
    if ((categorie === 'Bug' || categorie === 'Idée') && commentaire.trim().length < 10) {
      setEtat('erreur');
      setMessage('Quelques mots de plus nous aident vraiment : dites-nous en un peu plus (10 lettres au moins).');
      return;
    }
    const refus = refusPseudo(pseudo);
    if (refus) {
      setEtat('erreur');
      setMessage(refus);
      return;
    }
    if (avisRestants(appId) <= 0) {
      setEtat('erreur');
      setMessage(`Merci ! Vous avez déjà donné ${AVIS_PAR_JOUR} avis aujourd'hui sur ${nom}. Revenez demain.`);
      return;
    }
    if (avisCetteHeure() >= AVIS_PAR_HEURE) {
      setEtat('erreur');
      setMessage(`Merci ! Vous avez déjà envoyé ${AVIS_PAR_HEURE} avis cette heure-ci. Revenez dans un moment.`);
      return;
    }
    if (piege.trim() || Date.now() - ouvertLe.current < DELAI_HUMAIN_MS) {
      // Robot probable (champ piège rempli ou envoi instantané) : remerciement identique, rien n'est envoyé.
      setEtat('merci');
      setMessage('Merci ! Votre avis est enregistré.');
      return;
    }
    setEtat('envoi');
    try {
      await envoyerAvis({
        app_id: appId,
        rating: note,
        category: categorie,
        comment: commentaire.trim(),
        version_tested: version,
        chemin: version === 'beta' && beta ? beta.chemin : chemin,
        site_web: piege,
        ...(pseudo.trim() ? { pseudo: pseudo.trim() } : {}),
        ...(urgence !== null ? { source: 'voix' as const, urgence } : {}),
        ...(incident ? { incident_api: { de: incident.de, type: incident.type, statut: incident.statut } } : {}),
      });
      try { if (pseudo.trim()) localStorage.setItem(CLE_PSEUDO, pseudo.trim()); else localStorage.removeItem(CLE_PSEUDO); } catch { /* rien */ }
      noterAvisHeure();
      setEtat('merci');
      setMessage(pseudo.trim()
        ? `Merci ${pseudo.trim()} ! Votre avis est enregistré. S’il déclenche une amélioration, vous apparaîtrez au Tableau d’Honneur du mois.`
        : 'Merci ! Votre avis est enregistré. Il sera lu et, s’il est retenu, l’appli sera améliorée.');
      setNote(null);
      setCommentaire('');
      setUrgence(null);
      setDifferent(false);
      tickets.current = null;
      onMaj();
    } catch (err) {
      setEtat('erreur');
      setMessage(err instanceof Error ? err.message : "L'envoi n'a pas abouti. Réessayez dans un instant.");
    }
  };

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

  const etoilesAffichees = survol ?? note ?? 0;
  // Un fournisseur d'IA vient d'échouer (quota, clé, panne) : ce n'est pas un bug de l'appli.
  const incident = ouvert && categorie === 'Bug' ? incidentRecent() : null;

  const detailsLabo = (
    <>
      {evolution && (
        <p className="labo__evolution">
          <span aria-hidden="true">✨</span> <strong>Dernière évolution IA</strong> · {ilYa(evolution.date)} : {evolution.message}
        </p>
      )}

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
      {serveurOk ? (
        <div className="carte-labo__cta">
          <p className="carte-labo__accroche" id={`accroche-${appId}`}>Votre avis fait évoluer cette appli — dites-nous ce qui manque ou coince :</p>
          <button type="button" className="labo__bouton labo__bouton--envoyer carte-labo__avis-bouton" aria-expanded={ouvert}
            aria-describedby={`accroche-${appId}`} onClick={() => onOuvrir(!ouvert)}>
            {ouvert ? '✕ Fermer' : <><span aria-hidden="true">💬</span> <span className="carte-labo__avis-texte">Donner mon avis</span> <small>(10 sec)</small></>}
          </button>
        </div>
      ) : (
        <p className="labo__petit">Les avis s'ouvrent bientôt pour cette application.</p>
      )}

      {ouvert && serveurOk && (
        <form className="labo__form" onSubmit={envoyer} noValidate>
          <div className="labo__rapide" role="group" aria-label="Avis en un clic">
            <button type="button" className="labo__puce labo__puce--rapide" onClick={() => choisirRapide('utile')}>Super utile</button>
            <button type="button" className="labo__puce labo__puce--rapide" onClick={() => choisirRapide('idee')}>Une idée d'amélioration</button>
            <button type="button" className="labo__puce labo__puce--rapide" onClick={() => choisirRapide('coince')}>Quelque chose coince</button>
          </div>
          <fieldset className="labo__etoiles" onMouseLeave={() => setSurvol(null)}>
            <legend>Votre note</legend>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                className={n <= etoilesAffichees ? 'labo__etoile labo__etoile--pleine' : 'labo__etoile'}
                aria-pressed={note === n}
                aria-label={`${n} étoile${n > 1 ? 's' : ''} sur 5`}
                onMouseEnter={() => setSurvol(n)}
                onClick={() => setNote(note === n ? null : n)}
              >
                ★
              </button>
            ))}
          </fieldset>

          <fieldset className="labo__categories">
            <legend>C'est plutôt…</legend>
            {CATEGORIES.map((c) => (
              <label key={c} className={c === categorie ? 'labo__puce labo__puce--choisie' : 'labo__puce'}>
                <input type="radio" name={`cat-${appId}`} value={c} checked={c === categorie} onChange={() => setCategorie(c)} />
                {ICONE[c]} {c}
              </label>
            ))}
          </fieldset>

          <label className="labo__champ">
            <span>Votre commentaire</span>
            <textarea
              ref={zoneTexte}
              value={commentaire}
              onChange={(e) => { setCommentaire(e.target.value); if (!e.target.value) setDifferent(false); }}
              maxLength={1000}
              rows={3}
              placeholder={AIDE[categorie]}
            />
          </label>

          {incident && (
            <p className="labo__message" role="status">
              <strong>Incident API Tiers</strong> : {NOMS_FOURNISSEURS[incident.de]} a refusé ou n'a pas pu répondre il y a peu
              ({incident.type === 'quota' ? 'quota atteint' : incident.type === 'cle_invalide' ? 'clé refusée' : incident.type === 'panne' ? 'panne du fournisseur' : incident.type === 'modele_inconnu' ? 'modèle inconnu' : 'pas de réponse'}).
              Ce n'est pas un bug de l'application : votre message sera classé à part, pas comme un bug.
            </p>
          )}
          <BoutonMicro voix={voix} />
          {urgence !== null && (
            <label className="labo__champ">
              <span>Urgence (estimée d'après votre dictée, à corriger si besoin)</span>
              <select value={urgence} onChange={(e) => setUrgence(Number(e.target.value))}>
                <option value={1}>1 · Simple suggestion</option>
                <option value={2}>2 · Gêne légère</option>
                <option value={3}>3 · Gênant</option>
                <option value={4}>4 · Bloque une fonction</option>
                <option value={5}>5 · Bloque tout ou perte de données</option>
              </select>
            </label>
          )}

          {doublons.length > 0 && !different && (
            <div className="labo__doublons" role="status">
              <p className="labo__petit"><strong>Déjà signalé ?</strong> Ce que vous écrivez ressemble à :</p>
              {doublons.map((d) => (
                <div key={d.id} className="labo__doublon">
                  <p className="labo__texte">{ICONE[d.category] ?? '💬'} {d.comment}</p>
                  <button type="button" className="labo__bouton labo__bouton--envoyer" onClick={() => soutenirDoublon(d.id)} disabled={dejaPlus1(d.id)}>
                    {dejaPlus1(d.id) ? 'Déjà soutenu' : '+1 (J’ai aussi ce problème)'}
                  </button>
                </div>
              ))}
              <button type="button" className="labo__puce" onClick={() => { setDifferent(true); setDoublons([]); }}>
                Non, c'est autre chose
              </button>
            </div>
          )}

          {beta && (
            <label className="labo__champ">
              <span>Version testée</span>
              <select value={version} onChange={(e) => setVersion(e.target.value as 'main' | 'beta')}>
                <option value="main">Version actuelle</option>
                <option value="beta">Version bêta</option>
              </select>
            </label>
          )}

          <label className="labo__champ">
            <span>Pseudo (pour apparaître au Tableau d'Honneur si ton avis est retenu)</span>
            <input value={pseudo} onChange={(e) => setPseudo(e.target.value)} maxLength={24} autoComplete="off" spellCheck={false}
              placeholder="Facultatif, ex. : Mouette34" aria-describedby={`pseudo-aide-${appId}`} />
            <small id={`pseudo-aide-${appId}`} className="labo__petit">
              Facultatif et public. Ne mets pas ton nom complet ni ton e-mail : un surnom suffit.
            </small>
          </label>

          {/* Piège à robots : invisible pour un humain, laissé vide. */}
          <label className="labo__piege" aria-hidden="true">
            Site web
            <input type="text" tabIndex={-1} autoComplete="off" value={piege} onChange={(e) => setPiege(e.target.value)} />
          </label>

          <p className="labo__petit">
            Votre avis est public et anonyme. Pour aider à corriger, il emporte la taille de l'écran, le type d'appareil, les
            dernières erreurs techniques de l'appli et le nom de quelques réglages d'affichage. Clés, e-mails, numéros et
            adresses sont effacés avant l'envoi.
          </p>

          <button type="submit" className="labo__bouton labo__bouton--envoyer" disabled={etat === 'envoi'}>
            {etat === 'envoi' ? 'Envoi…' : 'Envoyer mon avis'}
          </button>
        </form>
      )}

      {message && (
        <p className={etat === 'erreur' ? 'labo__message labo__message--erreur' : 'labo__message'} role="status">
          {message}
        </p>
      )}

      {actions}
      {tiroir ? tiroir(detailsLabo) : detailsLabo}
    </div>
  );
};
