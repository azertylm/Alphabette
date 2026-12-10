import React from 'react';
import './LivresUne.css';

const BASE = '/le-cycle-du-caillou-bleu';
const TOMES = [
  'Le Miracle du Caillou Bleu',
  'Le retour est un aller simple',
  'La clé de l’autre',
  'Se parler dans le noir',
  'Ce qui écoute entre les étoiles',
];

/** En haut du Laboratoire : quelques lignes discrètes qui présentent les livres. */
export const LivresIntro: React.FC = () => (
  <p className="livres-intro">
    Alphabette, ce sont aussi des livres de science-fiction : <a href={`${BASE}/`}>Le Cycle du Caillou Bleu</a>,
    cinq tomes de <span className="livres-une__nom">Valentin&nbsp;Richaud</span> à lire gratuitement. Vous pouvez
    écrire votre propre suite, puis en faire un vrai livre avec l’<a href="/apps/atelierlivre/">Atelier Livre</a>.{' '}
    <a href="#les-livres">Voir les livres ↓</a>
  </p>
);

/** À la fin de la page : les cinq couvertures, lire et écrire la suite. */
export const LivresUne: React.FC = () => (
  <section id="les-livres" className="accueil__bloc" aria-labelledby="livres-une-titre">
    <div className="livres-une">
      <h2 id="livres-une-titre" className="accueil__sous-titre">Le Cycle du Caillou Bleu</h2>
      <p>
        Une saga de science-fiction en cinq tomes, à lire et télécharger gratuitement. À la fin, des portes
        s’ouvrent : choisissez la vôtre, écrivez la suite et faites-en un livre.
      </p>
      <ul>
        {TOMES.map((titre, i) => (
          <li key={titre}>
            <a href={`${BASE}/tome-${i + 1}/`}>
              <img src={`${BASE}/tome-${i + 1}/couverture-tome${i + 1}.jpg`} width={120} height={180} alt={`Tome ${i + 1} : ${titre}`} loading="lazy" decoding="async" />
              <span>Tome {i + 1}</span>
            </a>
          </li>
        ))}
      </ul>
      <div className="livres-une__actions">
        <a className="livres-une__principal" href={`${BASE}/`}>📖 Lire les livres</a>
        <a href={`${BASE}/tome-5/atelier/`}>✍️ Écrire la suite</a>
        <a href="/apps/atelierlivre/">📘 Atelier Livre</a>
      </div>
    </div>
  </section>
);
