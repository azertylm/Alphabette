export interface QuizQuestion {
  id: string;
  statement: string;
  answer: boolean; // true = Vrai, false = Faux
  explanation: string;
}

export const ANTI_PARANOIA_QUIZ: QuizQuestion[] = [
  {
    id: 'q1',
    statement: 'Nos téléphones nous écoutent en permanence par le micro pour choisir les publicités.',
    answer: false,
    explanation:
      'Faux. Les études indépendantes montrent que la publicité ciblée repose surtout sur vos recherches, les sites visités, votre localisation et vos habitudes — pas sur une écoute secrète continue du micro. Restreindre les pisteurs publicitaires suffit largement.',
  },
  {
    id: 'q2',
    statement: 'Un SMS qui s’affiche dans le même fil que ma banque ou l’Assurance Maladie est forcément vrai.',
    answer: false,
    explanation:
      'Faux. Des fraudeurs savent imiter le nom affiché d’un expéditeur, si bien que votre téléphone range parfois un faux SMS juste sous un vrai. Vérifiez toujours le contenu et n’utilisez jamais un lien reçu par SMS pour votre banque.',
  },
  {
    id: 'q3',
    statement: 'Les mises à jour du téléphone servent uniquement à changer l’apparence et ajouter des gadgets.',
    answer: false,
    explanation:
      'Faux. Les mises à jour corrigent surtout des failles de sécurité découvertes récemment. Les installer régulièrement est l’un des gestes les plus simples et les plus efficaces pour rester protégé.',
  },
  {
    id: 'q4',
    statement: 'Toute application gratuite présente sur le magasin officiel est forcément fiable et sans piège.',
    answer: false,
    explanation:
      'Faux. Même si les magasins officiels filtrent beaucoup de menaces, des applis bourrées de publicités trompeuses ou d’abonnements cachés passent parfois entre les mailles. Vérifiez toujours l’éditeur et les avis récents.',
  },
  {
    id: 'q5',
    statement: 'Si mon téléphone chauffe ou que la batterie baisse vite, c’est forcément qu’un espion m’observe.',
    answer: false,
    explanation:
      'Faux. Dans l’immense majorité des cas, un téléphone chauffe à cause d’une batterie vieillissante, d’une forte luminosité, d’un jeu, du GPS, d’une mise à jour en cours ou d’un réseau faible. Pas besoin de paniquer.',
  },
  {
    id: 'q6',
    statement: 'Sur un site internet, le petit cadenas à gauche de l’adresse garantit que le site est honnête.',
    answer: false,
    explanation:
      'Faux. Le cadenas signifie seulement que la connexion entre vous et le site est chiffrée. Un faux site d’arnaque peut très bien avoir un cadenas ! Il faut toujours regarder le vrai nom du site.',
  },
  {
    id: 'q7',
    statement: 'Une phrase de 4 mots simples en français est souvent plus sûre et plus facile à retenir qu’un code court compliqué.',
    answer: true,
    explanation:
      'Vrai ! La longueur est ce qui protège le mieux un mot de passe. Une phrase comme « Citron-Nuage-Bateau-Miel-42 » est très difficile à deviner pour un ordinateur et pourtant facile à garder en tête.',
  },
  {
    id: 'q8',
    statement: 'Si un bandeau rouge clignote sur un site en disant « Votre téléphone a 5 virus ! », il faut simplement fermer la page.',
    answer: true,
    explanation:
      'Vrai ! C’est une fausse publicité faite pour vous faire peur et vous pousser à installer une appli inutile ou payante. Aucun site internet ne peut scanner votre téléphone : fermez simplement l’onglet.',
  },
];
