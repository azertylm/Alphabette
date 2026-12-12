export type PromiseCategory =
  | 'Promesses santé'
  | 'Prix et promos'
  | 'Boutique en ligne'
  | 'Engagements flous';

export interface PromiseEntry {
  id: string;
  formula: string;
  category: PromiseCategory;
  wantsYouToBelieve: string;
  reality: string;
  reflex: string;
}

export const PROMISE_ENTRIES: PromiseEntry[] = [
  // Promesses santé (8)
  {
    id: 'immunite',
    formula: "« Renforce l'immunité »",
    category: 'Promesses santé',
    wantsYouToBelieve: "Que le produit protège contre les virus et les maladies d'hiver.",
    reality:
      "En Europe, il suffit souvent d'ajouter une petite dose de vitamine C, D ou de zinc dans un produit sucré ou ordinaire pour avoir le droit d'écrire cette mention.",
    reflex: "Regardez la liste d'ingrédients : une alimentation variée apporte les mêmes vitamines pour bien moins cher.",
  },
  {
    id: 'digestion',
    formula: '« Facilite la digestion »',
    category: 'Promesses santé',
    wantsYouToBelieve: 'Un effet prouvé proche d’un médicament doux pour le ventre.',
    reality:
      'Souvent adossé à une simple présence de calcium, de fibres ou d’une plante courante. Un produit alimentaire ne peut pas soigner un trouble digestif.',
    reflex: "Vérifiez la teneur réelle en fibres et en sucres, pas la promesse en gros sur le devant.",
  },
  {
    id: 'detox',
    formula: '« Détox / brûle-graisse »',
    category: 'Promesses santé',
    wantsYouToBelieve: 'Que la boisson ou la gélule nettoie le corps et fait maigrir sans effort.',
    reality:
      "Le terme « détox » n'a aucune base médicale : ce sont votre foie et vos reins qui filtrent naturellement l'organisme. Aucune gélule ne fait fondre la graisse toute seule.",
    reflex: "Passez votre chemin si le prix est élevé : de l'eau, du thé simple et un peu de marche font mieux.",
  },
  {
    id: 'clinique',
    formula: '« Testé cliniquement »',
    category: 'Promesses santé',
    wantsYouToBelieve: 'Validé par une grande étude médicale indépendante à l’hôpital.',
    reality:
      "Cela peut désigner un petit test payé par le fabricant sur 20 volontaires pendant 15 jours, parfois basé sur un simple questionnaire de ressenti (« 82 % trouvent leur peau plus douce »).",
    reflex: "Cherchez l'astérisque en bas de l'emballage pour voir le nombre de personnes testées et la méthode.",
  },
  {
    id: 'experts',
    formula: '« Recommandé par des experts / spécialistes »',
    category: 'Promesses santé',
    wantsYouToBelieve: 'Un consensus impartial de professionnels de santé.',
    reality:
      "Sans préciser qui sont ces experts, combien ils sont ni s'ils sont rémunérés par la marque, la formule ne prouve rien.",
    reflex: 'Demandez plutôt l’avis de votre médecin ou pharmacien habituel, qui n’a rien à vous vendre sur cette publicité.',
  },
  {
    id: 'naturel',
    formula: '« Formule naturelle / aux extraits de plantes »',
    category: 'Promesses santé',
    wantsYouToBelieve: 'Un produit pur, sans ingrédients transformés ni allergènes.',
    reality:
      'Un produit peut contenir 1 % d’extrait de plante et 99 % d’ingrédients ordinaires ou de synthèse, tout en affichant de grandes feuilles vertes sur le paquet.',
    reflex: "Lisez les 3 premiers ingrédients de la liste : ils représentent l'essentiel du produit.",
  },
  {
    id: 'sans-sucres',
    formula: '« Sans sucres ajoutés »',
    category: 'Promesses santé',
    wantsYouToBelieve: 'Un produit léger qui contient très peu de sucre.',
    reality:
      'Le produit peut être naturellement très riche en sucres (jus de fruits concentrés, purées de fruits) ou sucré avec des édulcorants.',
    reflex: 'Regardez la ligne « dont sucres » dans le tableau nutritionnel pour 100 g.',
  },
  {
    id: 'allege',
    formula: '« Allégé / Léger »',
    category: 'Promesses santé',
    wantsYouToBelieve: 'Un aliment diététique qu’on peut consommer sans compter.',
    reality:
      'Allégé signifie seulement 30 % de moins par rapport à un produit standard. Quand on retire du gras, on ajoute parfois du sucre ou des épaississants pour garder le goût.',
    reflex: 'Comparez le tableau nutritionnel et le prix au kilo avec le produit classique.',
  },

  // Prix et promos (7)
  {
    id: 'a-partir-de',
    formula: '« À partir de… »',
    category: 'Prix et promos',
    wantsYouToBelieve: 'Que le prix affiché en très gros correspond à ce que vous allez payer.',
    reality:
      'Ce tarif minimal ne concerne souvent qu’une taille, une date creuse ou une version de base sans les options indispensables.',
    reflex: 'Avancez jusqu’au vrai prix final frais compris avant de comparer deux offres.',
  },
  {
    id: 'offre-reservee',
    formula: '« Offre exceptionnelle réservée »',
    category: 'Prix et promos',
    wantsYouToBelieve: 'Que vous avez été choisi pour un tarif rare qui ne reviendra plus.',
    reality:
      'Le même message est envoyé à des centaines de milliers de personnes ou revient tous les mois sous un autre nom.',
    reflex: 'Ne décidez jamais dans l’urgence : si une offre est honnête aujourd’hui, elle le sera encore demain.',
  },
  {
    id: 'frais-dossier',
    formula: '« Frais de dossier offerts »',
    category: 'Prix et promos',
    wantsYouToBelieve: 'Un cadeau généreux pour vous inciter à signer tout de suite.',
    reality:
      'Ces frais sont souvent intégrés dans le tarif mensuel ou dans le taux global, et servent surtout à faire oublier le coût total sur 12 ou 24 mois.',
    reflex: 'Calculez toujours le total payé sur toute la durée du contrat, pas le petit cadeau d’entrée.',
  },
  {
    id: 'premier-mois',
    formula: '« 100 % gratuit le 1er mois »',
    category: 'Prix et promos',
    wantsYouToBelieve: 'Un essai sans risque qui s’arrête tout seul si ça ne vous plaît pas.',
    reality:
      'Vous devez presque toujours donner votre carte bancaire dès le début, et le prélèvement démarre tout seul au 31e jour si vous oubliez de résilier.',
    reflex: 'Notez aussitôt un rappel dans votre agenda 5 jours avant la fin du mois gratuit.',
  },
  {
    id: 'jusqua-70',
    formula: '« Jusqu’à -70 % »',
    category: 'Prix et promos',
    wantsYouToBelieve: 'Que tout le magasin ou le site est bradé à moins 70 %.',
    reality:
      'Il suffit d’une poignée d’articles invendus en fin de taille à -70 % pour afficher ce bandeau ; le reste est souvent à -10 % ou au prix normal.',
    reflex: 'Jugez uniquement le prix final demandé en euros, jamais la taille du pourcentage.',
  },
  {
    id: 'prix-usine',
    formula: '« Prix coûtant / prix usine »',
    category: 'Prix et promos',
    wantsYouToBelieve: 'Que le vendeur ne fait aucun bénéfice sur votre achat.',
    reality:
      'Le terme est très encadré pour la revente à perte, mais souvent détourné en argument publicitaire sur des marques créées par le distributeur lui-même.',
    reflex: 'Comparez avec 2 autres magasins sur un produit équivalent au kilo ou à la pièce.',
  },
  {
    id: 'taux-zero',
    formula: '« Paiement en plusieurs fois sans frais »',
    category: 'Prix et promos',
    wantsYouToBelieve: 'Une facilité gratuite sans aucune conséquence.',
    reality:
      'Un paiement en 4 fois reste une dette : plusieurs achats cumulés peuvent vite peser sur le budget mensuel, et certains crédits cachent des frais de dossier ou une assurance coûteuse.',
    reflex: 'Additionnez toutes vos mensualités en cours et vérifiez si une assurance facultative n’a pas été cochée.',
  },

  // Boutique en ligne (7)
  {
    id: 'plus-que-2',
    formula: '« Plus que 2 en stock »',
    category: 'Boutique en ligne',
    wantsYouToBelieve: 'Que l’article va disparaître dans la minute si vous ne payez pas.',
    reality:
      'Ce chiffre ne correspond parfois qu’à un seul entrepôt ou est volontairement mis en scène pour couper votre temps de réflexion.',
    reflex: 'Fermez la page 10 minutes : dans la grande majorité des cas, le produit est toujours disponible.',
  },
  {
    id: '14-personnes',
    formula: '« 14 personnes regardent cet article »',
    category: 'Boutique en ligne',
    wantsYouToBelieve: 'Qu’une foule se dispute cet objet au même instant.',
    reality:
      'Message de pression psychologique fréquent sur les sites marchands et de réservation, parfois calculé sur la journée entière ou généré automatiquement.',
    reflex: 'Ignorez totalement ces compteurs de foule : ils servent uniquement à précipiter le clic.',
  },
  {
    id: 'compte-rebours',
    formula: '« Offre valable encore 09:59 »',
    category: 'Boutique en ligne',
    wantsYouToBelieve: 'Que le prix va remonter dès que le chronomètre atteint zéro.',
    reality:
      'Sur certains sites, le chronomètre repart à zéro quand on rafraîchit la page ou quand on revient le lendemain.',
    reflex: 'Si un faux chronomètre vous met la pression, c’est justement le signe qu’il faut prendre son temps.',
  },
  {
    id: 'comparateur',
    formula: '« Comparateur indépendant / gratuit »',
    category: 'Boutique en ligne',
    wantsYouToBelieve: 'Un classement neutre qui compare absolument toutes les offres du marché.',
    reality:
      'La plupart des comparateurs sont rémunérés à la commission par les entreprises partenaires et n’affichent pas forcément les offres moins chères qui ne les paient pas.',
    reflex: 'Utilisez un comparateur comme point de départ, puis vérifiez directement chez 2 acteurs qui n’y figurent pas.',
  },
  {
    id: 'elu-meilleur',
    formula: '« Élu meilleur produit / Produit de l’année »',
    category: 'Boutique en ligne',
    wantsYouToBelieve: 'Une médaille attribuée par une autorité publique indépendante.',
    reality:
      'Beaucoup de logos commerciaux sont des concours privés payants où seules les marques qui paient leur inscription sont candidates et évaluées.',
    reflex: 'Appuyez-vous plutôt sur les tests d’associations de consommateurs indépendantes.',
  },
  {
    id: 'livraison-des',
    formula: '« Livraison offerte dès 50 € »',
    category: 'Boutique en ligne',
    wantsYouToBelieve: 'Que vous faites une économie en remplissant davantage votre panier.',
    reality:
      'Ajouter un article à 18 € dont vous n’aviez pas besoin pour économiser 4,90 € de port vous fait perdre 13,10 €.',
    reflex: 'Utilisez le calculateur « Livraison gratuite » dans l’onglet Contrats avant d’ajouter un article.',
  },
  {
    id: 'note-49',
    formula: '« Note moyenne 4,9 / 5 »',
    category: 'Boutique en ligne',
    wantsYouToBelieve: 'Une satisfaction quasi unanime de vrais acheteurs.',
    reality:
      'Certains sites filtrent les avis négatifs, mélangent les avis de plusieurs produits ou proposent des bons d’achat contre des notes positives.',
    reflex: 'Lisez d’abord les avis à 2 et 3 étoiles : ce sont souvent les plus précis et les plus honnêtes.',
  },

  // Engagements flous (6)
  {
    id: 'sans-engagement',
    formula: '« Sans engagement* »',
    category: 'Engagements flous',
    wantsYouToBelieve: 'Que vous pouvez partir demain sans rien payer du tout.',
    reality:
      'L’astérisque cache parfois des frais de résiliation fixes (49 € à 69 € sur une box internet), un préavis de 30 jours ou un matériel à renvoyer à vos frais.',
    reflex: 'Demandez toujours par écrit : « Combien coûte exactement la résiliation le jour où je pars ? »',
  },
  {
    id: 'satisfait-rembourse',
    formula: '« Satisfait ou remboursé »',
    category: 'Engagements flous',
    wantsYouToBelieve: 'Un remboursement intégral, simple et sans condition.',
    reality:
      'Dans les faits, les frais de retour restent souvent à votre charge, le remboursement peut se faire en bon d’achat, ou le produit ne doit pas avoir été ouvert.',
    reflex: 'Vérifiez si le remboursement se fait sur votre compte bancaire et qui paie le colis retour.',
  },
  {
    id: 'garantie-tranquillite',
    formula: '« Garantie tranquillité / sérénité »',
    category: 'Engagements flous',
    wantsYouToBelieve: 'Une protection indispensable contre toutes les pannes et accidents.',
    reality:
      'En France, tout appareil neuf bénéficie déjà gratuitement de 2 ans de garantie légale de conformité. Les assurances vendues en caisse comportent souvent des franchises et exclusions.',
    reflex: 'Avant de payer une extension, vérifiez vos droits légaux gratuits et votre assurance habitation.',
  },
  {
    id: 'essai-sans-risque',
    formula: '« Essai gratuit sans risque »',
    category: 'Engagements flous',
    wantsYouToBelieve: 'Aucune facture tant que vous n’avez pas reconfirmé vouloir continuer.',
    reality:
      'Si l’on vous demande vos coordonnées bancaires ou un mandat de prélèvement dès l’inscription, l’essai se transforme presque toujours en abonnement payant.',
    reflex: 'Un vrai essai sans risque ne demande jamais votre carte bancaire.',
  },
  {
    id: 'offert-abonnement',
    formula: '« Offert avec votre abonnement »',
    category: 'Engagements flous',
    wantsYouToBelieve: 'Un cadeau gratuit qui ne change rien à votre facture.',
    reality:
      'Le « cadeau » est souvent payé via un forfait mensuel plus cher sur 24 mois, ou correspond à une option offerte 3 mois qui devient payante automatiquement ensuite.',
    reflex: 'Comparez le coût total sur 24 mois avec un forfait simple sans cadeau.',
  },
  {
    id: 'resiliation-clic',
    formula: '« Résiliation simple et rapide »',
    category: 'Engagements flous',
    wantsYouToBelieve: 'Qu’il sera aussi facile de partir que de s’inscrire.',
    reality:
      'La loi française impose désormais un bouton de résiliation en 3 clics sur les sites qui permettent de souscrire en ligne, mais certains parcours restent cachés ou multipliés en étapes dissuasives.',
    reflex: 'Avant de souscrire, vérifiez dans les mentions où se trouve exactement la procédure de résiliation.',
  },
];

export interface RetailTrap {
  id: string;
  title: string;
  place: 'Supermarché' | 'Site marchand';
  mechanism: string;
  defense: string;
  illustrationType:
    | 'eye-level'
    | 'back-store'
    | 'endcap'
    | 'checkout'
    | 'countdown'
    | 'drip-fees'
    | 'prechecked'
    | 'comparator';
}

export const RETAIL_TRAPS: RetailTrap[] = [
  {
    id: 'hauteur-yeux',
    title: 'Produits chers à hauteur des yeux',
    place: 'Supermarché',
    mechanism:
      'Les articles les plus rentables pour le magasin sont placés pile face au regard. Les produits équivalents moins chers se trouvent presque toujours tout en bas ou tout en haut.',
    defense: 'Baissez les yeux en rayon et comparez uniquement le prix au kilo ou au litre.',
    illustrationType: 'eye-level',
  },
  {
    id: 'fond-magasin',
    title: 'Produits essentiels au fond du magasin',
    place: 'Supermarché',
    mechanism:
      'Le pain, le lait, l’eau ou les œufs sont volontairement éloignés de l’entrée pour vous faire traverser le maximum d’allées et multiplier les tentations.',
    defense: 'Arrivez avec une liste courte sur papier ou téléphone et gardez votre cap.',
    illustrationType: 'back-store',
  },
  {
    id: 'tete-gondole',
    title: 'Fausses promos en tête de gondole',
    place: 'Supermarché',
    mechanism:
      'Un grand panneau jaune en bout d’allée attire l’œil et donne l’impression d’une affaire, alors que le produit est parfois au prix normal ou plus cher au kilo que le format classique.',
    defense: 'Vérifiez le prix au kilo écrit en petit sous le gros prix rouge ou jaune.',
    illustrationType: 'endcap',
  },
  {
    id: 'caisses',
    title: 'Confiseries et petits achats aux caisses',
    place: 'Supermarché',
    mechanism:
      'Dans la file d’attente, la fatigue de fin de courses affaiblit la vigilance : les piles, friandises et petits objets à forte marge sont placés à portée de main.',
    defense: 'Considérez la zone de caisse comme une simple salle d’attente, pas un rayon.',
    illustrationType: 'checkout',
  },
  {
    id: 'compteur-rebours',
    title: 'Faux comptes à rebours en ligne',
    place: 'Site marchand',
    mechanism:
      'Un chronomètre rouge (« Plus que 08:42 pour profiter de ce tarif ») crée un stress artificiel pour vous empêcher de comparer ailleurs.',
    defense: 'Ouvrez un autre onglet et laissez passer le délai : une vraie promotion ne dure pas 10 minutes.',
    illustrationType: 'countdown',
  },
  {
    id: 'frais-finaux',
    title: 'Frais ajoutés au dernier écran',
    place: 'Site marchand',
    mechanism:
      'Frais de dossier, de service, de bagage ou de livraison apparaissent juste avant de payer, quand vous avez déjà passé 10 minutes à remplir le formulaire.',
    defense: 'N’hésitez jamais à quitter le panier au dernier écran si la note grimpe soudainement.',
    illustrationType: 'drip-fees',
  },
  {
    id: 'cases-precochees',
    title: 'Cases d’assurance pré-cochées',
    place: 'Site marchand',
    mechanism:
      'Une assurance annulation, colis ou extension de garantie peut être glissée discrètement dans le panier ou présentée avec un bouton « Continuer avec protection » bien plus visible que le refus.',
    defense: 'Relisez chaque ligne du récapitulatif de commande avant de valider le paiement.',
    illustrationType: 'prechecked',
  },
  {
    id: 'comparateurs-commission',
    title: 'Comparateurs rémunérés à la commission',
    place: 'Site marchand',
    mechanism:
      'Les offres affichées en haut de liste (« Choix recommandé », « Sponsorisé ») sont souvent celles qui rémunèrent le mieux le site comparateur, pas les moins chères pour vous.',
    defense: 'Triez manuellement par « Prix croissant » et vérifiez aussi en dehors du comparateur.',
    illustrationType: 'comparator',
  },
];

export interface QuizQuestion {
  id: string;
  statement: string;
  answer: boolean; // true = Vrai, false = Faux
  explanation: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    statement:
      "Cliquer sur le lien « Se désinscrire » d'un courriel publicitaire reçu d'un inconnu garantit de ne plus être dérangé.",
    answer: false,
    explanation:
      "Faux. Si l'expéditeur est inconnu ou douteux, cliquer sur ce lien confirme simplement que votre adresse est active et lue, ce qui augmente sa valeur de revente. Mieux vaut bloquer ou signaler l'expéditeur dans votre messagerie.",
  },
  {
    id: 'q2',
    statement:
      'En France, tout appareil neuf vendu par un professionnel bénéficie gratuitement de 2 ans de garantie légale de conformité.',
    answer: true,
    explanation:
      'Vrai. Vous n’avez pas besoin de payer une extension de garantie en caisse pour être couvert contre les défauts de conformité pendant les 2 premières années.',
  },
  {
    id: 'q3',
    statement:
      'Un prix barré en promotion doit correspondre au prix le plus bas pratiqué par le vendeur au cours des 30 derniers jours.',
    answer: true,
    explanation:
      'Vrai. C’est la règle légale en France (article L.112-1-1 du Code de la consommation), prévue justement pour empêcher de gonfler un prix la veille des soldes.',
  },
  {
    id: 'q4',
    statement:
      'Lors d’un achat sur internet, le délai légal de rétractation de 14 jours démarre le jour où vous passez la commande.',
    answer: false,
    explanation:
      'Faux. Pour un bien livré, les 14 jours commencent le lendemain de la réception effective du colis, et non à la date de commande.',
  },
  {
    id: 'q5',
    statement:
      'Vous avez le droit de demander gratuitement à un démarcheur d’où provient votre numéro de téléphone et d’exiger sa suppression.',
    answer: true,
    explanation:
      'Vrai. Le RGPD vous donne un droit d’accès à l’origine des données (article 15) et un droit d’opposition immédiat au démarchage commercial (article 21).',
  },
  {
    id: 'q6',
    statement:
      'Prendre un téléphone à 1 € avec un forfait engagé 24 mois revient presque toujours moins cher que de l’acheter séparément.',
    answer: false,
    explanation:
      'Faux. Le prix du téléphone est généralement remboursé (et parfois largement dépassé) dans la mensualité plus élevée du forfait pendant 24 mois. Il faut toujours comparer le total sur 2 ans.',
  },
  {
    id: 'q7',
    statement:
      'Pour saisir le médiateur de la consommation en cas de litige avec une entreprise, il faut obligatoirement payer un avocat.',
    answer: false,
    explanation:
      'Faux. La médiation de la consommation est totalement gratuite pour le consommateur, après une première réclamation écrite restée sans réponse satisfaisante.',
  },
  {
    id: 'q8',
    statement:
      'En supermarché, les produits en tête de gondole avec un grand panneau jaune sont toujours en promotion par rapport au rayon.',
    answer: false,
    explanation:
      'Faux. Une tête de gondole est un emplacement publicitaire payé par les marques : le produit peut y être vendu au prix habituel, voire plus cher au kilo que dans son rayon normal.',
  },
  {
    id: 'q9',
    statement:
      'Une carte bancaire haut de gamme inclut déjà souvent des assurances voyage et annulation quand vous payez le voyage avec elle.',
    answer: true,
    explanation:
      'Vrai. Avant de payer une assurance voyage séparée au moment de réserver un billet, vérifiez toujours la notice de votre carte bancaire.',
  },
  {
    id: 'q10',
    statement:
      'En France, une entreprise a le droit de pré-cocher une case d’option payante supplémentaire dans votre panier en ligne.',
    answer: false,
    explanation:
      'Faux. Les options payantes pré-cochées sont interdites par le Code de la consommation : votre accord pour un supplément payant doit être exprès.',
  },
];
