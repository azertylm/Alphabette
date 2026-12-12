export interface GlossaryEntry {
  term: string;
  aka?: string;
  plainDefinition: string;
  concreteExample: string;
  whatToCheck: string;
}

export const FINANCIAL_GLOSSARY: GlossaryEntry[] = [
  {
    term: 'LBO',
    aka: 'Leveraged Buy-Out (rachat avec effet de levier)',
    plainDefinition:
      'Technique consistant à acheter une entreprise en empruntant la majeure partie du prix via une société-écran (holding), puis à utiliser les bénéfices de l’entreprise rachetée pour rembourser la dette de l’acheteur.',
    concreteExample:
      'Un fonds apporte 20 M€, emprunte 80 M€ via une holding pour acheter une entreprise de santé à 100 M€. Les bénéfices des cliniques servent ensuite chaque année à rembourser les 80 M€ de dette de la holding.',
    whatToCheck:
      'Comparer la dette de la holding, les dividendes remontés et l’évolution des investissements ou des effectifs de l’entreprise rachetée.',
  },
  {
    term: 'Private equity',
    aka: 'Capital-investissement (non coté)',
    plainDefinition:
      'Fonds d’investissement qui achètent des entreprises non cotées en Bourse (ou les sortent de Bourse) pour les revendre quelques années plus tard avec une plus-value.',
    concreteExample:
      'Un fonds lève de l’argent auprès de banques, d’assureurs ou de Bpifrance, achète une PME industrielle, la réorganise pendant 5 ans puis la revend à un autre fonds.',
    whatToCheck:
      'Identifier qui finance le fonds (part d’argent public), sa durée de détention et le niveau de dette ajouté à l’entreprise.',
  },
  {
    term: 'Fonds secondaire',
    aka: 'Fonds de continuation / « voiture-balai »',
    plainDefinition:
      'Nouveau fonds créé pour racheter une entreprise déjà détenue par un ancien fonds arrivé en fin de vie, parfois géré par exactement la même société de gestion.',
    concreteExample:
      'Faute de trouver un acheteur industriel au bout de 7 ans, la société de gestion X crée un nouveau fonds pour racheter l’entreprise à son ancien fonds X.',
    whatToCheck:
      'Vérifier l’indépendance de l’évaluation du prix de cession et les nouveaux frais de gestion prélevés lors de cette vente « à soi-même ».',
  },
  {
    term: 'Assouplissement quantitatif',
    aka: 'Quantitative Easing (QE)',
    plainDefinition:
      'Politique par laquelle une banque centrale (BCE, Fed) crée de la monnaie pour acheter massivement des obligations (dettes d’États ou d’entreprises) afin de maintenir les taux d’intérêt très bas.',
    concreteExample:
      'Entre 2015 et 2022, des taux très bas ont facilité le financement d’opérations très endettées (LBO, immobilier) qui deviennent plus fragiles lorsque les taux remontent.',
    whatToCheck:
      'Examiner le calendrier de refinancement des dettes contractées à taux bas qui arrivent à échéance dans un contexte de taux plus élevés.',
  },
  {
    term: 'CJIP',
    aka: 'Convention judiciaire d’intérêt public',
    plainDefinition:
      'Accord négocié entre une entreprise et la justice (souvent le Parquet national financier) : l’entreprise paie une amende pouvant atteindre 30 % de son chiffre d’affaires moyen et accepte des contrôles, en échange de l’arrêt des poursuites sans condamnation pénale.',
    concreteExample:
      'Une multinationale poursuivie pour corruption ou fraude fiscale signe une CJIP validée par un juge, paie une amende au Trésor public et évite ainsi l’exclusion automatique des marchés publics.',
    whatToCheck:
      'Consulter le texte public de la CJIP sur le site de l’AFA, vérifier si des poursuites visent les dirigeants et contrôler le suivi de conformité.',
  },
  {
    term: 'CRPC',
    aka: 'Comparution sur reconnaissance préalable de culpabilité (« plaider-coupable »)',
    plainDefinition:
      'Procédure rapide où une personne (physique ou morale) reconnaît les faits reprochés en échange d’une peine proposée par le procureur et homologuée par un juge, sans procès public long.',
    concreteExample:
      'Un dirigeant reconnaît des faits de favoritisme ou d’abus de biens sociaux en CRPC ; la peine est homologuée en audience courte, parfois moins médiatisée qu’un procès correctionnel classique.',
    whatToCheck:
      'Vérifier la peine prononcée, l’existence éventuelle d’une peine d’inéligibilité ou d’interdiction de gérer, et l’indemnisation des parties civiles.',
  },
  {
    term: 'HATVP',
    aka: 'Haute Autorité pour la transparence de la vie publique',
    plainDefinition:
      'Autorité administrative indépendante chargée de contrôler les déclarations de patrimoine et d’intérêts des responsables publics, les mobilités vers le secteur privé (pantouflage) et le répertoire des lobbys.',
    concreteExample:
      'Avant qu’un ancien directeur de cabinet ministériel ne rejoigne une banque d’affaires, la HATVP rend un avis de compatibilité pouvant imposer des réserves de non-contact pendant 3 ans.',
    whatToCheck:
      'Consulter les déclarations d’intérêts publiques, le répertoire des représentants d’intérêts et les avis de reconversion publiés sur hatvp.fr.',
  },
  {
    term: 'RBE',
    aka: 'Registre des bénéficiaires effectifs',
    plainDefinition:
      'Registre officiel (tenu par l’INPI) recensant les personnes physiques qui détiennent en dernier ressort plus de 25 % du capital ou des droits de vote d’une société, même derrière plusieurs holdings.',
    concreteExample:
      'Si une société française est détenue par une holding luxembourgeoise elle-même détenue par une société civile, le RBE doit révéler le nom des véritables propriétaires humains.',
    whatToCheck:
      'Vérifier si le RBE est renseigné et à jour, ou s’il se contente de nommer le dirigeant faute de pouvoir remonter la chaîne actionnariale.',
  },
  {
    term: 'Prix de transfert',
    aka: 'Facturations intragroupe transfrontalières',
    plainDefinition:
      'Prix auxquels deux filiales d’un même groupe situées dans des pays différents se facturent des biens, des services ou des droits de marque. S’ils sont artificiellement gonflés, ils déplacent le bénéfice vers un pays peu taxé.',
    concreteExample:
      'Une filiale française réalise 100 M€ de ventes mais verse 25 M€ de « redevance de marque » à une filiale sœur domiciliée dans un État à faible fiscalité, réduisant son impôt en France.',
    whatToCheck:
      'Comparer la marge nette en France avec celle du groupe consolidé et vérifier le nombre réel de salariés dans l’entité étrangère qui facture.',
  },
  {
    term: 'Sale & leaseback',
    aka: 'Cession-bail immobilier',
    plainDefinition:
      'Opération consistant pour une entreprise à vendre ses propres bâtiments (usines, magasins, cliniques) pour récupérer du cash immédiatement, puis à rester dedans en payant un loyer au nouveau propriétaire.',
    concreteExample:
      'Une chaîne d’EHPAD vend ses murs pour 200 M€, verse une partie du cash aux actionnaires, puis doit payer des loyers élevés chaque année qui pèsent sur les budgets de fonctionnement.',
    whatToCheck:
      'Vérifier l’identité du propriétaire des murs (parfois lié au même actionnaire) et la part des loyers dans le chiffre d’affaires.',
  },
  {
    term: 'Delisting',
    aka: 'Retrait de la cote (sortie de Bourse)',
    plainDefinition:
      'Opération par laquelle un actionnaire majoritaire rachète toutes les actions restantes en Bourse pour transformer l’entreprise en société non cotée, soumise à beaucoup moins d’obligations de transparence.',
    concreteExample:
      'Un fonds lance une offre publique de retrait sur une entreprise industrielle cotée ; une fois sortie de Bourse, elle ne publie plus de communiqués trimestriels ni de document d’enregistrement universel.',
    whatToCheck:
      'Examiner les avis AMF lors du retrait et surveiller si la dette augmente fortement juste après la sortie de Bourse.',
  },
  {
    term: 'SLAPP',
    aka: 'Procédure-bâillon (poursuite stratégique contre la participation publique)',
    plainDefinition:
      'Action en justice (diffamation, dénigrement, secret des affaires) engagée non pour gagner sur le fond, mais pour intimider et ruiner en frais d’avocat un journaliste, un citoyen ou une ONG qui enquête.',
    concreteExample:
      'Un grand groupe réclame plusieurs millions d’euros de dommages-intérêts à un média local ou une association pour un article documenté sur une pollution ou un marché public.',
    whatToCheck:
      'Comparer le montant réclamé au préjudice plausible et recenser le nombre de procédures similaires engagées par le même plaignant.',
  },
  {
    term: 'Gestion passive',
    aka: 'Fonds indiciels / ETF',
    plainDefinition:
      'Mode de gestion qui réplique automatiquement un indice boursier (comme le CAC 40) sans choisir les entreprises une par une, concentrant des parts importantes de presque toutes les grandes sociétés cotées entre les mains de quelques géants financiers.',
    concreteExample:
      'Deux ou trois grands gestionnaires d’actifs détiennent simultanément 5 % à 10 % de chaque grande entreprise concurrente d’un même secteur (banques, énergie, pharmacie).',
    whatToCheck:
      'Consulter les votes de ces grands gestionnaires en assemblée générale (rémunérations, climat, partage de la valeur).',
  },
  {
    term: 'DECP',
    aka: 'Données essentielles de la commande publique',
    plainDefinition:
      'Fichiers publics ouverts recensant les marchés publics attribués (acheteur, titulaire, montant, durée, modifications), que les administrations doivent publier en open data.',
    concreteExample:
      'Un journaliste croise les DECP d’une région pour repérer combien de marchés et d’avenants ont été remportés par le même cabinet de conseil sur 3 ans.',
    whatToCheck:
      'Compléter les avis BOAMP par les DECP sur data.economie.gouv.fr, notamment pour vérifier les montants réels après avenants.',
  },
  {
    term: 'CADA',
    aka: 'Commission d’accès aux documents administratifs',
    plainDefinition:
      'Autorité indépendante que tout citoyen peut saisir gratuitement si une administration refuse (ou oublie pendant plus d’un mois) de communiquer un document administratif public.',
    concreteExample:
      'Une mairie ne répond pas à une demande d’accès à une convention de subvention : au bout d’un mois, le demandeur saisit la CADA qui rend un avis sur le caractère communicable du document.',
    whatToCheck:
      'Toujours formuler une demande écrite précise et datée à l’administration avant de saisir la CADA.',
  },
  {
    term: 'Pantouflage',
    aka: 'Mobilité public-privé',
    plainDefinition:
      'Départ d’un haut fonctionnaire, membre de cabinet ou responsable public vers une entreprise privée, une banque ou un cabinet de conseil — légal lorsqu’il est contrôlé, mais sensible lorsqu’il concerne un secteur précédemment régulé.',
    concreteExample:
      'Un ancien cadre d’une direction ministérielle chargée de l’énergie rejoint un grand énergéticien privé ou un fonds spécialisé dans les infrastructures.',
    whatToCheck:
      'Vérifier la date exacte de fin de fonctions au Journal Officiel et l’existence d’un avis et de réserves de la HATVP.',
  },
  {
    term: 'BOAMP',
    plainDefinition: 'Bulletin officiel où sont publiés de nombreux avis de marchés publics : qui achète, quoi, et parfois à qui le marché est attribué.',
    concreteExample: 'Une commune y annonce la rénovation d’une école puis le nom de l’entreprise retenue.',
    whatToCheck: 'Comparer l’avis initial, l’avis d’attribution et les éventuels avis modificatifs.',
  },
  {
    term: 'SIREN',
    plainDefinition: 'Numéro à 9 chiffres qui identifie une entreprise ou un organisme en France.',
    concreteExample: 'Deux sociétés au nom presque identique se distinguent par leur SIREN.',
    whatToCheck: 'Vérifier que les documents comparés portent bien le même numéro.',
  },
  {
    term: 'Holding',
    plainDefinition: 'Société dont l’activité principale est de détenir des parts d’autres sociétés.',
    concreteExample: 'Une holding possède trois cliniques et reçoit leurs dividendes (part des bénéfices versée aux propriétaires).',
    whatToCheck: 'Reconstituer qui possède la holding et ce qu’elle doit rembourser.',
  },
  {
    term: 'Avenant',
    plainDefinition: 'Modification écrite d’un contrat déjà signé, par exemple sur le prix ou la durée.',
    concreteExample: 'Un marché de travaux voit son prix augmenter par deux avenants successifs.',
    whatToCheck: 'Additionner les avenants et lire la justification de chacun.',
  },
  {
    term: 'Prise illégale d’intérêts',
    plainDefinition: 'Délit : un responsable public intervient dans une affaire où il a lui-même un intérêt.',
    concreteExample: 'Un élu vote une subvention à une structure dans laquelle il a un intérêt personnel.',
    whatToCheck: 'Vérifier les déclarations d’intérêts et les procès-verbaux de vote ; seul un juge peut qualifier les faits.',
  },
];

export interface WhistleblowerAuthority {
  name: string;
  scope: string;
  url: string;
}

export const WASERMAN_STEPS = [
  {
    step: '1. Vérifier que le signalement entre dans le cadre légal (Loi n° 2022-401 du 21 mars 2022)',
    detail:
      'Est protégée toute personne physique qui signale, de bonne foi et sans contrepartie financière directe, un crime, un délit, une menace ou un préjudice pour l’intérêt général, ou une violation d’un engagement international, de la loi ou du règlement.',
  },
  {
    step: '2. Choisir librement le canal interne OU directement le canal externe',
    detail:
      'Depuis la loi Waserman (2022), il n’est plus obligatoire de passer d’abord par son employeur : le lanceur d’alerte peut saisir directement l’autorité externe compétente ou le Défenseur des droits.',
  },
  {
    step: '3. Protéger ses preuves et sa confidentialité matérielle',
    detail:
      'Ne jamais utiliser l’ordinateur, le téléphone ou la messagerie professionnelle pour préparer son signalement. Conserver des faits précis, datés et documentés (strictement nécessaires à la démonstration des faits, sans pillage massif indiscriminé).',
  },
  {
    step: '4. Demander l’orientation ou la certification au Défenseur des droits',
    detail:
      'Le Défenseur des droits oriente gratuitement et de manière confidentielle vers l’autorité compétente et peut délivrer un avis sur la qualité de lanceur d’alerte en cas de représailles (licenciement, mise au placard, procédure-bâillon).',
  },
  {
    step: '5. Divulgation publique (médias) uniquement dans les cas prévus par la loi',
    detail:
      'La divulgation publique est protégée notamment après un signalement externe resté sans suite appropriée dans le délai légal, ou immédiatement en cas de danger grave et imminent, ou de risque de destruction de preuves ou de représailles.',
  },
];

export const WHISTLEBLOWER_AUTHORITIES: WhistleblowerAuthority[] = [
  {
    name: 'Défenseur des droits (Orientation & Protection)',
    scope: 'Point d’entrée général, orientation confidentielle, défense contre les représailles.',
    url: 'https://www.defenseurdesdroits.fr/fr/lanceurs-dalerte',
  },
  {
    name: 'Agence Française Anticorruption (AFA)',
    scope: 'Atteintes à la probité, corruption, trafic d’influence, favoritisme dans les marchés publics.',
    url: 'https://www.agence-francaise-anticorruption.gouv.fr/',
  },
  {
    name: 'Parquet National Financier (PNF)',
    scope: 'Grande délinquance économique et financière, fraude fiscale aggravée, corruption d’envergure.',
    url: 'https://www.tribunal-de-paris.justice.fr/75/parquet-national-financier',
  },
  {
    name: 'Autorité des Marchés Financiers (AMF)',
    scope: 'Abus de marché, manquements financiers de sociétés cotées ou de fonds de gestion.',
    url: 'https://www.amf-france.org/fr/signaler-un-manquement',
  },
  {
    name: 'Haute Autorité pour la Transparence de la Vie Publique (HATVP)',
    scope: 'Conflits d’intérêts d’élus ou de responsables publics, pantouflage, lobbying non déclaré.',
    url: 'https://www.hatvp.fr/',
  },
  {
    name: 'Cour des comptes (Plateforme citoyenne de signalement)',
    scope: 'Mauvaise gestion grave de fonds publics, irrégularités financières d’organismes publics.',
    url: 'https://signalement.ccomptes.fr/',
  },
  {
    name: 'DGCCRF (SignalConso / Pratiques anticoncurrentielles)',
    scope: 'Ententes, fraudes commerciales, pratiques trompeuses.',
    url: 'https://www.economie.gouv.fr/dgccrf',
  },
];
