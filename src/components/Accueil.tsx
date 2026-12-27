import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { RegistryApp } from '../types';
import { fetchPublicApps } from '../services/registryService';
import { RegistryIcon } from './RegistryIcon';
import { ImageLegere } from './ImageLegere';
import { MODE_LABO, cheminApp, chargerAtelier, chargerChangelogLabo, chargerDonneesLabo, chargerNotesCitoyennes, chargerCertificats, chargerEcoScores, chargerGouvernance, chargerResumes, type CertificatReseau, type DonneesGouvernance, type DonneesAtelier, type EcoScore, type DonneesLabo, type NoteVersion, type PassageApp, type Resumes } from '../labo/labo';
import { AvantApres } from '../labo/AvantApres';
import { TableauHonneur } from '../labo/TableauHonneur';
import { BoiteIdees } from '../labo/BoiteIdees';
import { CarteLabo } from '../labo/CarteLabo';
import { Signaler } from '../labo/Signaler';
import { chargerSoutiens, dejaSoutenu, soutenir } from '../labo/collectif';
import { useVotesFr } from '../labo/votesFr';
import { RecapVotesFr } from '../labo/RecapVotesFr';
import { installerRetourTest, BadgeMetal, CarteSquelette, EcranVide, FioleLabo, NutriBadge, celebrerSiNouveau, cleCategorie, resultatPour, useNutri } from '@alphabette/shell';
import { LivresIntro } from './LivresUne';
import { SurprendsMoi } from './SurprendsMoi';
import { CommentCaMarche } from './CommentCaMarche';

/** Seuil du passage .eu → .fr : 10 avis positifs, ratio ≥ 75 % (CLAUDE.md). */
const SEUIL_FR = 10;
/** « Léa Dupont » → « lea-dupont » : adresse de la Carte Collector (/createur/<handle>/). */
export const handleCreateur = (nom: string) =>
  nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

type FiltreCollectif = 'toutes' | 'officiel' | 'communaute' | 'nouveautes' | 'test' | 'votes';
const FILTRES: { id: FiltreCollectif; nom: string }[] = [
  { id: 'toutes', nom: 'Toutes' },
  { id: 'officiel', nom: 'Officiel' },
  { id: 'communaute', nom: 'Communauté' },
  { id: 'nouveautes', nom: 'Nouveautés' },
  { id: 'test', nom: 'En test' },
  { id: 'votes', nom: 'Mes votes .fr' },
];
/** « Nouveauté » : ajoutée il y a moins de 60 jours, ou marquée Nouveau dans le registre. */
const estNouvelle = (app: RegistryApp) =>
  app.badge === 'Nouveau' || (Boolean(app.createdAt) && Date.now() - new Date(app.createdAt).getTime() < 60 * 86_400_000);

/**
 * @file Accueil.tsx
 * Haut de la page d'accueil d'alphabette.fr (maquette « Kiosque clair ») :
 * une phrase simple, une recherche, puis les applications en grosses tuiles.
 *
 * Les tuiles viennent du registre central (statut « actif ») : retirer ou
 * ajouter une application dans le registre suffit, rien à modifier ici.
 * Les tailles sont en rem : le bouton BIG de la barre agrandit tout.
 */

const PETITS_MOTS = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'et', 'à', 'au', 'aux', 'en', 'the']);
const SIGLES = new Set(['ia', 'lsf', 'tv']);

/** Le registre écrit les noms en capitales (« SENIOR BON PLAN ») : on les rend lisibles. */
export function nomLisible(nom: string): string {
  if (nom !== nom.toUpperCase()) return nom; // déjà écrit avec soin (« Goat Chèvre The King »)
  return nom
    .toLowerCase()
    .split(/(\s+|-|'|’)/)
    .map((mot, index) => {
      if (SIGLES.has(mot)) return mot.toUpperCase();
      if (mot.startsWith('ia') && mot.length > 2 && index === 0) return `IA ${mot.charAt(2).toUpperCase()}${mot.slice(3)}`; // IADÉBAT
      if (index > 0 && (PETITS_MOTS.has(mot) || mot === 'l' || mot === 'd')) return mot;
      return mot.charAt(0).toUpperCase() + mot.slice(1);
    })
    .join('');
}

const sansAccent = (texte: string) =>
  texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

interface AccueilProps {
  /** Nombre d'applications en ligne (affiché dans la phrase d'accroche). */
  appsCount: number;
}

export const Accueil: React.FC<AccueilProps> = ({ appsCount }) => {
  const nutri = useNutri();
  const cleNutri = (app: RegistryApp) => app.cle ?? app.subdomain ?? app.slug;
  const [apps, setApps] = useState<RegistryApp[]>([]);
  const [etat, setEtat] = useState<'chargement' | 'ok' | 'erreur'>('chargement');
  const [recherche, setRecherche] = useState('');

  const charger = () => {
    setEtat('chargement');
    fetchPublicApps()
      .then((liste) => {
        setApps(liste);
        setEtat('ok');
      })
      .catch(() => setEtat('erreur'));
  };
  useEffect(charger, []);

  // Laboratoire alphabette.eu : avis des visiteurs et fichiers des agents.
  const [resumes, setResumes] = useState<Resumes | null>(null);
  const [serveurAvis, setServeurAvis] = useState<boolean | null>(null);
  const [donnees, setDonnees] = useState<DonneesLabo>({ evolutions: {}, notes: {}, maturite: {}, betas: {} });
  const [notesFr, setNotesFr] = useState<Record<string, NoteVersion[]>>({});
  const [eco, setEco] = useState<Record<string, EcoScore>>({});
  const [certs, setCerts] = useState<Record<string, CertificatReseau>>({});
  const chargerAvis = () =>
    chargerResumes()
      .then((r) => {
        setResumes(r);
        setServeurAvis(true);
      })
      .catch(() => setServeurAvis(false));
  // Un avis vient d'être envoyé (tiroir express, bouton « 💬 Avis » de la barre) : note et compteur de la carte se mettent à jour sans recharger.
  useEffect(() => {
    if (!MODE_LABO) return undefined;
    const maj = () => { chargerAvis(); };
    window.addEventListener('alphabette:avis-envoye', maj);
    const retour = installerRetourTest(); // bulle d'Octet, une seule fois, au retour d'un test
    return () => { window.removeEventListener('alphabette:avis-envoye', maj); retour(); };
  }, []);
  // Collectif (alphabette.eu) : filtres, soutiens, proposition d'application.
  const [filtre, setFiltre] = useState<FiltreCollectif>('toutes');
  const [soutiens, setSoutiens] = useState<Record<string, number>>({});
  const [messageSoutien, setMessageSoutien] = useState<{ id: string; texte: string } | null>(null);
  // Atelier qualité (notes de la nuit, badge « Testé au Labo ») et signalements (Le Parapluie).
  const [atelier, setAtelier] = useState<DonneesAtelier>({ apps: {}, jury: {} });
  const [aSignaler, setASignaler] = useState<{ id: string; nom: string } | null>(null);
  const { votes: votesFr, basculer: voterFr, echec: voteRefuse } = useVotesFr();
  // Gouvernance .eu / .fr : statut (incubation, test communautaire, validée) et critères mesurés de chaque appli.
  const [gouv, setGouv] = useState<DonneesGouvernance | null>(null);
  // Bouton « Avant / Après » : dernier passage des agents par appli (api/labo/changelog-labo.json).
  const [changelog, setChangelog] = useState<Record<string, PassageApp>>({});
  const [avantApres, setAvantApres] = useState<{ id: string; nom: string } | null>(null);
  const noms = useMemo(() => Object.fromEntries(apps.map((a) => [a.id, nomLisible(a.name)])), [apps]);
  useEffect(() => {
    if (!MODE_LABO) return;
    chargerSoutiens().then(setSoutiens);
    chargerAtelier().then(setAtelier);
    chargerGouvernance().then(setGouv);
    chargerChangelogLabo().then(setChangelog);
    // Ancienne adresse du formulaire : la Salle d'embarquement la remplace.
    if (window.location.hash === '#proposer') window.location.replace('/proposer/');
  }, []);
  const soutenirApp = async (id: string) => {
    const r = await soutenir(id);
    if (r.ok && typeof r.soutiens === 'number') setSoutiens((s) => ({ ...s, [id]: r.soutiens as number }));
    setMessageSoutien({ id, texte: r.ok ? 'Merci pour votre soutien !' : r.message ?? '' });
  };

  useEffect(() => {
    if (!MODE_LABO) {
      chargerNotesCitoyennes().then(setNotesFr);
      chargerEcoScores().then(setEco);
      chargerCertificats().then(setCerts);
      return;
    }
    chargerAvis();
    chargerDonneesLabo().then(setDonnees);
  }, []);

  // Confettis sur de vrais événements seulement : une appli devient éligible au .fr (10e avis positif,
  // ratio ≥ 75 %) ou y est transférée. Le premier passage d'un visiteur note l'état sans fêter.
  useEffect(() => {
    if (!MODE_LABO || !resumes || etat !== 'ok') return;
    for (const app of apps) {
      const r = resumes.apps[app.id];
      const positifs = r?.positifs ?? 0;
      celebrerSiNouveau('eligible_fr', app.id, positifs >= SEUIL_FR && r!.nb_notes > 0 && positifs / r!.nb_notes >= 0.75);
      celebrerSiNouveau('transfert_fr', app.id, Boolean(app.vitrine));
    }
  }, [apps, resumes, etat]);

  const visibles = useMemo(() => {
    const q = sansAccent(recherche.trim());
    // Sans recherche : les jeux sont regroupés derrière la tuile « Petits Jeux ».
    // Avec une recherche, on cherche partout, jeux compris.
    const mesVotes = MODE_LABO && filtre === 'votes';
    let liste = q
      ? apps.filter((app) => sansAccent(`${app.name} ${app.description ?? ''} ${app.createur ?? ''}`).includes(q))
      : apps.filter((app) => mesVotes || !app.groupe);
    if (MODE_LABO && filtre !== 'toutes') {
      liste = liste.filter((app) =>
        filtre === 'officiel' ? !app.communaute
        : filtre === 'communaute' ? Boolean(app.communaute)
        : filtre === 'nouveautes' ? estNouvelle(app)
        : filtre === 'votes' ? !app.vitrine && Boolean(votesFr[app.id])
        : !app.vitrine);
    }
    // Ordre choisi dans le registre (champ « ordre »), puis les autres par ordre alphabétique.
    return [...liste].sort(
      (a, b) => (a.ordre ?? 999) - (b.ordre ?? 999) || a.name.localeCompare(b.name, 'fr'),
    );
  }, [apps, recherche, filtre, votesFr]);

  return (
    <div className="accueil">
      <section className="accueil__haut pop-halo">
        {/* La Météo du Labo vit désormais dans la double barre (pastille, @alphabette/shell) : plus de bandeau séparé ici. */}
        {MODE_LABO ? (
          <>
            <h1 className="accueil__banniere">
              <ImageLegere src="/assets/alphabette-banniere.webp" sizes="(max-width: 56rem) 100vw, 56rem" width={1200} height={670} fetchPriority="high" decoding="async"
                alt="Alphabette — L'atelier collectif des applications utiles et indépendantes." />
            </h1>
            <p className="accueil__promesse-labo">
              Testez les applis du Laboratoire et donnez votre avis en 10 secondes : vos retours guident directement leurs prochaines améliorations.
            </p>
            <LivresIntro />
            <div className="collectif-actions">
              <a className="labo__bouton labo__bouton--envoyer" href="/proposer/">
                ＋ Proposer une application
              </a>
              <a className="labo__bouton" href="/rejoindre/">Rejoindre le réseau (badge)</a>
            </div>
            <a className="atelier-une" href="/50-idees-logiciels-decouverte.html">
              <span className="atelier-une__icone" aria-hidden="true">💡</span>
              <span className="atelier-une__texte">
                <strong>Atelier d'idées · 1440 applis</strong>
                <span>douze univers d'idées</span>
              </span>
              <span className="atelier-une__fleche" aria-hidden="true">→</span>
            </a>
            <p className="collectif-raccourcis">
              <a href="#tableau-honneur">🏆 Tableau d'Honneur</a>
              <a href="#idees">💡 Quelle prochaine appli ?</a>
            </p>
          </>
        ) : (
        <div className="accueil__hero">
          <ImageLegere className="accueil__logo" src="/assets/alphabette-banniere.webp" sizes="(max-width: 525px) 80vw, 420px" width={1200} height={670} fetchPriority="high" decoding="async" alt="Alphabette" />
          <h1 className="accueil__titre" data-octet-perch="hero">Des applications françaises utiles, sans pub et sans pistage</h1>
          <p className="accueil__promesse">Alphabette rassemble des applications simples, utilisables tout de suite par tous les âges. Vos données restent sur votre appareil.</p>
          <div className="accueil__cta">
            <a className="accueil__cta-principal" href="#nos-applications">Explorer les applications</a>
            <a className="accueil__cta-secondaire" href="https://alphabette.eu">Découvrir le Labo (alphabette.eu)</a>
          </div>
        </div>
        )}

        <label className="accueil__recherche">
          <Search aria-hidden="true" />
          <span className="accueil__cache">Chercher une application</span>
          <input
            type="search"
            value={recherche}
            onChange={(event) => setRecherche(event.target.value)}
            placeholder="Que cherchez-vous ?"
            autoComplete="off"
          />
        </label>
        <SurprendsMoi apps={visibles} />
        <p className="ri-entree">
          <button type="button" className="ri-bouton" data-remonter-idee="" aria-haspopup="dialog">💡 Remonter l'idée</button>
        </p>
      </section>

      <CommentCaMarche />

      <section id="nos-applications" className="accueil__applis" aria-label="Nos applications">
        <h2 className="accueil__rubrique">
          {recherche.trim() ? `${visibles.length} résultat${visibles.length > 1 ? 's' : ''}` : MODE_LABO ? 'Les applications du collectif' : 'Nos applications'}
        </h2>
        {MODE_LABO && (
          <div className="collectif-filtres" role="group" aria-label="Filtrer les applications">
            {FILTRES.map((f) => (
              <button key={f.id} type="button" aria-pressed={filtre === f.id}
                className={filtre === f.id ? 'labo__puce labo__puce--choisie' : 'labo__puce'} onClick={() => setFiltre(f.id)}>
                {f.nom}
              </button>
            ))}
          </div>
        )}

        {MODE_LABO && etat === 'ok' && (
          <RecapVotesFr votes={votesFr} noms={Object.fromEntries(apps.filter((a) => !a.vitrine).map((a) => [a.id, nomLisible(a.name)]))}
            liens={Object.fromEntries(apps.map((a) => [a.id, a.url || '#']))} />
        )}
        {voteRefuse && <p className="accueil__message" role="alert">Votre vote n'a pas pu être gardé : le navigateur refuse ou manque de place.</p>}

        {etat === 'chargement' && <p className="accueil__cache" role="status">Chargement des applications…</p>}

        {etat === 'erreur' && (
          <EcranVide type="erreur-reseau" texte="La liste des applications n'a pas pu être chargée." onReessayer={charger} />
        )}

        {etat === 'ok' && visibles.length === 0 && (
          <EcranVide type="aucun-resultat" texte={filtre === 'votes' && !recherche.trim() ? 'Vous n\'avez encore voté pour aucune application.' : `Aucune application ne correspond à « ${recherche.trim()} ».`}>
            <button type="button" className="pop-vide__bouton ab-elastique" onClick={() => { setRecherche(''); setFiltre('toutes'); }}>
              Tout afficher
            </button>
          </EcranVide>
        )}

        {!MODE_LABO && !recherche.trim() && (
          <a className="atelier-une atelier-une--fr" href="https://alphabette.eu/50-idees-logiciels-decouverte.html">
            <span className="atelier-une__icone" aria-hidden="true">💡</span>
            <span className="atelier-une__texte">
              <strong>Atelier d'idées · 1440 applis</strong>
              <span>À explorer sur alphabette.eu</span>
            </span>
            <span className="atelier-une__fleche" aria-hidden="true">→</span>
          </a>
        )}

        <div className={MODE_LABO ? 'accueil__tuiles accueil__tuiles--labo' : 'accueil__tuiles'}>
          {/* Squelettes aux dimensions des cartes : la grille ne saute pas quand le registre arrive. */}
          {etat === 'chargement' && Array.from({ length: 6 }, (_, i) => <CarteSquelette key={i} />)}
          {visibles.map((app) => {
            const resume = resumes?.apps[app.id];
            const tuile = (
              <a key={app.id} className="accueil__tuile pop-carte" href={app.url || '#'}
                {...(!MODE_LABO ? { 'data-ab-3d': '' } : {})}
                data-ab-categorie={cleCategorie(app.categorie) ?? undefined} data-ab-vt={app.slug || app.id} data-ab-prefetch=""
                data-octet-card="" data-octet-perch="card" data-octet-summary={app.description || undefined} data-octet-url={app.url || undefined}
                {...(app.communaute && !app.heberge ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                <span className={app.cover ? 'pop-carte__vignette pop-carte__vignette--cover' : 'pop-carte__vignette'} data-ab-vt-cible="" {...(app.cover ? {} : { 'aria-hidden': true })}>
                  {app.cover ? (
                    <ImageLegere className="pop-carte__cover" src={app.cover} sizes="(max-width: 40rem) 50vw, 20rem" width={1200} height={630} loading="lazy" decoding="async"
                      alt={`Illustration de l'application ${nomLisible(app.name)}`} />
                  ) : (
                    <span className="accueil__icone">
                      <RegistryIcon name={app.icon} />
                    </span>
                  )}
                </span>
                <span className="pop-carte__tete">
                  <strong data-octet-title="">{nomLisible(app.name)}</strong>
                  {app.badges?.map((b) => <BadgeMetal key={b} type={b} />)}
                  <NutriBadge resultat={resultatPour(nutri, cleNutri(app))} />
                </span>
                <span className="pop-carte__createur">par {app.communaute ? app.createur || 'un créateur du Collectif' : 'Alphabette'}</span>
                {app.description && <span className="accueil__desc pop-carte__promesse">{app.description}</span>}
                {!MODE_LABO && notesFr[app.id]?.[0]?.citoyenne?.[0] && (
                  <span className="accueil__nouveau">Nouveau : {notesFr[app.id][0].citoyenne[0]}</span>
                )}
                {Boolean((app as { certifie?: unknown }).certifie) && (
                  <span className="accueil__pastilles">
                    <span className="accueil__pastille accueil__pastille--certifie">✓ Certifié par la communauté</span>
                    {!MODE_LABO && eco[app.id] && (
                      <span className={`accueil__pastille accueil__pastille--eco accueil__pastille--eco-${eco[app.id].note_sobriete}`}
                        title={`Sobriété numérique ${eco[app.id].note_sobriete} (EcoIndex ${eco[app.id].ecoindex.score}/100, ${eco[app.id].poids_transfere_ko} Ko au chargement)`}>
                        🌱 Sobriété {eco[app.id].note_sobriete}
                      </span>
                    )}
                  </span>
                )}
                {!MODE_LABO && certs[app.id]?.conforme && (
                  <span className="accueil__pastilles">
                    <span className="accueil__pastille accueil__pastille--reseau"
                      title={`Audit réseau du ${new Date(certs[app.id].audite_le).toLocaleDateString('fr-FR')} : aucune donnée de votre appareil envoyée à un tiers. Certificat signé : alphabette.fr/certificats/${app.id}.json (SHA-256 ${certs[app.id].empreinte.slice(0, 12)}…)`}>
                      🔒 Zéro fuite vérifiée
                    </span>
                  </span>
                )}
                {(app.gratuit || app.badge === 'Nouveau') && (
                  <span className="accueil__pastilles">
                    {app.gratuit && <span className="accueil__pastille accueil__pastille--gratuit">Gratuit</span>}
                    {app.badge === 'Nouveau' && <span className="accueil__pastille">Nouveau</span>}
                  </span>
                )}
                <span className="pop-carte__pied">
                  {MODE_LABO ? (
                    <FioleLabo valeur={resume?.positifs ?? 0} max={SEUIL_FR} libelle="avis positifs avant alphabette.fr" />
                  ) : (
                    <span className="pop-prix">Gratuit · Sans compte obligatoire</span>
                  )}
                  <span className="pop-carte__bouton" aria-hidden="true">Ouvrir l'application</span>
                </span>
              </a>
            );
            if (!MODE_LABO) return tuile;
            // alphabette.eu : UNE carte compacte par application (src/labo/CarteLabo.tsx), la même pour toutes.
            return (
              <CarteLabo
                key={app.id}
                app={app}
                nom={nomLisible(app.name)}
                createur={app.communaute ? app.createur || 'un créateur du collectif' : 'Alphabette'}
                createurHref={app.communaute && app.createur && handleCreateur(app.createur) ? `/createur/${handleCreateur(app.createur)}/` : undefined}
                cheminApp={cheminApp(app.url)}
                resultatNutri={resultatPour(nutri, cleNutri(app)) ?? null}
                resume={resume}
                seuilFr={SEUIL_FR}
                gouv={gouv}
                atelier={atelier}
                passage={changelog[app.id]}
                soutiens={soutiens[app.id] ?? 0}
                dejaSoutenu={dejaSoutenu(app.id)}
                messageSoutien={messageSoutien?.id === app.id ? messageSoutien.texte : undefined}
                donnees={donnees}
                serveurAvis={serveurAvis !== false}
                votesFr={votesFr[app.id]?.votes ?? 0}
                onVoterFr={() => voterFr(app.id)}
                onSoutenir={() => soutenirApp(app.id)}
                onAvantApres={() => setAvantApres({ id: app.id, nom: nomLisible(app.name) })}
                onSignaler={() => setASignaler({ id: app.id, nom: nomLisible(app.name) })}
              />
            );
          })}
        </div>

        {MODE_LABO && <Signaler appId={aSignaler?.id ?? null} nom={aSignaler?.nom ?? ''} onFermer={() => setASignaler(null)} />}
        {MODE_LABO && <AvantApres app={avantApres} passage={avantApres ? changelog[avantApres.id] : undefined} onFermer={() => setAvantApres(null)} />}

        {!MODE_LABO && (
          <aside className="accueil__passerelle" aria-labelledby="passerelle-eu">
            <h2 id="passerelle-eu">Le Labo : là où naissent les nouvelles idées</h2>
            <p>Sur alphabette.eu, de nouvelles applications sont testées en avant-première. Chaque jeudi, une création est mise à l'essai, et vos avis améliorent les applications chaque semaine.</p>
            <a className="accueil__cta-secondaire" href="https://alphabette.eu">Visiter le Labo</a>
          </aside>
        )}
      </section>

      {MODE_LABO && (
        <div className="accueil__applis communaute__zone">
          <TableauHonneur noms={noms} />
          <BoiteIdees />
        </div>
      )}
    </div>
  );
};
