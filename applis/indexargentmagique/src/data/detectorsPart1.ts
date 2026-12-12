import type { DetectorItem } from '../types';

export const DETECTORS_PART_1: DetectorItem[] = [
  // AXE 1 — Argent public, BPI & Marchés publics (1 à 10)
  {
    id: 1,
    axe: 1,
    axeLabel: 'Argent public, BPI & Marchés publics',
    titre: 'Radar BPI / FEI vers fonds privés',
    resumeSimple:
      "Repère les flux d'argent public (Bpifrance, Caisse des Dépôts, Fonds Européen d'Investissement) qui alimentent indirectement des fonds de capital-investissement privés sans transparence sur les bénéficiaires finaux.",
    signauxFaibles: [
      'Souscription publique annoncée comme « effet de levier » sans publication des frais de gestion facturés par le fonds privé.',
      'Recours au secret bancaire ou au secret des affaires pour refuser le détail des entreprises financées.',
      'Absence de mesure indépendante des emplois nets créés en France 3 à 5 ans après l’investissement.',
    ],
    sourcesOfficielles: 'Rapports Cour des comptes, rapports annuels Bpifrance, documents budgétaires (PLF), FEI.',
    questionsCles: [
      'Quel montant de frais de gestion et de carried interest a été versé aux gérants privés grâce aux engagements publics ?',
      'Quelles clauses contraignantes lient l’investissement public au maintien de l’activité industrielle sur le territoire ?',
    ],
    promptSpecialise:
      "Analyse l'exposition d'une entité ou d'un programme aux investissements publics transitant par Bpifrance ou le FEI vers des fonds privés, en distinguant faits vérifiés et zones d'opacité à documenter.",
  },
  {
    id: 2,
    axe: 1,
    axeLabel: 'Argent public, BPI & Marchés publics',
    titre: 'Alerte fonds secondaires / « voiture-balai » publique',
    resumeSimple:
      "Identifie les opérations où des capitaux publics ou l'épargne réglementée sont sollicités pour racheter des actifs privés invendables issus de LBO surendettés.",
    signauxFaibles: [
      'Création d’un fonds de continuation ou fonds secondaire après plus de 6 ans de détention sans acheteur naturel.',
      'Discours institutionnel appelant l’État ou l’épargne retraite à « apporter de la liquidité » au non-coté.',
      'Valorisation maintenue à un niveau élevé malgré la hausse des taux et la dégradation opérationnelle.',
    ],
    sourcesOfficielles: 'Rapports HCSF, FMI (Global Financial Stability Report), AMF, annexes Bpifrance et CDC.',
    questionsCles: [
      'Qui supporte réellement le risque de perte si la valorisation de reprise s’avère surestimée ?',
      'Une expertise indépendante a-t-elle validé le prix de transfert entre l’ancien fonds et le nouveau véhicule ?',
    ],
    promptSpecialise:
      "Recherche les indices de transfert d'actifs illiquides vers un fonds secondaire, un fonds de continuation ou un véhicule financé par de l'argent public ou l'épargne des particuliers.",
  },
  {
    id: 3,
    axe: 1,
    axeLabel: 'Argent public, BPI & Marchés publics',
    titre: 'Score de retour fiscal des aides publiques sans conditionnalité',
    resumeSimple:
      "Compare le montant des aides, subventions et crédits d'impôt (CIR, exonérations) perçus par un groupe avec ses impôts payés, ses emplois et ses dividendes.",
    signauxFaibles: [
      'Cumul de CIR, aides France 2030 et exonérations de cotisations dans un groupe qui ferme des sites en France.',
      'Absence de clause juridique de remboursement (clawback) en cas de délocalisation.',
      'Impôt sur les sociétés payé en France très inférieur au montant cumulé des aides publiques perçues.',
    ],
    sourcesOfficielles: 'Rapports du Sénat (2025), Cour des comptes, documents d’enregistrement universels (URD), data.gouv.fr.',
    questionsCles: [
      'Quel est le solde net entre toutes les aides publiques reçues et l’impôt sur les sociétés effectivement payé en France ?',
      'Existe-t-il une clause de remboursement automatique en cas de plan de licenciements ou de délocalisation ?',
    ],
    promptSpecialise:
      "Compare les aides publiques connues, exonérations et subventions d'une entreprise avec son emploi en France, ses dividendes et sa contribution fiscale réelle.",
  },
  {
    id: 4,
    axe: 1,
    axeLabel: 'Argent public, BPI & Marchés publics',
    titre: 'Détecteur de marchés publics « sur-mesure » (BOAMP / DECP)',
    resumeSimple:
      "Repère les appels d'offres publics dont les critères techniques, les délais courts ou les lots semblent taillés pour un seul prestataire déjà identifié.",
    signauxFaibles: [
      'Un seul candidat répond à un marché important ou les avenants augmentent fortement le montant initial.',
      'Délai de remise des offres anormalement court ou critères de référence ultra-spécifiques.',
      'Recours répété à des marchés sans publicité ni mise en concurrence sous prétexte d’urgence.',
    ],
    sourcesOfficielles: 'BOAMP (boamp.fr), Données Essentielles de la Commande Publique (DECP), Chambres régionales des comptes.',
    questionsCles: [
      'Combien d’entreprises ont retiré le dossier et combien ont déposé une offre recevable ?',
      'Des avenants postérieurs ont-ils modifié substantiellement le prix ou le périmètre du marché initial ?',
    ],
    promptSpecialise:
      "Examine les marchés publics attribués à cette entité au BOAMP pour identifier les signaux classiques de mise en concurrence restreinte ou d'avenants répétés.",
  },
  {
    id: 5,
    axe: 1,
    axeLabel: 'Argent public, BPI & Marchés publics',
    titre: 'Suivi des « licornes » subventionnées et fuite de brevets',
    resumeSimple:
      "Suit les start-up et entreprises innovantes financées par des aides publiques françaises qui transfèrent ensuite leur siège, leurs brevets ou leur capital hors d'Europe.",
    signauxFaibles: [
      'Création d’une maison mère au Delaware ou en Irlande peu après des subventions d’amorçage françaises.',
      'Cession de brevets issus de laboratoires publics (CNRS, Inserm, CEA) à un acquéreur extra-européen.',
      'Pertes financières persistantes en France pendant que la propriété intellectuelle est valorisée à l’étranger.',
    ],
    sourcesOfficielles: 'INPI (bases brevets), API Entreprises, bilans France 2030, rapports sur le contrôle IEF (Bercy).',
    questionsCles: [
      'Où sont juridiquement déposés et exploités les brevets financés par le CIR ou Bpifrance ?',
      'La procédure de contrôle des investissements étrangers en France (IEF) a-t-elle été déclenchée lors du rachat ?',
    ],
    promptSpecialise:
      "Évalue le risque de captation d'aides publiques à l'innovation suivie d'un transfert de propriété intellectuelle ou de siège social hors de France.",
  },
  {
    id: 6,
    axe: 1,
    axeLabel: 'Argent public, BPI & Marchés publics',
    titre: "Audit des Partenariats Public-Privé (PPP) et concessions d'infrastructures",
    resumeSimple:
      "Analyse les contrats longue durée (autoroutes, stades, hôpitaux, prisons, réseaux) où le privé obtient une rente garantie tandis que le public assume le risque final.",
    signauxFaibles: [
      'Clauses confidentielles empêchant les citoyens de connaître le taux de rentabilité interne (TRI) du concessionnaire.',
      'Prolongations de durée de concession accordées sans nouvelle mise en concurrence en échange de travaux.',
      'Loyers ou redevances indexés à la hausse pesant durablement sur le budget de l’État ou des collectivités.',
    ],
    sourcesOfficielles: 'Cour des comptes, Autorité de régulation des transports (ART), Autorité de la concurrence, Sénat.',
    questionsCles: [
      'Quel est l’écart entre la rentabilité prévue lors de la signature et la rentabilité réellement constatée ?',
      'Quelles pénalités s’appliquent réellement au concessionnaire si les travaux ou services promis ne sont pas livrés ?',
    ],
    promptSpecialise:
      "Décrypte l'équilibre risques/rendements d'une concession ou d'un PPP, ses clauses de révision tarifaire, de prolongation et son coût total pour les contribuables.",
  },
  {
    id: 7,
    axe: 1,
    axeLabel: 'Argent public, BPI & Marchés publics',
    titre: 'Traqueur de niches fiscales concentrées sur le 1 %',
    resumeSimple:
      "Documente les dépenses fiscales légales (pacte Dutreil, apport-cession 150-0 B ter, holdings de capitalisation) qui bénéficient majoritairement aux plus hauts patrimoines.",
    signauxFaibles: [
      'Coût budgétaire annuel de la niche fiscale en forte hausse et non plafonné.',
      'Écart important entre le taux marginal officiel et le taux effectif d’imposition des très hauts patrimoines.',
      'Absence d’évaluation indépendante prouvant l’impact promis sur l’investissement productif.',
    ],
    sourcesOfficielles: 'Tome II des Voies et Moyens (PLF), études IPP, Cour des comptes, rapports des commissions des finances.',
    questionsCles: [
      'Quelle part du coût total de cette niche fiscale bénéficie au 1 % ou au 0,1 % des contribuables les plus aisés ?',
      'Le dispositif est-il plafonné et évalué périodiquement par le Parlement ?',
    ],
    promptSpecialise:
      "Analyse l'impact budgétaire et redistributif des niches fiscales patrimoniales mobilisées par une personne ou un groupe, en distinguant optimisation légale et réformes débattues.",
  },
  {
    id: 8,
    axe: 1,
    axeLabel: 'Argent public, BPI & Marchés publics',
    titre: "Contrôle aides publiques d'urgence vs dividendes et rachats d'actions",
    resumeSimple:
      "Vérifie si une entreprise ayant bénéficié de soutien public (activité partielle, PGE, boucliers énergétiques, subventions) a simultanément distribué des dividendes massifs.",
    signauxFaibles: [
      'Distribution de dividendes exceptionnels ou rachats d’actions l’année même ou l’année suivant une aide publique.',
      'Annonce d’un plan de suppression d’emplois malgré des résultats consolidés records.',
      'Remontée de trésorerie vers une holding mère pour rémunérer les actionnaires plutôt que rembourser les aides.',
    ],
    sourcesOfficielles: 'Rapports financiers annuels, procès-verbaux d’assemblées générales, bilans DGFiP/Comité de suivi.',
    questionsCles: [
      'Quels montants d’aides publiques directes et indirectes ont été reçus sur les 3 derniers exercices par rapport aux dividendes versés ?',
      'Les engagements pris publiquement lors de l’octroi des aides ont-ils été formalisés par contrat contraignant ?',
    ],
    promptSpecialise:
      "Compare les soutiens publics reçus par une entreprise avec sa politique de distribution aux actionnaires (dividendes, rachats d'actions) et d'emploi.",
  },
  {
    id: 9,
    axe: 1,
    axeLabel: 'Argent public, BPI & Marchés publics',
    titre: 'Détecteur de fractionnement de commandes sous les seuils légaux',
    resumeSimple:
      "Repère le découpage artificiel d'un même besoin public en plusieurs petites factures ou marchés successifs pour rester sous les seuils d'appel d'offres obligatoire.",
    signauxFaibles: [
      'Multiples bons de commande attribués au même prestataire juste en dessous du seuil de publicité (ex. 40 000 € HT).',
      'Multiplication de prestations intitulées différemment mais portant sur le même projet au cours d’une même année.',
      'Absence de trace de mise en concurrence préalable dans les registres de l’acheteur public.',
    ],
    sourcesOfficielles: 'Code de la commande publique, rapports des Chambres régionales des comptes (CRC), demandes CADA sur bons de commande.',
    questionsCles: [
      'Quel est le cumul annuel des factures payées au même prestataire sur des objets similaires ?',
      'Pourquoi ces besoins prévisibles n’ont-ils pas fait l’objet d’un marché global avec mise en concurrence ?',
    ],
    promptSpecialise:
      "Vérifie les indices de saucissonnage ou de fractionnement de commandes publiques sous les seuils de publicité et de mise en concurrence.",
  },
  {
    id: 10,
    axe: 1,
    axeLabel: 'Argent public, BPI & Marchés publics',
    titre: 'Registre des alertes enterrées (Cour des comptes & Sénat)',
    resumeSimple:
      "Recense les recommandations graves déjà publiées par la Cour des comptes, l'IGAS, l'IGF ou les commissions d'enquête parlementaires mais restées sans suite concrète.",
    signauxFaibles: [
      'Mêmes dysfonctionnements pointés dans deux ou trois rapports successifs espacés de plusieurs années.',
      'Absence de publication du rapport de suivi sur la mise en œuvre des recommandations parlementaires.',
      'Création d’un nouveau comité ou d’une nouvelle circulaire sans réforme législative contraignante.',
    ],
    sourcesOfficielles: 'ccomptes.fr (suivi des recommandations), senat.fr, assemblee-nationale.fr, rapports IGF/IGAS/IGA.',
    questionsCles: [
      'Quelles recommandations formulées par la Cour des comptes ou le Sénat sur ce dossier ont été réellement appliquées ?',
      'Quel ministère ou opérateur bloque la mise en œuvre des contrôles demandés ?',
    ],
    promptSpecialise:
      "Recense les alertes institutionnelles déjà émises (Cour des comptes, Sénat, AN, inspections générales) sur ce sujet et mesure l'écart avec les réformes effectivement appliquées.",
  },

  // AXE 2 — Anti-silos, Conflits d'intérêts & Pantouflage (11 à 20)
  {
    id: 11,
    axe: 2,
    axeLabel: "Anti-silos, Conflits d'intérêts & Pantouflage",
    titre: 'Graphe anti-silos (personnes × sociétés × mandats)',
    resumeSimple:
      "Relie dans une même vue visuelle les personnes, holdings, filiales, médias et institutions publiques pour révéler des connexions invisibles lorsqu'on regarde chaque registre séparément.",
    signauxFaibles: [
      'Même dirigeant ou administrateur présent simultanément dans un organisme public, une banque et un bénéficiaire.',
      'Adresses de domiciliation partagées entre plusieurs sociétés écrans ou associations subventionnées.',
      'Succession rapide de mandats croisés entre entreprises concurrentes ou partenaires publics.',
    ],
    sourcesOfficielles: 'API Recherche d’Entreprises, RNE/INPI, HATVP, Journal officiel (JORF), RNA.',
    questionsCles: [
      'Quels liens capitalistiques, associatifs ou de gouvernance relient les décideurs publics aux bénéficiaires privés ?',
      'Quels intermédiaires communs apparaissent dans plusieurs dossiers distincts ?',
    ],
    promptSpecialise:
      "Cartographie les liens directs et indirects entre personnes, sociétés, mandats publics et organismes pour briser les silos d'information.",
  },
  {
    id: 12,
    axe: 2,
    axeLabel: "Anti-silos, Conflits d'intérêts & Pantouflage",
    titre: 'Radar du pantouflage (Bercy vers fonds privés et banques d’affaires)',
    resumeSimple:
      "Suit les départs de hauts fonctionnaires, conseillers ministériels ou régulateurs vers des banques, fonds d'investissement ou groupes privés qu'ils régulaient ou côtoyaient.",
    signauxFaibles: [
      'Embauche dans une banque d’affaires ou un fonds peu après avoir supervisé une privatisation, une loi fiscale ou un plan d’aides.',
      'Allers-retours répétés entre secteur financier privé et cabinets ministériels (« rétro-pantouflage »).',
      'Absence de publication transparente des délibérations de compatibilité pour des postes influents.',
    ],
    sourcesOfficielles: 'HATVP (avis de reconversion), Journal officiel (nominations en cabinet), LinkedIn / rapports annuels.',
    questionsCles: [
      'La personne a-t-elle participé à la surveillance, la régulation ou l’attribution de contrats concernant son nouvel employeur au cours des 3 dernières années ?',
      'Quelles réserves déontologiques ont été posées par la HATVP et qui vérifie leur respect ?',
    ],
    promptSpecialise:
      "Analyse les parcours public-privé (pantouflage et rétro-pantouflage) et vérifie les risques de conflit d'intérêts au regard de l'article 432-13 du Code pénal.",
  },
  {
    id: 13,
    axe: 2,
    axeLabel: "Anti-silos, Conflits d'intérêts & Pantouflage",
    titre: 'Vérificateur des réserves HATVP',
    resumeSimple:
      "Contrôle si les interdictions temporaires de démarchage (réserves) prononcées par la Haute Autorité pour la transparence de la vie publique sont respectées dans les faits.",
    signauxFaibles: [
      'Présence d’un ancien membre de cabinet dans des réunions de lobbying avec son ancien ministère avant la fin des 3 ans.',
      'Inscription de l’employeur au répertoire des représentants d’intérêts sur des textes portés par l’ancien service du pantoufleur.',
      'Absence de déport formel lors du retour d’un cadre privé dans une administration publique.',
    ],
    sourcesOfficielles: 'hatvp.fr (répertoire des représentants d’intérêts, délibérations publiées, décrets de déport au JORF).',
    questionsCles: [
      'Un décret de déport a-t-il été publié au Journal officiel lorsque cette personne a pris des fonctions publiques ?',
      'Des contacts ont-ils eu lieu avec l’ancienne administration malgré les réserves de la HATVP ?',
    ],
    promptSpecialise:
      "Vérifie l'existence et le respect potentiel des réserves HATVP et décrets de déport applicables aux acteurs identifiés.",
  },
  {
    id: 14,
    axe: 2,
    axeLabel: "Anti-silos, Conflits d'intérêts & Pantouflage",
    titre: 'Détecteur de liens familiaux et capitalistiques croisés',
    resumeSimple:
      "Repère les conflits d'intérêts indirects passant par des proches familiaux, des SCI conjointes ou des sociétés co-détenues entre décideurs publics et prestataires.",
    signauxFaibles: [
      'Création d’une SCI ou d’une société de conseil associant un élu ou haut fonctionnaire et un prestataire public.',
      'Attribution de subventions ou marchés à une structure dirigée par un conjoint ou un proche.',
      'Omission d’une participation indirecte dans la déclaration d’intérêts publique.',
    ],
    sourcesOfficielles: 'Déclarations d’intérêts HATVP, RNE/INPI (statuts et associés), BODACC, annonces légales.',
    questionsCles: [
      'Le décideur s’est-il formellement déporté de tout vote ou signature impliquant une structure liée à un proche ?',
      'Les participations indirectes via SCI ou holdings familiales figurent-elles dans les déclarations d’intérêts ?',
    ],
    promptSpecialise:
      "Identifie les vérifications factuelles à mener sur d'éventuels liens familiaux, patrimoniaux ou capitalistiques croisés (sans aucune supposition non prouvée).",
  },
  {
    id: 15,
    axe: 2,
    axeLabel: "Anti-silos, Conflits d'intérêts & Pantouflage",
    titre: 'Cartographie des doubles casquettes, cabinets de conseil et « ménages »',
    resumeSimple:
      "Met en lumière le cumul entre missions publiques, prestations rémunérées privées, conférences (« ménages ») et interventions de consultants travaillant pour l'État et ses régulés.",
    signauxFaibles: [
      'Un cabinet conseille simultanément un ministère sur une réforme et les grands groupes privés concernés par cette réforme.',
      'Activité parallèle de conseil ou conférences rémunérées non clairement distinguée d’un mandat public.',
      'Consultants externes intégrés à des cellules de décision ministérielles sans statut d’agent public.',
    ],
    sourcesOfficielles: 'Rapport du Sénat sur les cabinets de conseil (2022), déclarations d’intérêts HATVP, BOAMP.',
    questionsCles: [
      'Quelles murailles de Chine vérifiables empêchent un cabinet de conseil de réutiliser pour ses clients privés des informations obtenues au ministère ?',
      'Les rémunérations annexes et missions de conseil parallèles ont-elles été intégralement déclarées ?',
    ],
    promptSpecialise:
      "Analyse les risques de doubles casquettes, de conseil simultané public/privé et d'activités rémunérées parallèles.",
  },
  {
    id: 16,
    axe: 2,
    axeLabel: "Anti-silos, Conflits d'intérêts & Pantouflage",
    titre: "Détecteur d'amendements copiés-collés de lobbys",
    resumeSimple:
      "Compare des amendements parlementaires ou projets réglementaires avec des notes de fédérations professionnelles ou de lobbys pour repérer les formulations identiques.",
    signauxFaibles: [
      'Phrases techniques identiques dans plusieurs amendements déposés simultanément et dans une note sectorielle.',
      'Introduction tardive d’un cavalier législatif créant une exemption fiscale sur mesure pour une niche précise.',
      'Forte activité de lobbying déclarée sur la HATVP juste avant l’examen en commission.',
    ],
    sourcesOfficielles: 'Base des amendements (assemblee-nationale.fr, senat.fr), répertoire HATVP des lobbys, comparateur anti-lobby local.',
    questionsCles: [
      'Quelles organisations professionnelles ont rencontré le rapporteur ou les auteurs de l’amendement avant son dépôt ?',
      'Quel chiffrage indépendant du coût budgétaire de cet amendement a été fourni aux parlementaires ?',
    ],
    promptSpecialise:
      "Compare la formulation d'un texte public ou d'un amendement avec les positions connues des représentants d'intérêts pour identifier les points à vérifier.",
  },
  {
    id: 17,
    axe: 2,
    axeLabel: "Anti-silos, Conflits d'intérêts & Pantouflage",
    titre: "Radar diplomatie d'affaires, concessions étrangères et sanctions",
    resumeSimple:
      "Suit les contrats stratégiques à l'étranger (ports, énergie, défense, matières premières) impliquant des intermédiaires privés, des régimes autoritaires ou des risques de corruption.",
    signauxFaibles: [
      'Recours à des agents commerciaux rémunérés au pourcentage via des sociétés écrans dans des pays tiers.',
      'Juxtaposition de prestations de communication politique et d’attribution de concessions d’infrastructures.',
      'Enquêtes ou sanctions ouvertes par des autorités étrangères (DOJ, SFO, Banque mondiale) sur les mêmes contrats.',
    ],
    sourcesOfficielles: 'AFA (CJIP), DOJ (FCPA), SFO, liste d’exclusion de la Banque mondiale, OpenSanctions.',
    questionsCles: [
      'Quelles vérifications anti-corruption (due diligence) ont été menées sur les intermédiaires locaux avant signature ?',
      'Des garanties publiques françaises (assurance export) ont-elles couvert le contrat concerné ?',
    ],
    promptSpecialise:
      "Examine les risques liés aux contrats internationaux, intermédiaires commerciaux, concessions étrangères et éventuelles sanctions internationales.",
  },
  {
    id: 18,
    axe: 2,
    axeLabel: "Anti-silos, Conflits d'intérêts & Pantouflage",
    titre: "Suivi des fondations, think tanks et mécénats d'influence défiscalisés",
    resumeSimple:
      "Analyse le financement de think tanks, chaires universitaires et fondations d'entreprise qui façonnent le débat public tout en bénéficiant de réductions d'impôts de 60 % à 66 %.",
    signauxFaibles: [
      'Think tank se présentant comme « indépendant » mais financé majoritairement par quelques grands groupes ou fonds.',
      'Publication d’études orientées juste avant un vote budgétaire sans mention claire des financeurs.',
      'Défiscalisation du mécénat d’entreprise (article 238 bis du CGI) utilisée pour des opérations de prestige ou d’influence.',
    ],
    sourcesOfficielles: 'Journal officiel des associations et fondations, HATVP, rapports Cour des comptes sur le mécénat.',
    questionsCles: [
      'Qui finance majoritairement ce think tank ou cette fondation et quel montant de réduction fiscale cela coûte-t-il à l’État ?',
      'Les auteurs des rapports publiés déclarent-ils leurs liens financiers avec les secteurs étudiés ?',
    ],
    promptSpecialise:
      "Vérifie la gouvernance, les financements privés et le coût fiscal (mécénat) des fondations, associations ou think tanks impliqués dans le dossier.",
  },
  {
    id: 19,
    axe: 2,
    axeLabel: "Anti-silos, Conflits d'intérêts & Pantouflage",
    titre: 'Détecteur de « culbutes » sur cessions d’actifs stratégiques',
    resumeSimple:
      "Repère les ventes d'actifs publics (infrastructures, immobilier d'État, participations industrielles) revendus peu après avec une forte plus-value par l'acquéreur privé.",
    signauxFaibles: [
      'Écart important entre le prix de cession par l’État et la revalorisation ou revente dans les 3 à 5 ans.',
      'Recours à des banques conseils ayant des liens antérieurs avec l’acheteur potentiel.',
      'Clause de confidentialité empêchant l’accès public à la méthode d’évaluation retenue.',
    ],
    sourcesOfficielles: 'Rapports de la Cour des comptes, Commission des participations et des transferts (CPT), Agence des participations de l’État (APE).',
    questionsCles: [
      'Sur quelles hypothèses de taux et de trafic ou revenus le prix de vente public a-t-il été calculé ?',
      'Une clause de retour à meilleure fortune (partage de plus-value en cas de revente rapide) avait-elle été prévue ?',
    ],
    promptSpecialise:
      "Évalue les conditions d'évaluation, de cession et de valorisation ultérieure d'un actif public ou stratégique.",
  },
  {
    id: 20,
    axe: 2,
    axeLabel: "Anti-silos, Conflits d'intérêts & Pantouflage",
    titre: 'Frise « Décision publique ↔ Mouvement privé » (fenêtre 90 jours)',
    resumeSimple:
      "Met côte à côte sur une chronologie les décisions publiques (lois, décrets, marchés, subventions) et les mouvements privés (nominations, cessions, créations de holdings) séparés de moins de 90 jours.",
    signauxFaibles: [
      'Nomination dans un groupe privé moins de 90 jours après un vote, un décret ou l’attribution d’un marché favorable.',
      'Création d’une société ou holding quelques semaines avant le lancement d’un appel à projets public.',
      'Changement de statuts ou cession de titres juste avant la publication d’une décision administrative.',
    ],
    sourcesOfficielles: 'JORF / Légifrance, BODACC, BOAMP, HATVP, onglet Carnet & Frise 90 jours de cette application.',
    questionsCles: [
      'Quelles étapes préparatoires ont précédé la décision publique dans les 90 jours antérieurs au mouvement privé ?',
      'La coïncidence chronologique s’explique-t-elle par un calendrier indépendant vérifiable ou par un lien direct ?',
    ],
    promptSpecialise:
      "Identifie les dates clés publiques et privées à placer sur une frise chronologique (fenêtre 90 jours) en rappelant qu'une coïncidence de dates est une piste à documenter, pas une preuve en soi.",
  },

  // AXE 3 — Finance de l'ombre, LBO & Souveraineté (21 à 25)
  {
    id: 21,
    axe: 3,
    axeLabel: "Finance de l'ombre, LBO & Souveraineté",
    titre: 'Traducteur anti-jargon financier',
    resumeSimple:
      "Convertit les termes techniques opaques (LBO, carried interest, sale & leaseback, delisting, QE, RBE) en français courant compréhensible par tout citoyen.",
    signauxFaibles: [
      'Utilisation d’anglicismes techniques pour masquer une opération simple (ex. endetter l’entreprise pour payer son propre rachat).',
      'Communiqués de presse mettant en avant des indicateurs ajustés (« EBITDA ajusté ») plutôt que le résultat net réel.',
      'Complexité contractuelle décourageant le contrôle des élus, des salariés et du public.',
    ],
    sourcesOfficielles: 'Glossaire anti-jargon intégré (20 fiches), guides pédagogiques AMF et Cour des comptes.',
    questionsCles: [
      'Comment résumer ce montage financier en 3 phrases compréhensibles par un salarié ou un contribuable ?',
      'Qui apporte vraiment l’argent, qui porte la dette et qui encaisse les frais ou dividendes ?',
    ],
    promptSpecialise:
      "Traduis l'ensemble des termes financiers et juridiques du dossier en français clair, concret et accessible au grand public sans aucune perte de rigueur.",
  },
  {
    id: 22,
    axe: 3,
    axeLabel: "Finance de l'ombre, LBO & Souveraineté",
    titre: 'Alerte « LBO prédateur » (dette vs dividendes vs emploi)',
    resumeSimple:
      "Repère les rachats par effet de levier (LBO) où l'entreprise rachetée porte une dette excessive utilisée pour verser des dividendes rapides au fonds (dividend recap), mettant en danger l'emploi.",
    signauxFaibles: [
      'Ratio dette nette / EBITDA très élevé (> 5x ou 6x) peu après le rachat par un fonds.',
      'Recours à une « recapitalisation de dividende » (s’endetter encore plus uniquement pour payer le fonds actionnaire).',
      'Enchaînement de 3 ou 4 LBO successifs (LBO secondaire, tertiaire) avec compression des investissements et effectifs.',
    ],
    sourcesOfficielles: 'Comptes consolidés déposés au RNE/INPI, communiqués d’agences de notation, expertises CSE.',
    questionsCles: [
      'Quelle part des flux de trésorerie de l’entreprise sert à rembourser la dette d’acquisition de la holding plutôt qu’à investir ?',
      'Le fonds s’est-il versé un dividende exceptionnel financé par un nouvel emprunt ?',
    ],
    promptSpecialise:
      "Analyse la soutenabilité d'un montage LBO : poids de la dette d'acquisition, remontées de dividendes vers la holding et conséquences sur l'emploi et l'investissement.",
  },
  {
    id: 23,
    axe: 3,
    axeLabel: "Finance de l'ombre, LBO & Souveraineté",
    titre: 'Thermomètre de la dette privée illiquide (> 6 ans / fonds de continuation)',
    resumeSimple:
      "Surveille les entreprises détenues depuis plus de 6 ans par des fonds de capital-investissement qui peinent à refinancer leur dette à taux élevé ou à trouver un acheteur.",
    signauxFaibles: [
      'Durée de détention dépassant largement l’horizon habituel de 4 à 5 ans sans sortie réussie.',
      'Recours à de la dette PIK (intérêts payés en nouvelle dette faute de trésorerie suffisante).',
      'Restructuration amiable confidentielle (mandat ad hoc, conciliation) suivie d’un transfert vers un fonds de continuation.',
    ],
    sourcesOfficielles: 'Rapports HCSF, BCE, FMI, décisions publiques de sauvegarde ou redressement judiciaire (BODACC).',
    questionsCles: [
      'À quelle échéance arrive le « mur de dette » de la holding et à quel taux devra-t-elle se refinancer ?',
      'L’entreprise utilise-t-elle des emprunts à intérêts capitalisés (PIK) masquant une tension de trésorerie ?',
    ],
    promptSpecialise:
      "Évalue les risques de refinancement, d'illiquidité et de mur de dette liés au Private Equity et à la dette privée.",
  },
  {
    id: 24,
    axe: 3,
    axeLabel: "Finance de l'ombre, LBO & Souveraineté",
    titre: "Radiographie de l'actionnariat réel CAC 40 / SBF 120 (finance passive)",
    resumeSimple:
      "Identifie qui détient réellement le capital et les droits de vote des grandes entreprises françaises, notamment les gestionnaires d'actifs américains (BlackRock, Vanguard, State Street).",
    signauxFaibles: [
      'Franchissements répétés du seuil de 5 % par les grands gestionnaires indiciels américains.',
      'Taux de distribution de dividendes et rachats d’actions en forte hausse par rapport aux investissements industriels.',
      'Alignement ou votes clés en assemblée générale sur les rémunérations dirigeantes et la stratégie climatique.',
    ],
    sourcesOfficielles: 'Base BDIF de l’AMF (franchissements de seuils), Documents d’Enregistrement Universels (URD), rapports de vote AG.',
    questionsCles: [
      'Quelle part du capital du groupe est détenue par des investisseurs institutionnels extra-européens ?',
      'Comment les principaux actionnaires institutionnels ont-ils voté sur les résolutions salariales, climatiques et de dividendes ?',
    ],
    promptSpecialise:
      "Analyse la structure actionnariale réelle (finance passive, fonds souverains, flottant) et son influence sur la gouvernance d'une grande entreprise.",
  },
  {
    id: 25,
    axe: 3,
    axeLabel: "Finance de l'ombre, LBO & Souveraineté",
    titre: 'Détecteur de cascades de holdings et bénéficiaires effectifs (RBE)',
    resumeSimple:
      "Remonte les empilements de sociétés mères (SAS, holdings animatrices, structures au Luxembourg, Belgique ou Delaware) pour identifier la personne physique qui contrôle vraiment au bout de la chaîne.",
    signauxFaibles: [
      'Direction d’une société assurée par une autre société (personne morale dirigeante) elle-même détenue par une holding étrangère.',
      'Empilement de plus de 3 niveaux de holdings sans salarié ni activité opérationnelle distincte.',
      'Bénéficiaire effectif introuvable, fractionné sous le seuil de 25 % ou déclaré uniquement comme « représentant légal ».',
    ],
    sourcesOfficielles: 'API Recherche d’Entreprises (bouton Remonter la cascade), RNE / INPI (Registre des Bénéficiaires Effectifs), registres étrangers (LBR Luxembourg, Moniteur belge).',
    questionsCles: [
      'Qui est la personne physique bénéficiaire effective ultime au sommet de la cascade de holdings ?',
      'Quelle est la justification économique réelle de chaque niveau intermédiaire de la chaîne de détention ?',
    ],
    promptSpecialise:
      "Décompose la cascade de holdings et indique les étapes précises pour remonter jusqu'aux bénéficiaires effectifs (RBE) à partir des dirigeants personnes morales.",
  },
];
