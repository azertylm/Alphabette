import type { CaseItem } from '../types';

export const CASES_PART_2: CaseItem[] = [
  {
    id: 'orpea-emeis',
    nom: 'Orpea (devenu Emeis)',
    categorie: 'Entreprises & Fonds',
    statut: "Procès ou enquête en cours (présomption d'innocence)",
    periode: '2015–2025',
    chiffreCle: '1,55 Md€ d’argent public de sauvetage (CDC) · 9 Md€ de dette',
    accroche:
      'Groupe d’EHPAD financé par des dotations publiques mis en cause pour sa gestion et ses montages immobiliers, sauvé par la Caisse des Dépôts.',
    resume30s:
      "Financé massivement par les dotations publiques (Assurance maladie, départements) et les familles, le groupe d'EHPAD privés Orpea a vu son modèle financier imploser après le livre-enquête « Les Fossoyeurs » (2022) et les inspections IGAS/IGF. Les rapports officiels ont pointé le détournement d'affectation de dotations de soins, des montages immobiliers opaques (dont au Luxembourg) et un endettement massif, obligeant la Caisse des Dépôts à injecter plus d'un milliard d'euros pour éviter la faillite. Des enquêtes judiciaires visent d'anciens dirigeants (présomption d'innocence).",
    etapes: [
      {
        titre: 'Financement public massif et course à la rentabilité',
        detail:
          "Les EHPAD reçoivent des dotations publiques fléchées (soins et dépendance). Le rapport IGAS/IGF d'avril 2022 relève un sous-encadrement chronique et l'utilisation de financements publics pour gonfler les marges.",
      },
      {
        titre: 'Montages immobiliers et filiales au Luxembourg',
        detail:
          "Orpea s'appuie sur une stratégie immobilière agressive (cessions de murs, rétrocessions, montages via des sociétés luxembourgeoises) qui alourdit durablement les loyers et la dette du groupe (plus de 9 Md€).",
      },
      {
        titre: 'Rapports IGAS/IGF, Sénat et restitution d’aides publiques',
        detail:
          "L'État ordonne la restitution de 55,8 M€ de dotations publiques indûment utilisées. Le parquet de Nanterre ouvre des enquêtes pour abus de biens sociaux, escroquerie et maltraitance institutionnelle (présomption d'innocence).",
      },
      {
        titre: 'Sauvetage par la Caisse des Dépôts et renommage en Emeis',
        detail:
          "En 2023–2024, la Caisse des Dépôts (CDC) et des assureurs prennent le contrôle du groupe lors d'une restructuration financière massive, illustrant la socialisation des pertes après la privatisation des gains.",
      },
    ],
    faitsOfficiels: [
      "Avril 2022 : rapport conjoint IGAS / IGF sur la gestion des EHPAD du groupe Orpea, concluant à des irrégularités financières et de gestion des soins, suivi d'une demande de restitution de 55,8 M€ d'argent public.",
      "Juillet 2022 : rapport d'information du Sénat sur le contrôle des EHPAD et l'opacité financière des grands groupes privés lucratifs.",
      "2023–2024 : restructuration financière avec prise de contrôle par un groupement mené par la Caisse des Dépôts (environ 1,55 Md€ apportés) ; changement de nom en Emeis en mars 2024.",
      "Informations judiciaires en cours visant notamment d'anciens dirigeants (mises en examen, présomption d'innocence jusqu'à jugement définitif).",
    ],
    mecanismesIds: [29, 22, 25, 10, 32],
    nomsLies: ['Affaire des Hôpitaux & Cliniques en « Sale & Leaseback » / LBO', 'Les « Fonds Secondaires / Voiture-Balai » du Private Equity', 'Les Aides Publiques aux Entreprises (sans contrepartie)'],
    conseilsEnquete: {
      journaliste:
        "Vérifier dans les rapports d'inspection des ARS (désormais communicables) la concordance entre les effectifs financés par dotations publiques et les effectifs réellement présents.",
      police:
        "Tracer les commissions immobilières et flux entre le groupe d'exploitation, les foncières détenant les murs et les structures intermédiaires au Luxembourg.",
      parlementaire:
        "Imposer une comptabilité analytique transparente et un ratio minimal d'encadrement en EHPAD comme condition obligatoire de tout financement par la Sécurité sociale.",
      citoyen:
        "Quand un groupe privé financé par la Sécurité sociale privilégie la dette et l'immobilier au détriment du soin, ce sont les résidents et les contribuables qui paient l'addition.",
    },
    questionsAudition: [
      "Comment des détournements d'affectation de dotations publiques ont-ils pu durer des années malgré les contrôles des ARS et des départements ?",
      "Quelles contreparties sociales et de transparence la Caisse des Dépôts a-t-elle exigées lors du sauvetage financier d'Orpea/Emeis ?",
      "Les baux immobiliers signés lors des opérations de cession-bail (sale & leaseback) restent-ils un poids durable sur le budget de fonctionnement des maisons de retraite ?",
    ],
    sources: [
      { label: 'IGAS — Synthèse du rapport d’inspection Orpea (2022)', url: 'https://www.igas.gouv.fr/' },
      { label: 'Sénat — Rapport sur le contrôle des EHPAD (2022)', url: 'https://www.senat.fr/rap/r21-771/r21-771.html' },
      { label: 'Annuaire des Entreprises — Emeis (ex-Orpea)', url: 'https://annuaire-entreprises.data.gouv.fr/rechercher?terme=EMEIS' },
    ],
    requeteApi: 'EMEIS',
  },
  {
    id: 'ardian-blackrock',
    nom: "Ardian & BlackRock (Finance de l'ombre & Finance passive)",
    categorie: 'Entreprises & Fonds',
    statut: 'Mécanisme légal documenté (optimisation / rente / LBO)',
    periode: '2008–2025',
    chiffreCle: '~176 Md$ gérés (Ardian) · >11 000 Md$ (BlackRock)',
    accroche:
      'Deux visages légaux de la financiarisation : le capital-investissement non coté dans les infrastructures (Ardian) et le poids des géants passifs américains dans le CAC 40 (BlackRock).',
    resume30s:
      "La propriété des grandes entreprises et infrastructures françaises repose aujourd'hui sur deux piliers légaux peu connus du grand public : d'un côté la finance non cotée (Private Equity) incarnée en France par Ardian (qui gère des participations dans des autoroutes, aéroports, énergie et entreprises sous LBO), et de l'autre les géants américains de la gestion passive (BlackRock, Vanguard), actionnaires majeurs de référence dans la quasi-totalité du CAC 40 comme TotalEnergies.",
    etapes: [
      {
        titre: 'Essor du non-coté et des fonds d’infrastructures (Ardian)',
        detail:
          "Issu d'AXA Private Equity en 2013, Ardian gère des centaines de milliards de dollars pour des fonds de pension et fonds souverains, investissant dans les LBO, les fonds secondaires et les infrastructures publiques/privées.",
      },
      {
        titre: 'Poids des géants passifs américains au CAC 40 (BlackRock)',
        detail:
          "Via les ETF (fonds indiciels), BlackRock et Vanguard dépassent régulièrement 5 % à 10 % du capital de grands groupes français stratégiques (TotalEnergies, Sanofi, Schneider Electric), pesant sur les votes en assemblée générale.",
      },
      {
        titre: 'Rémunération des gérants (frais de gestion et carried interest)',
        detail:
          "Dans le non-coté, les sociétés de gestion prélèvent des frais annuels fixes (souvent 1,5 % à 2 % des montants engagés) plus 20 % des plus-values au-delà d'un seuil (carried interest), bénéficiant d'une fiscalité spécifique.",
      },
      {
        titre: 'Débats sur la souveraineté et la dette privée',
        detail:
          "Le Parlement, la BCE et le FMI alertent sur l'opacité du shadow banking (finance de l'ombre), le coût de l'endettement des LBO et la dépendance stratégique aux capitaux extra-européens.",
      },
    ],
    faitsOfficiels: [
      "Rapports publics annuels de l'AMF et du Haut Conseil de Stabilité Financière (HCSF) sur les risques liés à la dette privée et aux fonds non cotés.",
      "Déclarations de franchissements de seuils publiées auprès de l'AMF attestant la présence récurrente de BlackRock au-dessus de 5 % dans de nombreuses sociétés du CAC 40.",
      "2020 : audition et polémiques parlementaires autour des échanges de BlackRock avec le gouvernement français lors de la réforme des retraites (répertoire HATVP).",
    ],
    mecanismesIds: [2, 22, 23, 24, 30],
    nomsLies: ['Les « Fonds Secondaires / Voiture-Balai » du Private Equity', 'BPI France (Banque Publique d\'Investissement)', 'Les Concessions d\'Autoroutes Privatisées'],
    conseilsEnquete: {
      journaliste:
        "Consulter le répertoire des représentants d'intérêts de la HATVP pour suivre les actions de lobbying des sociétés de gestion, ainsi que les franchissements de seuils AMF.",
      police:
        "Identifier les véhicules luxembourgeois ou anglo-saxons utilisés pour porter la dette d'acquisition (LBO) et les éventuels conflits d'intérêts lors de transferts vers des fonds de continuation.",
      parlementaire:
        "Auditer le régime fiscal privilégié du carried interest et renforcer le contrôle des investissements étrangers en France (procédure IEF) sur les infrastructures critiques.",
      citoyen:
        "Une grande partie des entreprises et infrastructures françaises appartiennent désormais à des fonds financiers dont l'objectif prioritaire est le rendement à court ou moyen terme.",
    },
    questionsAudition: [
      "Quel poids les gestionnaires d'actifs américains exercent-ils concrètement dans les assemblées générales du CAC 40 sur les dividendes et la transition climatique ?",
      "Comment les régulateurs évaluent-ils les risques systémiques d'un marché du Private Equity non coté dont les valorisations ne sont pas publiques ?",
      "Pourquoi le régime fiscal du carried interest reste-t-il plus favorable que la taxation des revenus du travail salarié ?",
    ],
    sources: [
      { label: 'AMF — Base BDIF (franchissements de seuils actionnariaux)', url: 'https://bdif.amf-france.org/' },
      { label: 'HATVP — Répertoire des représentants d’intérêts (lobbys)', url: 'https://www.hatvp.fr/le-repertoire/' },
      { label: 'Annuaire des Entreprises — Ardian France', url: 'https://annuaire-entreprises.data.gouv.fr/rechercher?terme=ARDIAN+FRANCE' },
    ],
    requeteApi: 'ARDIAN FRANCE',
  },
  {
    id: 'bpifrance-systeme',
    nom: "BPI France (Banque Publique d'Investissement)",
    categorie: 'Organismes & Systèmes',
    statut: 'Rapport officiel (Cour des comptes / Sénat / AN)',
    periode: '2013–2025',
    chiffreCle: '>60 Md€ d’interventions annuelles · Contrôle parlementaire réduit',
    accroche:
      'Banque publique devenue un géant de l’investissement alimentant aussi des fonds privés, sous le feu des remarques de la Cour des comptes sur la transparence et l’évaluation.',
    resume30s:
      "Créée pour financer les PME et la réindustrialisation, BPI France intervient à la fois en crédit, en garantie publique (PGE), en subventions d'innovation et en capital-investissement (y compris en investissant dans des fonds privés). La Cour des comptes et le Sénat relèvent régulièrement le manque de visibilité sur l'efficacité réelle de ces milliards d'euros et la baisse du contrôle démocratique depuis sa réorganisation bancaire de 2020.",
    etapes: [
      {
        titre: 'Guichet central des aides, prêts et investissements publics',
        detail:
          "Détenue à parts égales par l'État et la Caisse des Dépôts, Bpifrance distribue des milliards d'euros d'aides à l'innovation, de garanties publiques et d'investissements en fonds propres.",
      },
      {
        titre: 'Flux d’argent public vers des fonds de capital-investissement privés',
        detail:
          "Via son activité de fonds de fonds, Bpifrance souscrit dans des centaines de fonds privés (capital-risque, capital-développement, LBO), mutualisant le risque avec de l'argent public.",
      },
      {
        titre: 'Opacité accrue après l’ordonnance de juin 2020',
        detail:
          "Le passage sous statut d'établissement de crédit unique renforce l'application du secret bancaire, limitant la publication des entreprises bénéficiaires et des performances individuelles.",
      },
      {
        titre: 'Question de la souveraineté et du retour industriel',
        detail:
          "Plusieurs rapports publics pointent le risque que des start-up largement subventionnées en France soient ensuite rachetées par des acteurs étrangers sans clause de remboursement ni maintien de la propriété intellectuelle.",
      },
    ],
    faitsOfficiels: [
      "Ordonnance n° 2020-739 du 17 juin 2020 réorganisant Bpifrance en société anonyme établissement de crédit.",
      "Rapports de la Cour des comptes (2016, 2022, 2024) appelant à une meilleure évaluation de l'additionnalité économique des aides et à plus de transparence sur les résultats.",
      "Commission d'enquête du Sénat sur les aides publiques aux grandes entreprises (2025) recommandant une conditionnalité stricte et un suivi public renforcé.",
    ],
    mecanismesIds: [1, 2, 3, 5, 10],
    nomsLies: ['Nicolas Dufourcq (Direction de BPI France)', 'Les Aides Publiques aux Entreprises (sans contrepartie)', 'Ardian & BlackRock (Finance de l\'ombre & Finance passive)'],
    conseilsEnquete: {
      journaliste:
        "Croiser les annonces de levées de fonds « French Tech » soutenues par Bpifrance avec les rachats ultérieurs par des groupes étrangers et les comptes déposés 3 ans plus tard.",
      police:
        "Contrôler les schémas de fraude aux prêts garantis par l'État (PGE) ou aux subventions d'innovation attribuées à des sociétés sans activité réelle.",
      parlementaire:
        "Instaurer une base de données publique ouverte recensant chaque aide supérieure à 100 000 € accordée par Bpifrance avec son bilan d'emploi à 3 et 5 ans.",
      citoyen:
        "Comprendre que l'argent public investi par Bpifrance ne va pas qu'aux petites usines locales : une part importante passe aussi par des fonds financiers privés peu transparents.",
    },
    questionsAudition: [
      "Quel est le taux réel de création nette d'emplois industriels en France par milliard d'euros engagé par Bpifrance ?",
      "Les contrats d'investissement de Bpifrance comportent-ils des clauses de remboursement en cas de délocalisation des brevets ou de l'activité ?",
      "Pourquoi les citoyens européens peuvent-ils connaître les bénéficiaires des subventions agricoles mais pas le détail des financements Bpifrance ?",
    ],
    sources: [
      { label: 'Cour des comptes — Rapports publics annuels et thématiques', url: 'https://www.ccomptes.fr/' },
      { label: 'Portail du Sénat — rechercher : Travaux de la commission des finances sur Bpifrance', url: 'https://www.senat.fr/' },
      { label: 'Annuaire des Entreprises — Bpifrance', url: 'https://annuaire-entreprises.data.gouv.fr/rechercher?terme=BPIFRANCE' },
    ],
    requeteApi: 'BPIFRANCE',
  },
  {
    id: 'aides-publiques-entreprises',
    nom: 'Les Aides Publiques aux Entreprises (sans contrepartie)',
    categorie: 'Organismes & Systèmes',
    statut: 'Rapport officiel (Cour des comptes / Sénat / AN)',
    periode: '2013–2025',
    chiffreCle: '150 à >211 Md€ / an selon les périmètres (Sénat 2025 / IRES)',
    accroche:
      'Premier poste de dépense publique en France (exonérations, CIR, subventions), versé massivement sans condition contraignante sur l’emploi ou les dividendes.',
    resume30s:
      "Entre baisses de cotisations sociales, crédits d'impôt (CIR), subventions directes et garanties, les aides publiques aux entreprises atteignent entre 150 et 211 milliards d'euros par an selon les études (IRES, Cour des comptes, commission d'enquête du Sénat 2025). Leur point faible majeur, souligné par tous les rapports : une fragmentation extrême, une absence d'évaluation rigoureuse et quasiment aucune obligation légale de remboursement en cas de licenciements ou de versement massif de dividendes.",
    etapes: [
      {
        titre: 'Empilement de plus de 2 000 dispositifs d’aides',
        detail:
          "Allègements généraux de cotisations (remplaçant le CICE), Crédit d'Impôt Recherche (CIR, >7 Md€/an), subventions France 2030, aides régionales et niches fiscales se superposent sans guichet unique.",
      },
      {
        titre: 'Concentration sur de très grands groupes rentables',
        detail:
          "Les études parlementaires et de l'IRES montrent que de grandes entreprises versant des dizaines de milliards de dividendes et réalisant des rachats d'actions captent une part importante du CIR et des aides publiques.",
      },
      {
        titre: 'Absence de contreparties contraignantes',
        detail:
          "Dans la grande majorité des cas, aucune clause juridique n'oblige une entreprise aidée à maintenir ses sites en France, à créer des emplois durables ou à limiter les distributions aux actionnaires.",
      },
      {
        titre: 'Alerte du Sénat en 2025 : « un coût colossal mal contrôlé »',
        detail:
          "En juillet 2025, la commission d'enquête du Sénat évalue le total à 211 Md€ (en incluant les financements publics et garanties) et recommande un moratoire, une base publique transparente et des clauses de remboursement.",
      },
    ],
    faitsOfficiels: [
      "Juillet 2025 : rapport de la commission d'enquête du Sénat sur l'utilisation des aides publiques aux grandes entreprises (estimation de 211 Md€ en 2023 dans son périmètre élargi).",
      "2022 : étude de l'IRES (commandée par la CGT) chiffrant les aides publiques aux entreprises à 157 Md€ par an dès 2019.",
      "Rapports récurrents de la Cour des comptes sur le Crédit d'Impôt Recherche (CIR) relevant des effets d'aubaine importants pour les grandes entreprises.",
    ],
    mecanismesIds: [3, 7, 8, 10, 28],
    nomsLies: ['BPI France (Banque Publique d\'Investissement)', 'Nicolas Dufourcq (Direction de BPI France)', 'Bernard Arnault (Galaxie LVMH / Agache)'],
    conseilsEnquete: {
      journaliste:
        "Comparer les plans de sauvegarde de l'emploi (PSE) annoncés par un grand groupe avec les montants de CIR, d'aides France 2030 et de dividendes figurant dans son Document d'Enregistrement Universel.",
      police:
        "Surveiller les fraudes organisées au Crédit d'Impôt Recherche (CIR) via des cabinets de conseil rémunérés au pourcentage ou des dépenses de R&D artificiellement gonflées.",
      parlementaire:
        "Conditionner légalement toute aide publique au-delà d'un seuil à un maintien d'emploi vérifié, au non-recours aux paradis fiscaux et à un remboursement automatique en cas de délocalisation.",
      citoyen:
        "Les aides aux entreprises représentent le plus gros budget public du pays — davantage que l'Éducation nationale — sans que les citoyens puissent consulter une liste complète des bénéficiaires.",
    },
    questionsAudition: [
      "Pourquoi l'État ne dispose-t-il toujours pas d'un registre unique consolidant toutes les aides publiques reçues par chaque grand groupe ?",
      "Comment justifier le versement simultané de dizaines de millions d'aides publiques et de plans de licenciements accompagnés de dividendes records ?",
      "Pourquoi les recommandations répétées de la Cour des comptes sur la réforme du CIR ne sont-elles pas suivies d'effet ?",
    ],
    sources: [
      { label: 'Portail du Sénat — rechercher : Commission d’enquête sur les aides publiques aux grandes entreprises (2025)', url: 'https://www.senat.fr/travaux-parlementaires/commissions/commissions-denquete.html' },
      { label: 'Cour des comptes — Rapport sur les aides publiques aux entreprises', url: 'https://www.ccomptes.fr/' },
      { label: 'Assemblée nationale — Rapports budgétaires (PLF)', url: 'https://www.assemblee-nationale.fr/' },
    ],
    requeteApi: 'FRANCE 2030',
  },
  {
    id: 'pnf-justice-negociee',
    nom: 'Le Parquet National Financier — La Justice Négociée (CJIP / CRPC)',
    categorie: 'Organismes & Systèmes',
    statut: 'Rapport officiel (Cour des comptes / Sénat / AN)',
    periode: '2016–2025',
    chiffreCle: '>4,5 Md€ d’amendes CJIP encaissées · Sans procès ni reconnaissance de culpabilité',
    accroche:
      'La CJIP rapporte des milliards au Trésor mais permet aux grandes entreprises d’éviter procès public, casier judiciaire et exclusion des marchés publics.',
    resume30s:
      "Instituée par la loi Sapin II de décembre 2016 et inspirée du modèle américain (DPA), la Convention Judiciaire d'Intérêt Public (CJIP) permet au PNF de clore des enquêtes pour corruption, fraude fiscale ou atteintes environnementales contre une amende négociée. Si cet outil a fait entrer plusieurs milliards d'euros dans les caisses publiques en quelques années, juristes, ONG et parlementaires s'inquiètent d'une justice à deux vitesses où les grands groupes paient sans reconnaissance de culpabilité ni débat public.",
    etapes: [
      {
        titre: 'Création de la CJIP par la loi Sapin II (2016)',
        detail:
          "Pour éviter que des géants français ne soient sanctionnés exclusivement par les États-Unis et exclus des marchés publics internationaux, le législateur crée la transaction pénale pour personnes morales.",
      },
      {
        titre: 'Négociation confidentielle avec le PNF',
        detail:
          "L'entreprise mène souvent sa propre enquête interne (via des cabinets d'avocats privés), coopère avec le PNF et négocie le montant de l'amende (plafonnée à 30 % du chiffre d'affaires annuel moyen).",
      },
      {
        titre: 'Audience d’homologation express et absence de casier',
        detail:
          "Un juge valide l'accord en audience publique courte. L'ordonnance de validation n'emporte pas déclaration de culpabilité, n'est pas inscrite au casier judiciaire (B1) et préserve l'accès aux marchés publics.",
      },
      {
        titre: 'Angle mort sur les responsabilités individuelles',
        detail:
          "En théorie, les dirigeants personnes physiques restent poursuivables. En pratique, la séparation des procédures et la lenteur de la justice pénale entraînent très peu de condamnations individuelles majeures.",
      },
    ],
    faitsOfficiels: [
      "9 décembre 2016 : loi Sapin II (article 22) créant l'article 41-1-2 du Code de procédure pénale (CJIP), étendue ensuite à la fraude fiscale en 2018 et à l'environnement en 2020.",
      "Registre officiel de l'AFA : plus de 20 CJIP validées depuis 2017 (Airbus, McDonald's, Google, Société Générale, HSBC, Bolloré SE, Crédit Agricole Indosuez, etc.), totalisant plus de 4,5 milliards d'euros d'amendes.",
      "2023 : lignes directrices conjointes PNF / AFA encadrant le calcul des amendes et la coopération des entreprises.",
    ],
    mecanismesIds: [31, 32, 38, 44],
    nomsLies: ['Airbus', "McDonald's France", 'Google (Alphabet) France', 'Société Générale', 'Vincent Bolloré'],
    conseilsEnquete: {
      journaliste:
        "Comparer systématiquement le montant d'une CJIP au bénéfice annuel ou au chiffre d'affaires du groupe (ratio réel de dissuasion) et vérifier le sort pénal des dirigeants impliqués.",
      police:
        "Veiller à ne pas dépendre uniquement des enquêtes internes menées par les avocats de l'entreprise mise en cause et sécuriser les preuves individuelles dès les premières perquisitions.",
      parlementaire:
        "Exiger un bilan annuel détaillé devant les commissions des lois comparant amendes CJIP encaissées, poursuites contre les personnes physiques et récidives éventuelles.",
      citoyen:
        "Payer une amende sans procès ni casier judiciaire est un privilège réservé aux grandes entreprises : le citoyen ordinaire, lui, passe devant le tribunal.",
    },
    questionsAudition: [
      "Quelle proportion des CJIP signées depuis 2017 a abouti à une condamnation pénale définitive des dirigeants ayant validé les faits ?",
      "Les amendes CJIP sont-elles véritablement dissuasives lorsqu'elles représentent une faible fraction des profits cumulés ?",
      "Les victimes (salariés, États étrangers, concurrents lésés) ont-elles suffisamment accès au dossier dans une procédure négociée ?",
    ],
    sources: [
      { label: 'AFA — Liste intégrale et textes des CJIP', url: 'https://www.agence-francaise-anticorruption.gouv.fr/fr/les-conventions-judiciaires-dinteret-public' },
      { label: 'Légifrance — Article 41-1-2 du Code de procédure pénale', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000042777903' },
      { label: 'Assemblée nationale — Évaluation de la loi Sapin II', url: 'https://www.assemblee-nationale.fr/' },
    ],
    requeteApi: 'PARQUET NATIONAL FINANCIER',
  },
  {
    id: 'pantouflage-bercy-hatvp',
    nom: 'Le Pantouflage Bercy ↔ Finance & la HATVP',
    categorie: 'Organismes & Systèmes',
    statut: 'Rapport officiel (Cour des comptes / Sénat / AN)',
    periode: '2014–2025',
    chiffreCle: 'Allers-retours public / privé · Délai légal de 3 ans',
    accroche:
      'Va-et-vient régulier de hauts fonctionnaires entre Bercy ou les cabinets ministériels et les banques d’affaires, fonds privés ou cabinets de conseil.',
    resume30s:
      "Le « pantouflage » (départ d'un haut fonctionnaire vers le secteur privé) et le « rétro-pantouflage » (retour du privé vers un poste public de décision) sont documentés chaque année par les rapports de la HATVP, du Sénat et de la Cour des comptes. Si la HATVP émet des avis contraignants de « compatibilité avec réserves » pendant trois ans, son contrôle sur le respect effectif de ces réserves sur le terrain reste limité faute de pouvoir d'investigation policier.",
    etapes: [
      {
        titre: 'Passage par un poste clé de décision publique',
        detail:
          "Un haut fonctionnaire (Inspection des finances, Trésor, cabinet ministériel, autorité de régulation) prépare des lois fiscales, des privatisations, des plans d'aides ou des marchés publics.",
      },
      {
        titre: 'Recrutement par une banque d’affaires, un fonds ou un cabinet',
        detail:
          "L'ancien décideur rejoint un acteur privé (banque, Private Equity, cabinet de conseil, grande entreprise régulée) qui valorise son carnet d'adresses et sa connaissance intime de l'administration.",
      },
      {
        titre: 'Examen par la HATVP et émission de « réserves »',
        detail:
          "La Haute Autorité vérifie l'absence de prise illégale d'intérêts (article 432-13 du Code pénal, délai de 3 ans) et autorise la majorité des départs sous condition de ne pas démarcher son ancienne administration.",
      },
      {
        titre: 'Limite du contrôle a posteriori et rétro-pantouflage',
        detail:
          "La HATVP et le Sénat reconnaissent la difficulté de vérifier au quotidien si les réserves sont respectées, et soulignent le risque symétrique lorsque des professionnels privés rejoignent des cabinets ministériels.",
      },
    ],
    faitsOfficiels: [
      "Rapports annuels d'activité de la HATVP (plusieurs centaines d'avis rendus chaque année sur les reconversions professionnelles, avec une majorité d'avis de compatibilité assortis de réserves).",
      "Article 432-13 du Code pénal réprimant la prise illégale d'intérêts après cessation de fonctions (délai de carence de 3 ans).",
      "Rapports du Sénat (notamment 2018 et 2022 sur les cabinets de conseil) appelant à renforcer les moyens de contrôle et la publicité des avis de la HATVP.",
    ],
    mecanismesIds: [12, 13, 15, 20, 11],
    nomsLies: ['McKinsey France', 'Affaire des Cabinets de Conseil dans les Ministères', 'Les Concessions d\'Autoroutes Privatisées'],
    conseilsEnquete: {
      journaliste:
        "Construire systématiquement une frise 90 jours comparant la date d'une décision publique (loi, agrément, cession) et la date d'embauche d'un ancien membre de cabinet dans le secteur concerné.",
      police:
        "Vérifier l'élément matériel de l'article 432-13 du Code pénal : le fonctionnaire avait-il la surveillance, le contrôle ou la passation de contrats avec l'entreprise qui le recrute moins de 3 ans après ?",
      parlementaire:
        "Rendre systématiquement publics tous les avis avec réserves de la HATVP pour les hauts postes et doter l'autorité d'un véritable contrôle effectif de leur respect.",
      citoyen:
        "Quand les mêmes personnes rédigent les règles fiscales le matin et conseillent les grandes banques le soir, l'intérêt général risque de passer au second plan.",
    },
    questionsAudition: [
      "Combien de contrôles sur pièce ou sur place la HATVP a-t-elle effectués l'an dernier pour vérifier le respect réel de ses « réserves » ?",
      "Un délai de carence de 3 ans est-il suffisant pour les postes au Trésor, à l'APE ou dans les cabinets ministériels économiques ?",
      "Pourquoi les avis de reconversion concernant les hauts fonctionnaires ne sont-ils pas tous publiés nominativement en open data ?",
    ],
    sources: [
      { label: 'HATVP — Rapports annuels et délibérations publiques', url: 'https://www.hatvp.fr/la-haute-autorite/publications/' },
      { label: 'Légifrance — Article 432-13 du Code pénal', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000044568597' },
      { label: 'Portail du Sénat — rechercher : Travaux sur la déontologie des hauts fonctionnaires', url: 'https://www.senat.fr/' },
    ],
    requeteApi: 'HATVP',
  },
  {
    id: 'concessions-autoroutes',
    nom: "Les Concessions d'Autoroutes Privatisées",
    categorie: 'Organismes & Systèmes',
    statut: 'Rapport officiel (Cour des comptes / Sénat / AN)',
    periode: '2006–2025',
    chiffreCle: '14,8 Md€ de vente (2006) · >40 Md€ de dividendes cumulés',
    accroche:
      'Privatisation de 2006 et prolongations ultérieures pointées par l’IGF, l’Autorité de la concurrence et le Sénat pour leur « rentabilité exceptionnelle ».',
    resume30s:
      "En 2006, l'État a cédé ses participations dans les sociétés d'autoroutes historiques (APRR, ASF, Sanef) pour 14,8 milliards d'euros. Depuis, plusieurs rapports officiels — Autorité de la concurrence (2014), commission d'enquête du Sénat (2020) et rapport confidentiel de l'IGF révélé en 2023 — ont documenté une rentabilité très supérieure aux prévisions initiales et des dizaines de milliards d'euros de dividendes versés aux groupes concessionnaires (Vinci, Eiffage, Abertis).",
    etapes: [
      {
        titre: 'Privatisation de 2006 à un prix jugé sous-évalué',
        detail:
          "L'État cède ses parts pour 14,8 Md€ alors que la Cour des comptes estimait la valeur patrimoniale sensiblement plus élevée dans un contexte de baisse durable des taux d'intérêt.",
      },
      {
        titre: 'Monopole naturel et hausse annuelle des péages',
        detail:
          "Les contrats indexent les tarifs de péage sur l'inflation (au moins 70 % de l'inflation + compensations fiscales), garantissant des recettes quasi certaines et croissantes aux concessionnaires.",
      },
      {
        titre: 'Plan de relance autoroutier de 2015 et prolongations',
        detail:
          "En échange de 3,2 Md€ de travaux financés par les concessionnaires, l'État prolonge la durée des concessions de 2 à 4 ans supplémentaires — un accord critiqué par le Sénat comme très favorable aux groupes privés.",
      },
      {
        titre: 'Débat sur l’échéance 2031–2036 et la taxation des super-profits',
        detail:
          "L'IGF évalue en 2021 que la rentabilité attendue est atteinte plusieurs années avant la fin des contrats. L'État introduit en 2024 une nouvelle taxe sur les infrastructures de transport longue distance (contestée par les concessionnaires).",
      },
    ],
    faitsOfficiels: [
      "Septembre 2014 : avis n° 14-A-13 de l'Autorité de la concurrence qualifiant la rentabilité des sociétés concessionnaires d'autoroutes de « comparable à celle de l'industrie du luxe ».",
      "Septembre 2020 : rapport de la commission d'enquête du Sénat sur le contrôle et la régulation des concessions autoroutières (Vincent Delahaye).",
      "2021 (révélé en 2023) : rapport IGF / CGEDD estimant que les concessions historiques atteindraient leur taux de rentabilité cible bien avant leur terme (2031–2036).",
      "Septembre 2024 : le Conseil constitutionnel valide la taxe sur l'exploitation des infrastructures de transport de longue distance instaurée par la loi de finances 2024.",
    ],
    mecanismesIds: [6, 19, 10, 12],
    nomsLies: ['Le Pantouflage Bercy ↔ Finance & la HATVP', 'Ardian & BlackRock (Finance de l\'ombre & Finance passive)', 'Les Aides Publiques aux Entreprises (sans contrepartie)'],
    conseilsEnquete: {
      journaliste:
        "Consulter les rapports annuels de l'Autorité de régulation des transports (ART) détaillant le chiffre d'affaires, les investissements réels et les dividendes de chaque société autoroutière.",
      police:
        "Vérifier l'exécution réelle des clauses de travaux de fin de concession (état de remise en bon état du réseau avant retour à l'État en 2031–2036).",
      parlementaire:
        "Préparer dès maintenant le cadre juridique et financier de l'expiration des concessions historiques entre 2031 et 2036 pour éviter toute prolongation opaque.",
      citoyen:
        "Chaque passage au péage finance un monopole rentable privatisé en 2006 ; les contrats arrivent enfin à échéance entre 2031 et 2036, un choix politique majeur.",
    },
    questionsAudition: [
      "Pourquoi les contrats de 2006 et les avenants de 2015 n'incluaient-ils pas de clause automatique de partage des surprofits en cas de baisse des taux d'intérêt ?",
      "Comment l'État garantira-t-il que les concessionnaires réalisent tous les travaux d'entretien promis avant la restitution des autoroutes en 2031–2036 ?",
      "Quel montant total de dividendes aura été versé aux actionnaires privés entre 2006 et la fin des concessions ?",
    ],
    sources: [
      { label: 'Sénat — Commission d’enquête sur les concessions autoroutières (2020)', url: 'https://www.senat.fr/rap/r19-709-1/r19-709-1.html' },
      { label: 'Autorité de la concurrence — Avis 14-A-13 sur les autoroutes', url: 'https://www.autoritedelaconcurrence.fr/' },
      { label: 'ART — Rapports annuels sur l’économie des concessions autoroutières', url: 'https://www.autorite-transports.fr/' },
    ],
    requeteApi: 'AUTOROUTES DU SUD DE LA FRANCE',
  },
  {
    id: 'cumex-cumcum',
    nom: 'Affaire « CumEx / CumCum » (Arbitrage de dividendes)',
    categorie: 'Détournements & Affaires',
    statut: "Procès ou enquête en cours (présomption d'innocence)",
    periode: '2014–2025',
    chiffreCle: 'Plusieurs milliards d’€ de pertes fiscales estimées · 5 banques perquisitionnées',
    accroche:
      'Enquêtes du PNF et perquisitions massives dans cinq grandes banques à Paris sur des montages d’arbitrage de dividendes destinés à esquiver la retenue à la source.',
    resume30s:
      "Révélée par un consortium international de médias (CumEx Files, Le Monde), la pratique du « CumCum » consiste pour un actionnaire étranger soumis à une retenue fiscale sur les dividendes français à prêter temporairement ses actions à une banque française juste avant le détachement du dividende, puis à les récupérer juste après, en partageant l'impôt économisé. En mars 2023, le PNF a mené des perquisitions simultanées chez cinq banques majeures ; les enquêtes et redressements fiscaux suivent leur cours dans le respect de la présomption d'innocence.",
    etapes: [
      {
        titre: 'Retenue à la source sur les dividendes versés à l’étranger',
        detail:
          "En France, les dividendes versés à des actionnaires domiciliés à l'étranger subissent en principe une retenue à la source (15 % à 25 % selon les conventions fiscales), contrairement aux banques françaises exonérées.",
      },
      {
        titre: 'Prêt temporaire d’actions autour du jour du dividende',
        detail:
          "Quelques jours avant le versement, l'investisseur étranger transfère temporairement ses actions du CAC 40 à une banque française (qui ne paie pas la retenue), puis la banque reverse l'équivalent du dividende en partageant le gain fiscal.",
      },
      {
        titre: 'Révélations internationales et perquisitions PNF (mars 2023)',
        detail:
          "Le 28 mars 2023, le PNF mobilise 16 magistrats et plus de 150 enquêteurs (avec des procureurs allemands) pour perquisitionner Société Générale, BNP Paribas, Exane, Natixis et HSBC à Paris et La Défense.",
      },
      {
        titre: 'Bataille fiscale et durcissement législatif progressif',
        detail:
          "Le fisc réclame plusieurs milliards d'euros de redressements (contestés devant le Conseil d'État sur certains volets). La loi de finances pour 2025 renforce l'arsenal anti-CumCum (dispositif dit « bénéficiaire effectif »).",
      },
    ],
    faitsOfficiels: [
      "28 mars 2023 : perquisitions coordonnées par le PNF dans cinq établissements bancaires à Paris (Société Générale, BNP Paribas, Exane, Natixis, HSBC) pour blanchiment aggravé de fraude fiscale et fraude fiscale aggravée (présomption d'innocence).",
      "Décembre 2023 : le Conseil d'État annule une instruction fiscale (BOFiP) jugée trop large par les banques, poussant le Parlement à voter un renforcement législatif fin 2024 / début 2025.",
      "Estimations du Sénat et du consortium CumEx Files : plusieurs milliards d'euros de manque à gagner fiscal sur une décennie pour le Trésor français.",
    ],
    mecanismesIds: [26, 31, 32, 38],
    nomsLies: ['Société Générale', 'UBS (Suisse / France)', 'Le Parquet National Financier — La Justice Négociée (CJIP / CRPC)'],
    conseilsEnquete: {
      journaliste:
        "Suivre les décisions du Conseil d'État sur les redressements fiscaux anti-CumCum et vérifier les montants provisionnés dans les comptes des cinq banques perquisitionnées.",
      police:
        "Reconstituer les chaînes de prêts-emprunts de titres (securities lending) et produits dérivés sur une fenêtre de 10 jours autour des dates de détachement de dividendes du CAC 40.",
      parlementaire:
        "Évaluer l'efficacité réelle de l'article voté en loi de finances 2025 et exiger de Bercy un chiffrage annuel public des sommes effectivement recouvrées.",
      citoyen:
        "En faisant faire un aller-retour express à des actions pendant quelques jours, des acteurs financiers esquivent l'impôt sur les dividendes — une perte qui se chiffre en milliards pour le budget public.",
    },
    questionsAudition: [
      "Pourquoi a-t-il fallu attendre les révélations de la presse internationale en 2018 puis 2021 pour que le fisc et le Parlement ferment les failles juridiques du CumCum ?",
      "Quel est le montant exact des redressements fiscaux définitivement encaissés par le Trésor public depuis 2023 ?",
      "Les nouveaux montages par produits dérivés échappent-ils encore à la retenue à la source votée en 2025 ?",
    ],
    sources: [
      { label: 'Portail du Sénat — rechercher : Travaux sur l’arbitrage de dividendes (CumCum)', url: 'https://www.senat.fr/' },
      { label: 'Légifrance — Article 119 bis A du Code général des impôts', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000038047786' },
      { label: 'Cour des comptes — Contrôle fiscal des grandes entreprises et banques', url: 'https://www.ccomptes.fr/' },
    ],
    requeteApi: 'BNP PARIBAS',
  },
  {
    id: 'fonds-marianne',
    nom: 'Affaire du Fonds Marianne',
    categorie: 'Détournements & Affaires',
    statut: 'Rapport officiel (Cour des comptes / Sénat / AN)',
    periode: '2021–2025',
    chiffreCle: '2,5 M€ d’argent public · Commission d’enquête du Sénat (2023)',
    accroche:
      'Attribution opaque d’un fonds public de 2,5 millions d’euros lancé après l’assassinat de Samuel Paty, pointée par le Sénat et visée par une enquête judiciaire.',
    resume30s:
      "Lancé en avril 2021 par le ministère délégué à la Citoyenneté pour financer des actions contre le séparatisme en ligne, le Fonds Marianne (2,5 M€) a été attribué dans des conditions sévèrement critiquées par l'IGA et la commission d'enquête du Sénat en 2023 : critères modifiés en cours de route, favoritisme présumé envers une association sans expérience (USEPPM, 355 000 € reçus) et résultats quasi inexistants. Des enquêtes judiciaires sont en cours (présomption d'innocence).",
    etapes: [
      {
        titre: 'Création rapide d’une enveloppe de 2,5 M€',
        detail:
          "Après l'assassinat de Samuel Paty, le cabinet ministériel crée un fonds d'appel à projets géré par le Comité interministériel de prévention de la délinquance et de la radicalisation (CIPDR).",
      },
      {
        titre: 'Attribution controversée à des associations proches',
        detail:
          "L'association USEPPM reçoit la plus grosse subvention (355 000 €) malgré l'absence de références préalables, tandis que des associations reconnues (comme SOS Racisme) sont écartées.",
      },
      {
        titre: 'Révélations médiatiques et rapport accablant du Sénat (2023)',
        detail:
          "Après les enquêtes de Marianne et France 2, l'Inspection générale de l'administration (IGA) puis le Sénat documentent l'usage des fonds (salaires élevés des dirigeants d'association, contenus politiques partisans, très faible audience).",
      },
      {
        titre: 'Information judiciaire du PNF en cours',
        detail:
          "Le PNF ouvre en mai 2023 une information judiciaire pour détournement de fonds publics, abus de confiance et prise illégale d'intérêts, entraînant des perquisitions et mises en examen (présomption d'innocence jusqu'à jugement définitif).",
      },
    ],
    faitsOfficiels: [
      "6 juillet 2023 : rapport de la commission d'enquête du Sénat « Fonds Marianne : la dérive d'un outil politique » (rapporteur Jean-François Husson), parlant de « fiasco » et de défaillance grave de contrôle.",
      "Juin 2023 : rapport de l'Inspection générale de l'administration (IGA) pointant des irrégularités majeures dans la sélection et le suivi des 17 associations bénéficiaires.",
      "Mai 2023 : ouverture d'une information judiciaire par le Parquet National Financier (présomption d'innocence sur les personnes mises en cause).",
    ],
    mecanismesIds: [4, 14, 18, 37, 10],
    nomsLies: ['Affaire des Cabinets de Conseil dans les Ministères', 'Alexandre Benalla'],
    conseilsEnquete: {
      journaliste:
        "Utiliser la loi CADA pour obtenir les grilles de notation, procès-verbaux de sélection et bilans financiers détaillés de tout appel à projets ministériel financé sur crédits discrétionnaires.",
      police:
        "Auditer les statuts des associations bénéficiaires nouvellement créées, la proportion de la subvention affectée aux salaires des dirigeants et les prestations confiées à des sociétés liées.",
      parlementaire:
        "Soumettre obligatoirement les fonds ministériels créés par simple appel à projets à une publication immédiate des bénéficiaires, montants, jurys et livrables.",
      citoyen:
        "Même pour une cause consensuelle, sans transparence sur les jurys et les résultats, l'argent public peut être détourné de son objectif initial.",
    },
    questionsAudition: [
      "Comment une association sans historique vérifié a-t-elle pu obtenir 355 000 € d'argent public sans contrôle comptable préalable ?",
      "Qui, entre le cabinet ministériel et l'administration (CIPDR), a validé l'éviction de candidats mieux notés ?",
      "Combien de fonds publics discrétionnaires fonctionnent aujourd'hui sans publication obligatoire des grilles de sélection ?",
    ],
    sources: [
      { label: 'Sénat — Commission des finances : le Fonds Marianne (rapport de 2023, synthèse PDF)', url: 'https://www.senat.fr/rap/r22-829-1/r22-829-1-syn.pdf' },
      { label: 'IGA — Rapport d’inspection sur le Fonds Marianne (2023)', url: 'https://www.interieur.gouv.fr/Publications/Rapports-de-l-IGA' },
      { label: 'Annuaire des Entreprises — Recherche associations (RNA)', url: 'https://annuaire-entreprises.data.gouv.fr/' },
    ],
    requeteApi: 'USEPPM',
  },
  {
    id: 'credit-lyonnais',
    nom: 'Scandale du Crédit Lyonnais',
    categorie: 'Détournements & Affaires',
    statut: 'Condamnation définitive',
    periode: '1988–2021',
    chiffreCle: '>14,7 Md€ de coût final pour le contribuable (CDR)',
    accroche:
      'Faillite historique d’une grande banque publique après une fuite en avant spéculative (immobilier, cinéma, rachats privés), épongée par les contribuables.',
    resume30s:
      "Sous la direction de Jean-Yves Haberer à la fin des années 1980, la banque publique Crédit Lyonnais s'est lancée dans une expansion effrénée de prêts risqués (immobilier spéculatif, studio hollywoodien MGM, dossier Tapie/Adidas, Executive Life). Au bord de la faillite en 1993, la banque a été sauvée par l'État via une structure de défaisance (le CDR), laissant une facture nette définitive de plus de 14,7 milliards d'euros aux contribuables français et donnant lieu à plusieurs procès historiques.",
    etapes: [
      {
        titre: 'Course à la taille et crédits spéculatifs massifs (1988–1992)',
        detail:
          "Le Crédit Lyonnais prête à tour de bras dans l'immobilier commercial et rachète des actifs risqués à l'étranger (dont MGM via Giancarlo Parretti), sans contrôle interne adapté et sous tutelle défaillante de Bercy.",
      },
      {
        titre: 'Krach immobilier et pertes abyssales (1993)',
        detail:
          "L'éclatement de la bulle immobilière révèle des dizaines de milliards de francs d'actifs pourris dissimulés dans des filiales (SDBO, Altus Finance).",
      },
      {
        titre: 'Création de la « bad bank » publique : le CDR (1995)',
        detail:
          "Pour éviter l'effondrement financier, l'État isole les actifs toxiques dans le Consortium de Réalisation (CDR), financé par l'EPFR et garanti par le contribuable, afin de privatiser ensuite la banque saine.",
      },
      {
        titre: 'Facture historique et rebondissements judiciaires sur 25 ans',
        detail:
          "La Cour des comptes et le Parlement chiffrent la perte nette publique à plus de 14,7 Md€. Le dossier génère des procès majeurs (Executive Life aux États-Unis, arbitrage Tapie annulé définitivement pour fraude civile, condamnation d'intervenants).",
      },
    ],
    faitsOfficiels: [
      "1994 : rapport de la commission d'enquête de l'Assemblée nationale sur les dérives du Crédit Lyonnais et la défaillance de la tutelle du ministère des Finances.",
      "Rapports de la Cour des comptes sur la liquidation du Consortium de Réalisation (CDR) chiffrant le coût net pour les finances publiques à environ 14,7 milliards d'euros.",
      "Multiples décisions définitives françaises et américaines sur les volets associés (Executive Life, annulation civile de l'arbitrage Tapie de 403 M€ confirmée en cassation en 2016).",
    ],
    mecanismesIds: [2, 10, 12, 19, 31],
    nomsLies: ['Les « Fonds Secondaires / Voiture-Balai » du Private Equity', 'Le Pantouflage Bercy ↔ Finance & la HATVP', 'Orpea (devenu Emeis)'],
    conseilsEnquete: {
      journaliste:
        "Garder le cas du Crédit Lyonnais comme grille de lecture historique chaque fois qu'un acteur financier privé demande à l'État une structure publique de rachat d'actifs dépréciés (« bad bank »).",
      police:
        "Surveiller les valorisations artificielles d'actifs illiquides dans les filiales financières hors bilan et les conflits d'intérêts lors de cessions d'actifs publics.",
      parlementaire:
        "Exiger une transparence absolue sur tous les engagements hors bilan et garanties souveraines accordés par l'État à des institutions financières.",
      citoyen:
        "Le Crédit Lyonnais reste l'archétype de la « privatisation des profits et socialisation des pertes » : les citoyens ont payé pendant plus de vingt ans des paris financiers perdus.",
    },
    questionsAudition: [
      "Quelles leçons concrètes Bercy a-t-il tirées de la défaillance de sa tutelle lors de la crise du Crédit Lyonnais ?",
      "Des mécanismes similaires de « voiture-balai » publique risquent-ils de réapparaître face aux actifs illiquides du Private Equity ?",
      "Pourquoi les responsables administratifs de la tutelle d'État ont-ils rarement eu à rendre compte devant la justice ?",
    ],
    sources: [
      { label: 'Assemblée nationale — Commission d’enquête sur le Crédit Lyonnais (archives)', url: 'https://www.assemblee-nationale.fr/' },
      { label: 'Cour des comptes — Rapports sur l’EPFR et le CDR', url: 'https://www.ccomptes.fr/' },
      { label: 'Légifrance — Loi du 28 novembre 1995 relative à l’action de l’État (EPFR)', url: 'https://www.legifrance.gouv.fr/' },
    ],
    requeteApi: 'CONSORTIUM DE REALISATION',
  },
  {
    id: 'fraudes-maprimerenov-cpf',
    nom: "Fraudes massives à MaPrimeRénov' et au CPF",
    categorie: 'Détournements & Affaires',
    statut: 'Rapport officiel (Cour des comptes / Sénat / AN)',
    periode: '2020–2025',
    chiffreCle: '>400 M€ de fraudes détectées/estimées (Tracfin / Cour des comptes)',
    accroche:
      'Exploitation industrielle de guichets d’aides publiques dématérialisés par des réseaux organisés (sociétés éphémères, faux travaux, démarchage abusif).',
    resume30s:
      "Conçus pour accélérer la rénovation énergétique (MaPrimeRénov', CEE) et la formation professionnelle (Compte Personnel de Formation), deux grands guichets publics 100 % dématérialisés ont été pris d'assaut par des réseaux de fraude organisée. Tracfin, la Cour des comptes et le Sénat documentent des centaines de millions d'euros détournés via des sociétés éphémères, des usurpations d'identité et des travaux ou formations fictifs, avant un durcissement tardif des contrôles.",
    etapes: [
      {
        titre: 'Ouverture de guichets dématérialisés sans contrôle a priori',
        detail:
          "Pour afficher des volumes rapides de dossiers traités, les plateformes publiques (Anah pour MaPrimeRénov', Caisse des Dépôts pour le CPF) versent d'abord les aides sur pièces déclaratives et contrôlent peu en amont.",
      },
      {
        titre: 'Industrialisation par des sociétés éphémères (éco-délinquance)',
        detail:
          "Des réseaux créent des dizaines de SASU avec des gérants de paille, obtiennent frauduleusement des labels RGE ou Qualiopi, puis démarchant massivement par téléphone des particuliers pour capter leurs droits.",
      },
      {
        titre: 'Détournement des fonds et blanchiment rapide',
        detail:
          "Les aides sont encaissées pour des travaux bâclés, surfacturés ou inexistants (pompes à chaleur, isolation) ou de fausses formations, puis aussitôt virées à l'étranger avant liquidation de la société écran.",
      },
      {
        titre: 'Alertes Tracfin, loi anti-fraude et suspension partielle (2024–2025)',
        detail:
          "Tracfin et la Cour des comptes chiffrent le préjudice en centaines de millions d'euros. L'État impose l'identité numérique (FranceConnect+), interdit le démarchage CPF et suspend temporairement certains guichets MaPrimeRénov' en 2025 pour juguler la fraude.",
      },
    ],
    faitsOfficiels: [
      "Rapports annuels de Tracfin (2022–2024) identifiant la fraude aux aides à la rénovation énergétique (MaPrimeRénov' et CEE) et au CPF comme une menace majeure de criminalité organisée.",
      "Rapports de la Cour des comptes (2023–2025) sur la gestion du CPF et de MaPrimeRénov', soulignant l'insuffisance initiale des contrôles ex ante face aux objectifs quantitatifs.",
      "Loi du 19 décembre 2022 interdisant le démarchage téléphonique pour le CPF et loi du 30 juin 2025 renforçant la lutte contre les fraudes aux aides publiques.",
    ],
    mecanismesIds: [9, 25, 39, 10],
    nomsLies: ['Les Aides Publiques aux Entreprises (sans contrepartie)', 'Affaire du Fonds Marianne'],
    conseilsEnquete: {
      journaliste:
        "Rechercher dans l'API Recherche d'Entreprises les vagues de SASU créées au même siège de domiciliation avec des labels RGE/Qualiopi et radiées moins de 18 mois plus tard.",
      police:
        "Croiser les listes de mandataires MaPrimeRénov' et organismes Qualiopi avec les signalements Tracfin, les flux vers des comptes étrangers et les gérants multi-sociétés éphémères.",
      parlementaire:
        "Exiger que tout nouveau guichet d'aide publique subisse un « test de résistance à la fraude » (contrôle d'identité, vérification d'existence réelle, plafond par prestataire) avant son lancement.",
      citoyen:
        "Chaque euro détourné par une fausse société de rénovation ou de formation est un euro en moins pour rénover les passoires thermiques et former vraiment les salariés.",
    },
    questionsAudition: [
      "Pourquoi les pouvoirs publics ont-ils maintenu pendant des années des guichets ouverts sans contrôle préalable d'identité malgré les alertes de Tracfin ?",
      "Comment des sociétés éphémères sans salariés peuvent-elles obtenir les certifications publiques RGE ou Qualiopi ?",
      "Quelle part des centaines de millions d'euros détournés a effectivement été récupérée auprès des fraudeurs ?",
    ],
    sources: [
      { label: 'Tracfin — Rapports annuels d’analyse de la menace', url: 'https://www.economie.gouv.fr/tracfin' },
      { label: 'Cour des comptes — Rapports sur MaPrimeRénov’ et le CPF', url: 'https://www.ccomptes.fr/' },
      { label: 'Légifrance — Loi du 19 décembre 2022 anti-fraude CPF', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000046760811' },
    ],
    requeteApi: 'ANAH',
  },
  {
    id: 'fonds-secondaires-voiture-balai',
    nom: 'Les « Fonds Secondaires / Voiture-Balai » du Private Equity',
    categorie: 'Détournements & Affaires',
    statut: 'Mécanisme légal documenté (optimisation / rente / LBO)',
    periode: '2021–2025',
    chiffreCle: '>3 000 Md$ d’actifs non cotés bloqués dans le monde (FMI / Bain)',
    accroche:
      'Quand la remontée des taux bloque la revente d’entreprises achetées trop cher en LBO, les fonds créent des « fonds de continuation » et sollicitent l’épargne ou les fonds publics.',
    resume30s:
      "Pendant la décennie d'argent gratuit des banques centrales (assouplissement quantitatif / QE), les fonds de Private Equity ont acheté massivement des entreprises à crédit (LBO) à des prix très élevés. Avec la hausse des taux depuis 2022, des milliers d'entreprises ne trouvent plus d'acheteurs au prix espéré : les gérants multiplient alors les « fonds secondaires » et « fonds de continuation » (se revendre un actif à soi-même avec de nouveaux investisseurs) tout en promouvant l'ouverture du non-coté aux particuliers et aux capitaux publics.",
    etapes: [
      {
        titre: 'Achats à crédit (LBO) pendant l’ère des taux zéro',
        detail:
          "Entre 2015 et 2021, les fonds achètent des entreprises en les endettant lourdement (effet de levier), misant sur une revente plus chère 4 à 5 ans plus tard.",
      },
      {
        titre: 'Blocage des sorties avec la hausse des taux (depuis 2022)',
        detail:
          "Le coût de la dette bondit et les introductions en Bourse se tarissent : les fonds accumulent des participations vieillissantes (> 6 ans) qu'ils ne peuvent pas vendre sans acter une perte.",
      },
      {
        titre: 'Recours aux « fonds de continuation » (GP-led secondaries)',
        detail:
          "Pour prolonger le jeu et continuer à toucher des frais de gestion, le gérant crée un nouveau fonds qui rachète l'entreprise à son ancien fonds — une transaction entachée de risques majeurs de conflits d'intérêts sur le prix.",
      },
      {
        titre: 'Appel à l’épargne des particuliers et aux investisseurs publics',
        detail:
          "Alors que les grands institutionnels freinent, le secteur promeut la « démocratisation » du Private Equity (assurance-vie, loi Industrie Verte) et sollicite des acteurs publics (Bpifrance, FEI), faisant peser le risque de « voiture-balai ».",
      },
    ],
    faitsOfficiels: [
      "Avril 2024 : rapport sur la stabilité financière mondiale du FMI (Global Financial Stability Report) mettant en garde contre les vulnérabilités et l'opacité des valorisations du crédit privé et du Private Equity.",
      "Octobre 2023 : loi Industrie Verte en France facilitant l'intégration obligatoire d'actifs non cotés (Private Equity / dette privée) dans certains plans d'épargne (PER, assurance-vie en gestion pilotée).",
      "Mises en garde de l'AMF et de l'ESMA sur les frais élevés, l'illiquidité et les conflits d'intérêts des fonds secondaires vendus aux investisseurs non professionnels.",
    ],
    mecanismesIds: [2, 22, 23, 30, 1],
    nomsLies: ['Ardian & BlackRock (Finance de l\'ombre & Finance passive)', 'BPI France (Banque Publique d\'Investissement)', 'Affaire des Hôpitaux & Cliniques en « Sale & Leaseback » / LBO'],
    conseilsEnquete: {
      journaliste:
        "Examiner l'âge moyen des participations dans les fonds financés par Bpifrance ou proposés en assurance-vie, et repérer les actifs revendus d'un fonds à un autre chez le même gérant.",
      police:
        "Surveiller les valorisations artificiellement gonflées lors des opérations de transfert vers un fonds de continuation et les défauts d'information aux souscripteurs.",
      parlementaire:
        "Auditer l'exposition réelle de l'épargne réglementée et de Bpifrance aux fonds secondaires afin d'empêcher que l'argent public ne serve de sortie de secours aux LBO surendettés.",
      citoyen:
        "Avant de placer son épargne retraite dans un fonds « non coté », il faut savoir que ces placements sont bloqués des années, chargés en frais et parfois utilisés pour racheter des entreprises déjà surendettées.",
    },
    questionsAudition: [
      "Comment éviter que l'épargne des particuliers (loi Industrie Verte) ne serve de liquidité de sortie à des fonds de LBO bloqués sur des actifs surévalués ?",
      "Quel est le montant exact investi par Bpifrance et la Caisse des Dépôts dans des fonds secondaires ou de continuation depuis 2022 ?",
      "Qui contrôle l'indépendance des valorisations lorsqu'un gérant vend une entreprise de son ancien fonds vers son nouveau fonds ?",
    ],
    sources: [
      { label: 'Légifrance — Loi n° 2023-973 du 23 octobre 2023 (Industrie Verte)', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000048242254' },
      { label: 'AMF — Études sur les fonds non cotés et frais de gestion', url: 'https://www.amf-france.org/' },
      { label: 'Haut Conseil de Stabilité Financière — Rapports publics', url: 'https://www.economie.gouv.fr/hcsf' },
    ],
    requeteApi: 'FRANCE INVEST',
  },
  {
    id: 'cabinets-conseil-ministeres',
    nom: 'Affaire des Cabinets de Conseil dans les Ministères',
    categorie: 'Détournements & Affaires',
    statut: 'Rapport officiel (Cour des comptes / Sénat / AN)',
    periode: '2018–2024',
    chiffreCle: '>1 Md€ en 2021 (doublement en 3 ans) — Rapport Sénat 2022',
    accroche:
      'Externalisation massive des politiques publiques vers des cabinets privés (McKinsey, Capgemini, Roland Berger, BCG, EY), sans évaluation ni transfert de compétences.',
    resume30s:
      "En mars 2022, la commission d'enquête du Sénat a révélé que les dépenses de conseil des ministères et opérateurs de l'État avaient dépassé le milliard d'euros en 2021 (en hausse de plus de 100 % depuis 2018). Des missions sensibles (logistique vaccinale, réformes éducatives ou fiscales, stratégie numérique) ont été confiées à des consultants privés parfois facturés plus de 1 500 € par jour, avec des risques de dépendance de l'administration et de conflits d'intérêts.",
    etapes: [
      {
        titre: 'Accords-cadres géants facilitant les commandes rapides',
        detail:
          "Des accords-cadres pilotés par la DITP ou l'UGAP permettent aux ministères de commander très vite des prestations de conseil à une poignée de grands cabinets internationaux.",
      },
      {
        titre: 'Facturations élevées et livrables parfois sommaires',
        detail:
          "La commission d'enquête du Sénat cite des exemples marquants (comme un rapport de 496 800 € sur l'évolution du métier d'enseignant) et dénonce l'absence de suivi centralisé des coûts.",
      },
      {
        titre: 'Porosité entre cabinets privés et haute administration',
        detail:
          "Des consultants travaillent au cœur des cellules de crise ministérielles tout en conseillant par ailleurs de grandes entreprises privées régulées par ces mêmes ministères.",
      },
      {
        titre: 'Circulaire de réduction et proposition de loi encadrant le conseil',
        detail:
          "Après le rapport du Sénat, le gouvernement s'engage par circulaire (2022) à réduire de 15 % les dépenses de conseil ; le Sénat adopte une proposition de loi pour imposer transparence, plafonnement et déclarations d'intérêts.",
      },
    ],
    faitsOfficiels: [
      "17 mars 2022 : rapport n° 578 du Sénat chiffrant les prestations de conseil de l'État et de ses opérateurs à plus d'un milliard d'euros en 2021 (dont 893,9 M€ pour les seuls ministères selon le périmètre élargi).",
      "19 janvier 2022 : circulaire du Premier ministre encadrant le recours aux prestations intellectuelles et exigeant un contrôle préalable de la DITP.",
      "Juillet 2023 : rapport de la Cour des comptes confirmant le défaut initial de pilotage budgétaire et l'insuffisance du transfert de compétences vers les agents publics.",
    ],
    mecanismesIds: [4, 15, 13, 10, 37],
    nomsLies: ['McKinsey France', 'Le Pantouflage Bercy ↔ Finance & la HATVP', 'Affaire du Fonds Marianne'],
    conseilsEnquete: {
      journaliste:
        "Demander systématiquement les rapports finaux (livrables PowerPoint/PDF) payés par les ministères grâce au droit d'accès CADA, car ce sont des documents administratifs communicables.",
      police:
        "Vérifier l'absence de fractionnement de commandes sous les seuils de mise en concurrence, de favoritisme dans les cahiers des charges ou de prestations fictives.",
      parlementaire:
        "Inscrire dans la loi l'obligation de publier chaque année en open data tous les contrats de conseil de l'État, leurs bénéficiaires, montants et déclarations d'intérêts des consultants.",
      citoyen:
        "Lorsque l'État sous-traite sa réflexion stratégique à des cabinets privés, il paie très cher tout en affaiblissant sa propre expertise publique.",
    },
    questionsAudition: [
      "Quels résultats chiffrés prouvent que les circulaires de 2022 ont durablement réduit le recours au conseil privé dans tous les opérateurs de l'État ?",
      "Les consultants intervenant auprès des ministères sont-ils soumis aux mêmes obligations de déclaration d'intérêts que les hauts fonctionnaires ?",
      "Pourquoi les livrables financés par le contribuable ne sont-ils pas publiés automatiquement sur data.gouv.fr ?",
    ],
    sources: [
      { label: 'Sénat — Commission d’enquête sur les cabinets de conseil (2022)', url: 'https://www.senat.fr/rap/r21-578-1/r21-578-1.html' },
      { label: 'Cour des comptes — Rapport sur le recours de l’État aux cabinets de conseil (2023)', url: 'https://www.ccomptes.fr/' },
      { label: 'BOAMP — Avis d’attribution des marchés publics de conseil', url: 'https://www.boamp.fr/' },
    ],
    requeteApi: 'CAPGEMINI',
  },
  {
    id: 'hopitaux-cliniques-sale-leaseback',
    nom: 'Affaire des Hôpitaux & Cliniques en « Sale & Leaseback » / LBO',
    categorie: 'Détournements & Affaires',
    statut: 'Rapport officiel (Cour des comptes / Sénat / AN)',
    periode: '2010–2025',
    chiffreCle: 'Financiarisation de la santé · Rapports Sénat 2024',
    accroche:
      'Rachat de cliniques, laboratoires et centres de soins financés par la Sécurité sociale par des fonds financiers, vente des murs et pression sur les marges.',
    resume30s:
      "Un rapport d'information du Sénat de septembre 2024 documente l'entrée rapide de fonds de Private Equity dans les cliniques privées, laboratoires de biologie médicale, centres d'imagerie (radiologie) et établissements médico-sociaux financés par l'Assurance maladie. Le schéma classique (LBO + cession des murs en « sale & leaseback ») permet aux investisseurs d'extraire rapidement du cash, mais alourdit durablement les loyers et la dette des structures de soins, au détriment des tarifs, des personnels et de l'accès aux soins.",
    etapes: [
      {
        titre: 'Ciblage d’activités solvables financées par la Sécurité sociale',
        detail:
          "Les fonds financiers recherchent des revenus stables garantis par l'Assurance maladie : laboratoires de biologie, centres de radiologie, cliniques chirurgicales et EHPAD.",
      },
      {
        titre: 'Rachat à crédit (LBO) et concentration de groupes',
        detail:
          "Le fonds rachète des dizaines de cliniques ou laboratoires en faisant porter une forte dette d'acquisition sur une holding, remboursée grâce aux flux de trésorerie générés par les actes médicaux.",
      },
      {
        titre: 'Vente des murs (« Sale & Leaseback »)',
        detail:
          "Pour récupérer rapidement de la trésorerie et verser des dividendes, la propriété immobilière des établissements est vendue à une foncière qui reloue aussitôt les bâtiments à la clinique à un loyer élevé et indexé.",
      },
      {
        titre: 'Alerte du Sénat (2024) sur la perte d’indépendance médicale',
        detail:
          "En septembre 2024, la commission des affaires sociales du Sénat alerte sur la financiarisation de l'offre de soins (contournement des règles de détention par les médecins via des actions de préférence) et appelle à un encadrement légal strict.",
      },
    ],
    faitsOfficiels: [
      "Septembre 2024 : rapport d'information du Sénat « Financiarisation de l'offre de soins : une OPA sur la santé ? » (Corinne Imbert, Bernard Jomier, Olivier Henno).",
      "2023 : rapport de l'IGAS sur la financiarisation des laboratoires de biologie médicale et de la radiologie, pointant des montages d'actions de préférence contournant le contrôle majoritaire des praticiens.",
      "Cour des comptes : rapports récurrents sur la soutenabilité des dépenses d'Assurance maladie et la rentabilité élevée de certains secteurs de soins financiarisés.",
    ],
    mecanismesIds: [29, 22, 25, 28, 30],
    nomsLies: ['Orpea (devenu Emeis)', 'Les « Fonds Secondaires / Voiture-Balai » du Private Equity', 'Ardian & BlackRock (Finance de l\'ombre & Finance passive)'],
    conseilsEnquete: {
      journaliste:
        "Vérifier au Registre National des Entreprises (RNE/INPI) les statuts des SELAS médicales pour repérer la dissociation entre droits de vote (médecins) et droits économiques (>90 % aux fonds financiers).",
      police:
        "Contrôler les conventions d'exercice illégal ou de perte d'indépendance professionnelle contraires au Code de la santé publique, ainsi que les frais de gestion remontés vers les holdings.",
      parlementaire:
        "Légiférer pour interdire la dissociation abusive entre droits de vote et droits financiers dans les sociétés d'exercice médical et encadrer strictement le sale & leaseback sur les établissements financés par la Sécurité sociale.",
      citoyen:
        "Quand un fonds financier rachète une clinique ou un laboratoire et vend ses murs, les cotisations de Sécurité sociale servent aussi à payer des loyers élevés et à rembourser la dette d'investisseurs.",
    },
    questionsAudition: [
      "Comment des fonds non médicaux parviennent-ils légalement à capter la quasi-totalité des bénéfices de laboratoires ou centres d'imagerie censés appartenir majoritairement aux médecins ?",
      "Quel est le surcoût annuel des loyers issus d'opérations de sale & leaseback supporté indirectement par l'Assurance maladie ?",
      "Quelles sanctions les Ordres professionnels et les ARS appliquent-ils lorsque l'indépendance médicale est compromise par des pactes d'actionnaires ?",
    ],
    sources: [
      { label: 'Sénat — Rapport sur la financiarisation de l’offre de soins (septembre 2024)', url: 'https://www.senat.fr/rap/r23-776/r23-776.html' },
      { label: 'IGAS — Rapports sur l’offre de soins et la biologie médicale', url: 'https://www.igas.gouv.fr/' },
      { label: 'Cour des comptes — Rapports sur la Sécurité sociale', url: 'https://www.ccomptes.fr/' },
    ],
    requeteApi: 'ELSAN',
  },
];
