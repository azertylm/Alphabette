import React, { useEffect, useState } from 'react';
import { BoutonModeCalme, GRATUIT_JUSQU_AU, useShell } from '@alphabette/shell';
import { MODE_LABO } from '../labo/labo';
import { LivresUne } from './LivresUne';
import { dateLongue, decouverteDejaOuverte, decouverteTerminee, etatOffres, lancerDecouverte, passActif, tempsRestant } from '../labo/pass';

/**
 * @file BasAccueil.tsx
 * Bas de la page d'accueil : tarifs, engagements, soutien et pied de page.
 *
 * Volontairement court et sans rien de simulé : pas de faux paiement, pas de
 * code promotionnel, pas de compte de démonstration. Les montants viennent de
 * la configuration du hub (via la base commune) ; le don ouvre le panneau de
 * la barre (virement, RIB publié par le hub).
 */

interface BasAccueilProps {
  /** Nombre d'applications gratuites en ligne (registre). */
  gratuites: number;
}

export const BasAccueil: React.FC<BasAccueilProps> = ({ gratuites }) => {
  const { openPanel } = useShell();
  // Laboratoire (.eu) : Pass Découverte 48 h, sans carte bancaire.
  const [pass, setPass] = useState(() => (MODE_LABO ? passActif() : null));
  const [finie, setFinie] = useState(() => MODE_LABO && decouverteTerminee());
  const [ouverte, setOuverte] = useState(false);
  const [gratuitJusquAu, setGratuitJusquAu] = useState<string | null>(null);
  const [msgDecouverte, setMsgDecouverte] = useState('');
  useEffect(() => {
    if (!MODE_LABO) return;
    etatOffres().then((e) => { setOuverte(e.decouverte); setGratuitJusquAu(e.gratuitJusquAu); });
    const t = setInterval(() => { setPass(passActif()); setFinie(decouverteTerminee()); }, 60000);
    return () => clearInterval(t);
  }, []);
  const essayer = async () => {
    setMsgDecouverte('Ouverture…');
    const r = await lancerDecouverte();
    setMsgDecouverte(r.ok ? '' : r.message ?? '');
    setPass(passActif());
  };

  return (
    <div className="accueil accueil--bas">
      {/* Vitrine seulement : la prestation de site web, même prix et mêmes conditions que /site-vitrine/. */}
      {!MODE_LABO && (
        <section id="site-pro" className="accueil__passerelle accueil__site-pro" aria-labelledby="titre-site-pro">
          <h2 id="titre-site-pro">Commerçant, artisan, association : votre site à 390 €</h2>
          <p>
            Un site clair, rapide et lisible sur téléphone, sans publicité ni traceur, à La Grande-Motte, Montpellier et
            alentours. Le contenu est fixé ensemble avant de commencer. Nom de domaine et hébergement non compris.
          </p>
          <a className="accueil__cta-principal" href="/site-vitrine/">Voir l'offre et le devis</a>
        </section>
      )}

      <section id="tarifs" className="accueil__bloc" aria-labelledby="titre-tarifs">
        <h2 id="titre-tarifs" className="accueil__sous-titre">Combien ça coûte ?</h2>
        <div className="accueil__prix">
          {gratuites > 0 && (
            <div className="accueil__carte">
              <strong>Gratuit</strong>
              <span>
                {gratuites} application{gratuites > 1 ? 's sont gratuites' : ' est gratuite'}, définitivement.
              </span>
            </div>
          )}
          <div className="accueil__carte">
            <strong>Tout est gratuit jusqu'au {GRATUIT_JUSQU_AU.libelle}</strong>
            <span>Rien à payer d'ici là, aucun Pass à prendre.</span>
          </div>
        </div>
        {MODE_LABO && (
          <div className="accueil__carte accueil__decouverte">
            {pass ? (
              <p role="status">
                {pass.type === 'decouverte'
                  ? <>⏳ Pass Découverte : <strong>{tempsRestant(pass.fin)}</strong> restantes</>
                  : <>✅ {`Pass ${pass.app_nom ?? 'Application'}`} actif</>}
              </p>
            ) : finie && gratuitJusquAu ? (
              <p role="status">Vos 48 h de découverte sont terminées. Le débat Premium offert revient chaque jour, et tout reste gratuit jusqu'au {dateLongue(gratuitJusquAu)}.</p>
            ) : finie ? (
              <p role="status">
                Vos 48 h de découverte sont terminées. Tout reste gratuit jusqu'au {GRATUIT_JUSQU_AU.libelle}.
              </p>
            ) : (
              <>
                <button type="button" className="labo__bouton labo__bouton--envoyer" onClick={essayer} disabled={!ouverte || decouverteDejaOuverte()}>
                  Essayer gratuitement 48 h (sans carte bancaire)
                </button>
                <span>{ouverte ? 'Les débats Premium d\'IA Débat et les fonctions Premium, pendant 48 h.' : 'Le Pass Découverte ouvre très bientôt.'}</span>
                {msgDecouverte && <span role="status">{msgDecouverte}</span>}
              </>
            )}
            <span>
              <a className="accueil__lien" href="/pass/">Les Pass</a> · <a className="accueil__lien" href="/pass/#cadeau">🎁 Offrir en cadeau</a> ·{' '}
              <a className="accueil__lien" href="/pass/#code">J'ai un code cadeau</a>
            </span>
          </div>
        )}
        <p className="accueil__note">
          Offre de lancement : gratuit jusqu'au {GRATUIT_JUSQU_AU.libelle} inclus. Les tarifs seront annoncés avant la fin de l'offre.
        </p>
        <p className="accueil__note">
          🎟️ Vous avez un code d'invitation ?{' '}
          <a className="accueil__lien" href="/inscription/">
            Inscrivez-vous gratuitement
          </a>{' '}
          : toutes les applications vous reconnaîtront.
        </p>
      </section>

      <section className="accueil__bloc" aria-labelledby="titre-engagements">
        <h2 id="titre-engagements" className="accueil__sous-titre">Nos engagements</h2>
        <ul className="accueil__liste">
          <li>
            <strong>Vos données restent chez vous.</strong> Tout est stocké sur votre appareil. Zéro pub, zéro revente, zéro pistage.
          </li>
          <li>
            <strong>Pensé pour tous les âges.</strong> De grands textes, des contrastes renforcés, des boutons larges et la dictée vocale quand elle est utile.
          </li>
          <li>
            <strong>Indépendant et européen.</strong> Hébergé en France (OVHcloud), compatible Mistral AI et toute clé IA libre de votre choix.
          </li>
        </ul>
      </section>

      <section className="accueil__bloc accueil__soutien" aria-labelledby="titre-soutien">
        <h2 id="titre-soutien" className="accueil__sous-titre">Soutenir Alphabette</h2>
        <p className="accueil__phrase">Le projet vit grâce à celles et ceux qui l'utilisent.</p>
        <button type="button" className="accueil__bouton-don" onClick={() => openPanel('dons')}>
          ♥ Faire un don
        </button>
      </section>

      {!MODE_LABO && (
        <section id="contact" className="accueil__bloc accueil__soutien" aria-labelledby="titre-contact">
          <h2 id="titre-contact" className="accueil__sous-titre">Nous contacter</h2>
          <p className="accueil__phrase">Une question, un problème, une idée ? Écrivez-nous.</p>
          <a className="accueil__cta-principal" href="mailto:contact@alphabette.fr">✉ contact@alphabette.fr</a>
          <p className="accueil__note">
            Qui édite ce site ? <a className="accueil__lien" href="/mentions-legales">Mentions légales</a>
          </p>
        </section>
      )}

      {MODE_LABO && <LivresUne />}

      <footer className="accueil__pied">
        <p>
          © {new Date().getFullYear()} Alphabette ·{' '}
          <a href="mailto:contact@alphabette.fr">contact@alphabette.fr</a>
        </p>
        <p>
          <a href="/50-idees-logiciels-decouverte.html">1440 idées d'applications</a> ·{' '}
          <a href="/le-cycle-du-caillou-bleu/">Le Cycle du Caillou Bleu (livres)</a>
        </p>
        {/* Pages de la vitrine (elles n'existent que sur alphabette.fr) */}
        <p>
          <a href={`${MODE_LABO ? 'https://alphabette.fr' : ''}/manifeste/`}>Pourquoi zéro pub et zéro compte ?</a> ·{' '}
          <a href={`${MODE_LABO ? 'https://alphabette.fr' : ''}/kit-seniors/`}>Kit Mairie &amp; Résidence Senior</a> ·{' '}
          <a href={`${MODE_LABO ? 'https://alphabette.fr' : ''}/site-vitrine/`}>Site vitrine à 390 €</a>
        </p>
        {MODE_LABO && (
          <p>
            ♥ <a href="#soutenir">Soutenir le laboratoire (hébergement OVH &amp; crédits IA)</a> : 5 €, 10 € ou le montant de votre choix,
            sans abonnement · <a href="#tableau-honneur">Tableau d'Honneur</a> · <a href="/proposer/">Proposer une application</a> ·{' '}
            <a href="/en-direct/">📱 21 h 13 en direct</a>
          </p>
        )}
        {/* Mode Calme : coupe les animations (couleurs, contrastes et BIG inchangés). */}
        <p>
          <BoutonModeCalme />
        </p>
        <p className="accueil__legal">
          <a href="/mentions-legales">Mentions légales</a>
          <a href="/confidentialite">Confidentialité</a>
          <a href="/cookies">Cookies</a>
          <a href="/conditions-de-vente">CGV</a>
        </p>
        <p>
          <a href="/admin" className="accueil__discret">
            Administration
          </a>
        </p>
      </footer>
    </div>
  );
};
