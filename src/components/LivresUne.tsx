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

/** Les livres en tête du Laboratoire : les cinq couvertures, lire et écrire la suite. */
export const LivresUne: React.FC = () => (
  <section className="livres-une" aria-labelledby="livres-une-titre">
    <p className="livres-une__sur">Les livres</p>
    <h2 id="livres-une-titre">Le Cycle du Caillou Bleu</h2>
    <p>
      Cinq tomes de <span className="livres-une__nom">Valentin&nbsp;Richaud</span>, à lire et télécharger
      gratuitement.
    </p>
    <ul>
      {TOMES.map((titre, i) => (
        <li key={titre}>
          <a href={`${BASE}/tome-${i + 1}/`}>
            <img src={`${BASE}/tome-${i + 1}/couverture-tome${i + 1}.jpg`} width={120} height={170} alt={`Tome ${i + 1} : ${titre}`} loading={i < 3 ? 'eager' : 'lazy'} decoding="async" />
            <span>Tome {i + 1}</span>
          </a>
        </li>
      ))}
    </ul>
    <div className="livres-une__actions">
      <a className="livres-une__principal" href={`${BASE}/`}>📖 Lire les livres</a>
      <a href={`${BASE}/tome-5/atelier/`}>✍️ Écrire la suite</a>
    </div>
  </section>
);
