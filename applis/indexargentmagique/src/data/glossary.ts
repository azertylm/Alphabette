import type { GlossaryItem } from '../types';

export const GLOSSARY_ITEMS: GlossaryItem[] = [
  {
    id: 'lbo',
    terme: 'LBO (Leveraged Buy-Out)',
    enUnePhrase:
      "Rachat d'une entreprise financé majoritairement à crédit, où c'est l'entreprise rachetée elle-même qui rembourse la dette de son propre rachat.",
    exempleConcret:
      "Un fonds apporte 30 % du prix et emprunte 70 % via une holding : les bénéfices futurs de l'entreprise rachetée remontent en dividendes pour payer les intérêts de cet emprunt.",
    pourquoiSurveille:
      "Si la dette est trop lourde ou les taux montent, l'entreprise coupe dans ses investissements, ses salaires ou ses effectifs pour rembourser les créanciers du fonds.",
  },
  {
    id: 'private-equity',
    terme: 'Private Equity (Capital-investissement)',
    enUnePhrase:
      "Fonds financiers qui investissent dans des entreprises non cotées en Bourse (ou qu'ils sortent de Bourse) dans le but de les revendre plus cher au bout de 4 à 7 ans.",
    exempleConcret:
      "Des géants comme Ardian, CVC ou KKR lèvent des milliards auprès de fonds de pension et fonds souverains pour racheter des cliniques, des usines ou des infrastructures.",
    pourquoiSurveille:
      "Secteur beaucoup moins transparent que la Bourse, fortement endetté et de plus en plus présent dans des services essentiels (santé, EHPAD, énergie, infrastructures).",
  },
  {
    id: 'fonds-secondaire',
    terme: 'Fonds secondaire / Fonds de continuation',
    enUnePhrase:
      "Mécanisme par lequel un fonds financier revend une entreprise qu'il ne parvient pas à céder sur le marché à un autre fonds — parfois géré par lui-même.",
    exempleConcret:
      "Après 7 ans sans acheteur pour une entreprise sous LBO, le gérant crée un nouveau véhicule pour la racheter à son ancien fonds et prolonger ses frais de gestion.",
    pourquoiSurveille:
      "Risque majeur de conflit d'intérêts sur le prix fixé entre soi, et risque de « voiture-balai » si l'épargne des particuliers ou des fonds publics est appelée en renfort.",
  },
  {
    id: 'qe',
    terme: 'Assouplissement quantitatif (QE)',
    enUnePhrase:
      "Création massive de monnaie par les banques centrales (BCE, Fed) pour acheter des titres financiers et maintenir les taux d'intérêt très bas.",
    exempleConcret:
      "Entre 2015 et 2021, les taux proches de zéro ont permis aux fonds d'emprunter à très bas coût pour racheter des entreprises à des prix record.",
    pourquoiSurveille:
      "L'argent bon marché a gonflé le prix des actifs financiers et immobiliers ; le retour de taux plus élevés révèle aujourd'hui la fragilité des montages surendettés.",
  },
  {
    id: 'finance-passive',
    terme: 'Finance passive (ETF / Gestion indicielle)',
    enUnePhrase:
      "Fonds géants qui répliquent automatiquement les indices boursiers (comme le CAC 40) et deviennent actionnaires simultanés de presque toutes les grandes entreprises.",
    exempleConcret:
      "BlackRock, Vanguard et State Street détiennent ensemble des parts majeures dans la quasi-totalité des grands groupes mondiaux et français.",
    pourquoiSurveille:
      "Concentre un pouvoir de vote colossal dans les assemblées générales entre les mains de quelques sociétés de gestion principalement américaines.",
  },
  {
    id: 'bpi-fei',
    terme: 'BPI / FEI (Banque publique & Fonds Européen)',
    enUnePhrase:
      "Institutions financières publiques (Bpifrance en France, Fonds Européen d'Investissement en Europe) qui garantissent des prêts, distribuent des aides et investissent dans des entreprises et des fonds privés.",
    exempleConcret:
      "Bpifrance injecte des dizaines de milliards d'euros par an en garanties, prêts et fonds propres, y compris en tant que souscripteur dans des fonds de Private Equity privés.",
    pourquoiSurveille:
      "L'ordonnance de 2020 a renforcé le secret bancaire chez Bpifrance, limitant le contrôle détaillé du Parlement sur l'efficacité réelle et les bénéficiaires finaux.",
  },
  {
    id: 'cjip',
    terme: "CJIP (Convention Judiciaire d'Intérêt Public)",
    enUnePhrase:
      "Accord financier négocié entre le parquet (souvent le PNF) et une entreprise mise en cause, qui paie une amende pour éviter un procès pénal public.",
    exempleConcret:
      "Airbus (2,08 Md€ en 2020), McDonald's (508 M€ d'amende en 2022) ou Google (500 M€ en 2019) ont soldé leurs poursuites pénales en France par CJIP.",
    pourquoiSurveille:
      "N'emporte ni reconnaissance de culpabilité ni casier judiciaire (préservant l'accès aux marchés publics) et aboutit rarement à des condamnations individuelles de dirigeants.",
  },
  {
    id: 'crpc',
    terme: 'CRPC (Plaider-coupable)',
    enUnePhrase:
      "Procédure accélérée où une personne physique reconnaît les faits et accepte une peine proposée par le procureur, validée sans grand procès public par un juge.",
    exempleConcret:
      "En 2021, le juge a refusé d'homologuer la CRPC proposée dans le dossier Vincent Bolloré, estimant qu'un procès correctionnel public était nécessaire.",
    pourquoiSurveille:
      "Peut réduire la visibilité publique d'affaires politico-financières majeures, même si le juge conserve le pouvoir de la refuser.",
  },
  {
    id: 'hatvp',
    terme: 'HATVP (Haute Autorité pour la transparence)',
    enUnePhrase:
      "Autorité publique indépendante créée en 2013 après l'affaire Cahuzac pour contrôler le patrimoine, les intérêts, le pantouflage des responsables publics et le répertoire des lobbys.",
    exempleConcret:
      "Elle examine les départs de ministres et hauts fonctionnaires vers le secteur privé pendant 3 ans et publie les déclarations d'intérêts des élus.",
    pourquoiSurveille:
      "Son rôle est essentiel mais ses moyens d'enquête pour vérifier sur le terrain le respect effectif de ses « réserves » restent limités.",
  },
  {
    id: 'rbe',
    terme: 'RBE (Registre des Bénéficiaires Effectifs)',
    enUnePhrase:
      "Registre légal indiquant la ou les personnes physiques qui détiennent ou contrôlent réellement plus de 25 % d'une société, derrière les holdings écrans.",
    exempleConcret:
      "Permet d'identifier qui possède réellement une SCI ou une société de conseil immatriculée en France, même à travers plusieurs sociétés mères.",
    pourquoiSurveille:
      "L'accès libre au grand public a été restreint suite à un arrêt de la CJUE en 2022 (accès maintenu pour la presse et les acteurs justifiant d'un intérêt légitime via l'INPI).",
  },
  {
    id: 'prix-de-transfert',
    terme: 'Prix de transfert & redevances de marque',
    enUnePhrase:
      "Prix facturés entre deux filiales d'une même multinationale (par exemple pour utiliser un logo ou un logiciel), souvent utilisés pour déplacer les profits vers un pays peu taxé.",
    exempleConcret:
      "Une filiale française reverse 10 % de son chiffre d'affaires à une filiale sœur au Luxembourg : le bénéfice imposable en France s'effondre.",
    pourquoiSurveille:
      "C'est le mécanisme central des grandes affaires d'évasion fiscale des multinationales (McDonald's, Google, cabinets de conseil).",
  },
  {
    id: 'sale-and-leaseback',
    terme: 'Sale & Leaseback (Cession-bail immobilier)',
    enUnePhrase:
      "Opération consistant à vendre les murs d'une entreprise, d'une clinique ou d'un EHPAD pour encaisser du cash immédiat, puis à les louer immédiatement à l'acheteur.",
    exempleConcret:
      "Un groupe d'EHPAD ou de cliniques vend ses bâtiments à une foncière pour rembourser sa dette ou verser des dividendes, puis paie chaque année un loyer élevé et indexé.",
    pourquoiSurveille:
      "Appauvrit le patrimoine de l'établissement et pèse durablement sur ses coûts de fonctionnement, souvent au détriment des salaires, des soins ou de l'entretien.",
  },
  {
    id: 'delisting',
    terme: 'Delisting (Retrait de la Bourse)',
    enUnePhrase:
      "Sortie volontaire d'une entreprise des marchés boursiers (après rachat des actions minoritaires), la faisant basculer dans l'univers moins transparent du non-coté.",
    exempleConcret:
      "En 2021, Xavier Niel a retiré Iliad (Free) de la Bourse de Paris par une OPA de 3,1 Md€.",
    pourquoiSurveille:
      "Une grande entreprise sortie de Bourse publie beaucoup moins d'informations financières, stratégiques et de gouvernance au public.",
  },
  {
    id: 'slapp',
    terme: 'SLAPP (Procédure-bâillon)',
    enUnePhrase:
      "Poursuite judiciaire abusive lancée par un acteur fortuné non pas pour gagner, mais pour épuiser financièrement et faire taire un journaliste, une ONG ou un syndicaliste.",
    exempleConcret:
      "Assignations multiples devant les tribunaux de commerce pour « dénigrement » avec des demandes de centaines de milliers d'euros contre un petit média d'investigation.",
    pourquoiSurveille:
      "Menace directe la liberté d'informer ; l'Union européenne a adopté en 2024 une directive anti-SLAPP pour permettre le rejet rapide de ces poursuites.",
  },
  {
    id: 'carried-interest',
    terme: 'Carried Interest (Intéressement des gérants)',
    enUnePhrase:
      "Part des plus-values (souvent 20 %) réservée aux dirigeants d'un fonds de Private Equity lorsque le fonds dépasse un seuil de rendement, taxée plus légèrement que les salaires.",
    exempleConcret:
      "Un gérant investit une petite mise personnelle dans son fonds et perçoit des millions d'euros imposés au prélèvement forfaitaire sur le capital plutôt qu'au barème du revenu.",
    pourquoiSurveille:
      "Régulièrement critiqué par des économistes et parlementaires comme une niche fiscale très favorable aux très hauts revenus de la finance.",
  },
  {
    id: 'effet-de-levier',
    terme: 'Effet de levier financier',
    enUnePhrase:
      "Utilisation massive de l'emprunt pour multiplier le gain d'un investisseur sur sa mise de départ — mais qui multiplie aussi les pertes et le risque de faillite si l'activité ralentit.",
    exempleConcret:
      "Si vous achetez un actif à 100 avec 20 d'apport et 80 de dette et le revendez 120, vous doublez votre mise (+100 %) ; s'il tombe à 80, vous avez tout perdu.",
    pourquoiSurveille:
      "Au cœur des LBO et des crises financières : il incite à privilégier le rendement rapide au détriment de la solidité industrielle à long terme.",
  },
  {
    id: 'ppp',
    terme: 'PPP (Partenariat Public-Privé)',
    enUnePhrase:
      "Contrat par lequel l'État ou une collectivité confie à un groupe privé le financement, la construction et l'entretien d'un équipement public contre un loyer payé sur 20 à 40 ans.",
    exempleConcret:
      "Hôpitaux, palais de justice, prisons, stades ou lignes à grande vitesse financés par des consortiums privés puis remboursés sur des décennies par le contribuable.",
    pourquoiSurveille:
      "La Cour des comptes a montré que les PPP coûtent souvent plus cher qu'un emprunt public direct et créent une dette cachée rigide pour les budgets futurs.",
  },
  {
    id: 'pantouflage',
    terme: 'Pantouflage & Rétro-pantouflage',
    enUnePhrase:
      "Passage d'un haut fonctionnaire ou membre de cabinet vers le secteur privé (banques, fonds, grands groupes), ou mouvement inverse du privé vers les sommets de l'État.",
    exempleConcret:
      "Un ancien directeur du Trésor ou conseiller ministériel rejoint une banque d'affaires ou un cabinet de conseil intervenant dans le même secteur économique.",
    pourquoiSurveille:
      "Crée une communauté d'intérêts et un risque de capture réglementaire où les règles publiques finissent par épouser la vision des acteurs privés.",
  },
  {
    id: 'loi-waserman',
    terme: "Loi Waserman (Protection des lanceurs d'alerte)",
    enUnePhrase:
      "Loi française du 21 mars 2022 qui protège toute personne signalant de bonne foi et sans contrepartie financière un crime, un délit ou une menace grave pour l'intérêt général.",
    exempleConcret:
      "Un salarié découvrant une fraude fiscale ou un détournement d'aides publiques peut saisir directement une autorité externe (AFA, AMF, PNF, Défenseur des droits) sans passer par son patron.",
    pourquoiSurveille:
      "Offre une immunité pénale et une protection contre les représailles, à condition de respecter les critères légaux et les règles de sécurité numérique.",
  },
  {
    id: 'demande-cada',
    terme: 'Demande CADA (Accès aux documents publics)',
    enUnePhrase:
      "Droit gratuit ouvert à tout citoyen d'exiger d'une administration (ministère, mairie, agence publique) la copie d'un document produit ou reçu dans le cadre du service public.",
    exempleConcret:
      "Demander le contrat complet et le rapport final d'une mission de conseil payée par un ministère, ou la grille d'attribution d'une subvention publique.",
    pourquoiSurveille:
      "L'administration a un mois pour répondre ; son silence vaut refus et permet de saisir gratuitement la Commission d'accès aux documents administratifs (CADA).",
  },
];
