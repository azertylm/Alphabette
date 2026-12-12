import type { CaseItem } from '../types';

export const CASES_PART_1: CaseItem[] = [
  {
    id: 'vincent-bollore',
    nom: 'Vincent Bolloré',
    categorie: 'Personnes',
    statut: "Procès ou enquête en cours (présomption d'innocence)",
    periode: '2009–2026',
    chiffreCle: '12 M€ (CJIP groupe 2021) · 5,7 Md€ (cession Afrique)',
    accroche:
      'CJIP du groupe sur les concessions portuaires au Togo, procès personnel ouvert le 7 décembre 2026 (jugement non rendu) et constitution d’un pôle médiatique majeur.',
    resume30s:
      "Le groupe Bolloré a conclu en 2021 une convention judiciaire d'intérêt public (12 M€) pour clore les poursuites visant la personne morale au Togo, sans reconnaissance de culpabilité. À titre personnel, Vincent Bolloré est jugé depuis le 7 décembre 2026 par le tribunal correctionnel de Paris ; aucun jugement n'a été rendu et il est présumé innocent. Par ailleurs, le groupe a cédé ses activités logistiques africaines à MSC pour 5,7 Md€ et renforcé son influence dans les médias français.",
    etapes: [
      {
        titre: 'Concessions portuaires et prestations de communication',
        detail:
          "Les enquêteurs du PNF ont examiné les conditions d'obtention de concessions portuaires en Afrique de l'Ouest (Lomé au Togo, Conakry en Guinée) et la facturation de campagnes de communication politique par la filiale Havas.",
      },
      {
        titre: 'Justice négociée (CJIP) pour la société mère en 2021',
        detail:
          "En février 2021, Bolloré SE signe une CJIP validée par le tribunal judiciaire de Paris : paiement d'une amende d'intérêt public de 12 M€, sans déclaration de culpabilité et sans inscription au casier judiciaire de l'entreprise.",
      },
      {
        titre: 'Refus de CRPC et renvoi de la personne physique',
        detail:
          "Le juge refuse l'homologation de la procédure de plaider-coupable (CRPC) concernant Vincent Bolloré personnellement, estimant nécessaire un procès public. Il demeure présumé innocent en l'absence de condamnation définitive.",
      },
      {
        titre: 'Renvoi (mars 2026) puis procès (décembre 2026)',
        detail:
          "En mars 2026, les juges d'instruction ont renvoyé Vincent Bolloré en procès. L'audience s'est ouverte le 7 décembre 2026 devant le tribunal correctionnel de Paris (prévue jusqu'au 17 décembre) pour corruption d'agent public étranger (Togo) et complicité d'abus de confiance (Togo et Guinée), pour des faits de 2009 à 2011. Jugement non rendu : présomption d'innocence.",
      },
      {
        titre: 'Cession logistique africaine et redéploiement médiatique',
        detail:
          "En 2022, le groupe cède Bolloré Africa Logistics à MSC pour 5,7 Md€ et concentre son poids stratégique sur Vivendi, Canal+, CNews, Europe 1, le JDD et Prisma Media.",
      },
    ],
    faitsOfficiels: [
      "26 février 2021 : validation par le tribunal judiciaire de Paris de la CJIP entre le PNF et Bolloré SE (amende de 12 M€, publiée sur le site de l'AFA).",
      "26 février 2021 : refus d'homologation de la CRPC pour Vincent Bolloré, entraînant la poursuite de l'instruction.",
      "7 décembre 2026 : ouverture de son procès devant le tribunal correctionnel de Paris ; jugement non rendu (présomption d'innocence).",
      "Décembre 2022 : finalisation de la cession de Bolloré Africa Logistics à MSC pour une valeur d'entreprise de 5,7 milliards d'euros.",
      "2022–2024 : auditions au Sénat et à l'Assemblée nationale sur la concentration des médias en France.",
    ],
    mecanismesIds: [17, 31, 33, 35, 38],
    nomsLies: ['Le Parquet National Financier — La Justice Négociée (CJIP / CRPC)', 'Airbus', 'Société Générale'],
    conseilsEnquete: {
      journaliste:
        "Recouper les rapports annuels de Vivendi/Bolloré SE, la CJIP publiée par l'AFA et les auditions parlementaires sur l'indépendance des rédactions et les procédures-bâillons.",
      police:
        "Analyser la chaîne de facturation entre filiales de conseil en communication, holdings intermédiaires et bénéficiaires de concessions d'infrastructures à l'étranger.",
      parlementaire:
        "Évaluer l'effectivité de la loi de 1986 sur le pluralisme des médias et le contrôle parlementaire sur les accords de justice négociée (CJIP).",
      citoyen:
        "Comprendre comment une amende négociée évite un procès public à une multinationale, et pourquoi l'indépendance des médias compte pour enquêter sur les pouvoirs économiques.",
    },
    questionsAudition: [
      "Quels critères ont conduit à dissocier la résolution négociée de la personne morale (CJIP) de la poursuite des dirigeants personnes physiques ?",
      "Comment les filiales de communication d'un groupe industriel garantissent-elles l'étanchéité entre prestations politiques et attribution de concessions ?",
      "Quelles garanties éditoriales protègent les journalistes d'un groupe lorsqu'ils enquêtent sur les intérêts industriels de leur actionnaire ?",
      "Quel suivi des programmes de conformité anti-corruption l'AFA publie-t-elle après la signature d'une CJIP ?",
    ],
    sources: [
      { label: 'Public Sénat — Ouverture du procès de Vincent Bolloré (décembre 2026)', url: 'https://www.publicsenat.fr/actualites/societe/affaires-africaines-tout-savoir-sur-louverture-du-proces-de-vincent-bollore' },
      { label: 'AFA — Registre officiel des CJIP publiées', url: 'https://www.agence-francaise-anticorruption.gouv.fr/fr/les-conventions-judiciaires-dinteret-public' },
      { label: 'Portail du Sénat — rechercher : Commission d’enquête sur la concentration des médias', url: 'https://www.senat.fr/travaux-parlementaires/commissions/commissions-denquete.html' },
      { label: 'Annuaire des Entreprises — Bolloré SE', url: 'https://annuaire-entreprises.data.gouv.fr/rechercher?terme=BOLLORE' },
    ],
    requeteApi: 'BOLLORE SE',
  },
  {
    id: 'jerome-cahuzac',
    nom: 'Jérôme Cahuzac',
    categorie: 'Personnes',
    statut: 'Condamnation définitive',
    periode: '1992–2018',
    chiffreCle: '~600 000 € dissimulés · 4 ans de prison (dont 2 avec sursis)',
    accroche:
      'Ancien ministre délégué au Budget condamné définitivement pour fraude fiscale et blanchiment après avoir dissimulé un compte en Suisse puis à Singapour.',
    resume30s:
      "Chargé de la lutte contre la fraude fiscale comme ministre du Budget en 2012, Jérôme Cahuzac détenait depuis 1992 un compte bancaire non déclaré en Suisse, transféré ensuite à Singapour via une société panaméenne. Après avoir nié devant l'Assemblée nationale, il a été condamné définitivement en appel en 2018 à quatre ans de prison dont deux avec sursis, 300 000 € d'amende et cinq ans d'inéligibilité.",
    etapes: [
      {
        titre: 'Ouverture d’un compte caché en Suisse (1992)',
        detail:
          "Un compte non déclaré est ouvert chez UBS à Genève pour loger des revenus issus notamment de son activité de conseil et de chirurgie capillaire.",
      },
      {
        titre: 'Déplacement vers Singapour via le Panama (2009)',
        detail:
          "Face à la pression internationale sur le secret bancaire suisse, les fonds (~600 000 €) sont transférés vers la banque Reyl à Singapour derrière une société écran enregistrée au Panama.",
      },
      {
        titre: 'Dénégation officielle devant la représentation nationale',
        detail:
          "Devenu ministre du Budget en 2012, il nie « les yeux dans les yeux » devant l'Assemblée nationale suite aux révélations de Mediapart, avant d'avouer en avril 2013 après l'ouverture d'une information judiciaire.",
      },
      {
        titre: 'Condamnation définitive et création de la HATVP et du PNF',
        detail:
          "Condamné définitivement en mai 2018 par la cour d'appel de Paris. Le scandale déclenche les lois de transparence de 2013 créant la HATVP et le Parquet National Financier.",
      },
    ],
    faitsOfficiels: [
      "15 mai 2018 : arrêt de la cour d'appel de Paris condamnant Jérôme Cahuzac à 4 ans d'emprisonnement (dont 2 avec sursis), 300 000 € d'amende et 5 ans d'inéligibilité (peine devenue définitive, sans pourvoi en cassation).",
      "Octobre 2013 : promulgation des lois relatives à la transparence de la vie publique créant la Haute Autorité pour la transparence de la vie publique (HATVP).",
      "Décembre 2013 : création du Parquet National Financier (PNF) pour traiter la grande délinquance économique et fiscale.",
    ],
    mecanismesIds: [11, 25, 31, 40],
    nomsLies: ['UBS (Suisse / France)', 'Patrick Balkany', 'Le Parquet National Financier — La Justice Négociée (CJIP / CRPC)'],
    conseilsEnquete: {
      journaliste:
        "Vérifier systématiquement les déclarations de patrimoine et d'intérêts publiées par la HATVP et les incohérences de train de vie ou de prestations de conseil antérieures.",
      police:
        "Croiser les demandes d'entraide pénale internationale (Suisse, Singapour, Panama) avec les flux d'honoraires de sociétés de conseil et les mouvements d'espèces.",
      parlementaire:
        "Contrôler les moyens humains et budgétaires alloués à la HATVP et à la Direction nationale d'enquêtes fiscales (DNEF) pour vérifier les patrimoines des responsables publics.",
      citoyen:
        "Cette affaire montre que la presse indépendante et des institutions de contrôle (HATVP, PNF) sont indispensables pour empêcher l'impunité au sommet de l'État.",
    },
    questionsAudition: [
      "Comment les banques privées accompagnant le transfert d'avoirs vers des sociétés écrans panaméennes sont-elles sanctionnées ?",
      "Les vérifications fiscales préalables à la nomination d'un ministre couvrent-elles les structures offshore détenues via des tiers ?",
      "Quels délais moyens séparent aujourd'hui une demande d'entraide bancaire internationale de sa réponse effective ?",
    ],
    sources: [
      { label: 'Légifrance — Loi du 11 octobre 2013 sur la transparence de la vie publique', url: 'https://www.legifrance.gouv.fr/loda/id/JORFTEXT000028056315' },
      { label: 'HATVP — Missions et déclarations publiques', url: 'https://www.hatvp.fr/' },
      { label: 'Assemblée nationale — Commission d’enquête Cahuzac (2013)', url: 'https://www.assemblee-nationale.fr/14/rap-enq/r1425.asp' },
    ],
    requeteApi: 'CAHUZAC',
  },
  {
    id: 'patrick-balkany',
    nom: 'Patrick Balkany',
    categorie: 'Personnes',
    statut: 'Condamnation définitive',
    periode: '2007–2023',
    chiffreCle: '13 M€ d’avoirs dissimulés retenus · Condamnation définitive',
    accroche:
      'Ancien maire de Levallois-Perret condamné définitivement pour fraude fiscale et blanchiment aggravé via un réseau de sociétés offshore.',
    resume30s:
      "La justice française a établi que Patrick et Isabelle Balkany avaient dissimulé pendant des années un patrimoine immobilier important (villas à Saint-Martin et à Marrakech, moulin de Giverny) derrière des sociétés écrans au Panama, au Liechtenstein et aux Antilles néerlandaises. Après plusieurs appels et pourvois en cassation, les condamnations pour fraude fiscale et blanchiment aggravé sont devenues définitives, avec confiscation de biens et inéligibilité.",
    etapes: [
      {
        titre: 'Empilement de sociétés offshore dans trois juridictions',
        detail:
          "L'acquisition de propriétés de luxe (villa Pamplemousse à Saint-Martin, riad Dar Gyucy à Marrakech) est dissimulée derrière des structures au Panama, au Liechtenstein et aux Antilles néerlandaises.",
      },
      {
        titre: 'Contournement de l’ISF et de l’impôt sur le revenu',
        detail:
          "Les actifs réels et revenus associés ne figurent pas dans les déclarations fiscales françaises pendant plusieurs années, soustrayant des millions d'euros à l'impôt.",
      },
      {
        titre: 'Enquête PNF et entraide judiciaire internationale',
        detail:
          "Grâce à des témoignages, perquisitions et commissions rogatoires internationales, les magistrats remontent jusqu'aux bénéficiaires économiques effectifs des sociétés écrans.",
      },
      {
        titre: 'Condamnations définitives et confiscations',
        detail:
          "Condamnation définitive pour fraude fiscale (2020) puis blanchiment aggravé (peine fixée définitivement en appel en 2023 : 4 ans et demi de prison, 100 000 € d'amende, 10 ans d'inéligibilité et confiscations).",
      },
    ],
    faitsOfficiels: [
      "4 mars 2020 : cour d'appel de Paris confirme la culpabilité pour fraude fiscale (3 ans de prison dont 1 an ferme) ; pourvoi rejeté par la Cour de cassation en juin 2021.",
      "27 mai 2020 : cour d'appel de Paris condamne pour blanchiment aggravé de fraude fiscale ; après cassation partielle sur la peine, la cour d'appel fixe en janvier 2023 la peine à 4 ans et demi de prison, 100 000 € d'amende et 10 ans d'inéligibilité.",
      "Confiscation judiciaire de plusieurs biens immobiliers, dont le moulin de Giverny.",
    ],
    mecanismesIds: [11, 25, 31, 39],
    nomsLies: ['Jérôme Cahuzac', 'François Fillon', 'Le Parquet National Financier — La Justice Négociée (CJIP / CRPC)'],
    conseilsEnquete: {
      journaliste:
        "Inspecter les registres de bénéficiaires effectifs (RBE), les actes fonciers et les sociétés civiles immobilières (SCI) familiales liées aux élus locaux.",
      police:
        "Identifier les prête-noms, fiducies étrangères et avocats-conseils ayant monté les sociétés écrans, puis saisir les avoirs criminels via l'AGRASC dès l'instruction.",
      parlementaire:
        "Renforcer la transparence des SCI et le croisement automatique entre le cadastre, les déclarations HATVP et les registres étrangers de bénéficiaires effectifs.",
      citoyen:
        "La fraude fiscale d'un élu prive directement les finances publiques de recettes et pèse sur la confiance dans la gestion locale.",
    },
    questionsAudition: [
      "Comment des sociétés écrans panaméennes ou liechtensteinoises peuvent-elles acquérir des biens en France sans alerter immédiatement les notaires et Tracfin ?",
      "Quelle proportion des sommes confisquées par la justice est effectivement recouvrée par le Trésor public ?",
      "Les contrôles patrimoniaux des maires des grandes communes disposent-ils de moyens d'enquête suffisants à la HATVP ?",
    ],
    sources: [
      { label: 'Légifrance — Jurisprudence Cour de cassation', url: 'https://www.legifrance.gouv.fr/search/juri' },
      { label: 'HATVP — Contrôle patrimonial des élus locaux', url: 'https://www.hatvp.fr/' },
      { label: 'Cour des comptes — Lutte contre la fraude fiscale', url: 'https://www.ccomptes.fr/' },
    ],
    requeteApi: 'LEVALLOIS',
  },
  {
    id: 'francois-fillon',
    nom: 'François Fillon',
    categorie: 'Personnes',
    statut: 'Condamnation définitive',
    periode: '1998–2025',
    chiffreCle: '~1 M€ d’argent public versé · Condamnation définitive sur la culpabilité',
    accroche:
      'Ancien Premier ministre reconnu définitivement coupable de détournement de fonds publics pour des emplois fictifs d’assistant parlementaire.',
    resume30s:
      "François Fillon a été reconnu définitivement coupable par la Cour de cassation en avril 2024 de détournement de fonds publics et complicité d'abus de biens sociaux, pour avoir rémunéré son épouse Penelope et deux de ses enfants sur des crédits publics de l'Assemblée nationale sans travail effectif démontré. L'affaire a entraîné l'interdiction légale des emplois familiaux parlementaires en 2017.",
    etapes: [
      {
        titre: 'Embauche familiale sur l’enveloppe parlementaire',
        detail:
          "Entre 1998 et 2013, Penelope Fillon perçoit plusieurs centaines de milliers d'euros bruts comme collaboratrice parlementaire de son mari puis de son suppléant Marc Joulaud.",
      },
      {
        titre: 'Absence de preuves de travail effectif et cumul privé',
        detail:
          "L'enquête déclenchée en 2017 après les révélations du Canard enchaîné relève l'absence de tâches vérifiables, de badge ou de messagerie professionnelle, ainsi qu'un contrat parallèle auprès de la Revue des Deux Mondes.",
      },
      {
        titre: 'Rôle de la société de conseil privée 2F Conseil',
        detail:
          "Parallèlement à son mandat de député entre 2012 et 2017, sa société privée 2F Conseil facture d'importantes prestations à des groupes privés, alimentant le débat sur les conflits d'intérêts des parlementaires.",
      },
      {
        titre: 'Culpabilité définitive et réforme de la loi de 2017',
        detail:
          "En avril 2024, la Cour de cassation valide définitivement la culpabilité (renvoyant uniquement le réexamen de la peine, fixée en juin 2025 à 4 ans avec sursis, 375 000 € d'amende et 5 ans d'inéligibilité). La loi de confiance dans la vie politique interdit depuis 2017 l'embauche de proches familiaux.",
      },
    ],
    faitsOfficiels: [
      "24 avril 2024 : la Cour de cassation confirme définitivement la culpabilité de François Fillon pour détournement de fonds publics, complicité et recel d'abus de biens sociaux.",
      "17 juin 2025 : sur renvoi, la cour d'appel de Paris prononce 4 ans de prison avec sursis, 375 000 € d'amende et 5 ans d'inéligibilité (plus remboursement de dommages et intérêts à l'Assemblée nationale).",
      "15 septembre 2017 : loi pour la confiance dans la vie politique interdisant aux parlementaires et ministres d'employer des membres de leur famille proche.",
    ],
    mecanismesIds: [14, 15, 31, 40],
    nomsLies: ['Patrick Balkany', 'Jérôme Cahuzac', 'Le Pantouflage Bercy ↔ Finance & la HATVP'],
    conseilsEnquete: {
      journaliste:
        "Examiner les déclarations d'intérêts des députés et sénateurs sur hatvp.fr (sociétés de conseil, participations, activités antérieures) et la liste publique des collaborateurs.",
      police:
        "Vérifier la matérialité des prestations payées sur fonds publics : traçabilité des livrables, courriels professionnels, relevés d'accès et flux bancaires retours.",
      parlementaire:
        "Auditer le contrôle des frais de mandat (AFM) et interdire strictement le cumul entre mandat parlementaire et activité de conseil privé susceptible de créer un conflit d'intérêts.",
      citoyen:
        "L'enveloppe d'assistant parlementaire est de l'argent des contribuables destiné au travail législatif, pas un complément de revenu familial.",
    },
    questionsAudition: [
      "Comment les services de l'Assemblée nationale vérifient-ils aujourd'hui la réalité du travail des collaborateurs rémunérés sur crédits publics ?",
      "Quelles règles encadrent les sociétés de conseil créées par d'anciens ministres redevenus parlementaires ?",
      "Le remboursement intégral des sommes détournées à l'Assemblée nationale est-il effectivement garanti ?",
    ],
    sources: [
      { label: 'Légifrance — Loi du 15 septembre 2017 pour la confiance dans la vie politique', url: 'https://www.legifrance.gouv.fr/loda/id/JORFTEXT000035567974' },
      { label: 'HATVP — Répertoire des déclarations d’intérêts des parlementaires', url: 'https://www.hatvp.fr/consulter-les-declarations/' },
      { label: 'Cour de cassation — Décisions publiques', url: 'https://www.courdecassation.fr/' },
    ],
    requeteApi: '2F CONSEIL',
  },
  {
    id: 'bernard-arnault',
    nom: 'Bernard Arnault (Galaxie LVMH / Agache)',
    categorie: 'Personnes',
    statut: 'Mécanisme légal documenté (optimisation / rente / LBO)',
    periode: '1984–2025',
    chiffreCle: 'Holdings familiales · Pacte Dutreil (75 % d’abattement)',
    accroche:
      'Architecture légale de holdings familiales (France et Belgique), dispositifs fiscaux de transmission et contrôle de médias économiques de référence.',
    resume30s:
      "À la tête de LVMH, Bernard Arnault s'appuie sur des mécanismes juridiques et fiscaux parfaitement légaux mais très débattus au Parlement : cascade de holdings familiales (Agache, Financière Agache, structures belges), transformation en société en commandite par actions pour verrouiller le contrôle, utilisation potentielle des régimes favorables à la transmission (pacte Dutreil) et détention de grands titres de presse (Les Échos, Le Parisien).",
    etapes: [
      {
        titre: 'Verrouillage par cascade de holdings et commandite',
        detail:
          "Le contrôle de LVMH passe par un empilement de holdings (Agache SCA, Christian Dior SE, Financière Agache) qui dissocient le pouvoir de décision de la seule détention directe d'actions.",
      },
      {
        titre: 'Implantation de structures de gestion en Belgique',
        detail:
          "Plusieurs véhicules financiers familiaux sont domiciliés en Belgique (comme Pilinvest), pays offrant historiquement un cadre fiscal avantageux pour les plus-values sur titres et la gestion patrimoniale.",
      },
      {
        titre: 'Fiscalité des grandes fortunes et pacte Dutreil',
        detail:
          "Comme d'autres grandes dynasties industrielles, le patrimoine professionnel bénéficie en France d'exonérations d'IFI et d'abattements massifs sur les droits de succession (75 % via le pacte Dutreil), étudiés par l'IPP et la Cour des comptes.",
      },
      {
        titre: 'Propriété de médias économiques influents',
        detail:
          "Le groupe détient le groupe Les Échos – Le Parisien (et Challenges/Radio Classique), concentrant un fort pouvoir d'influence dans le débat économique et fiscal français.",
      },
    ],
    faitsOfficiels: [
      "Juin 2023 : étude de l'Institut des Politiques Publiques (IPP) montrant la régressivité de l'impôt pour les très hauts patrimoines en France du fait des holdings familiales (revenus capitalisés non distribués).",
      "Juillet 2022 : transformation d'Agache en société en commandite par actions (Agache Commandité SAS) pour organiser le contrôle familial à long terme.",
      "Débats parlementaires récurrents (2024–2025) sur l'encadrement des holdings patrimoniales et du pacte Dutreil (rapports Assemblée nationale / Sénat).",
    ],
    mecanismesIds: [7, 25, 33, 18],
    nomsLies: ['Xavier Niel (Iliad / NJJ)', 'Vincent Bolloré', 'Les Aides Publiques aux Entreprises (sans contrepartie)'],
    conseilsEnquete: {
      journaliste:
        "Suivre les dépôts de comptes des holdings familiales au RNE/INPI et au Moniteur belge, ainsi que les chartes d'indépendance des rédactions détenues.",
      police:
        "Distinguer strictement l'optimisation légale (holdings actives, pacte Dutreil) des éventuels abus de droit fiscal ou défauts de substance économique.",
      parlementaire:
        "Évaluer le coût budgétaire réel du pacte Dutreil et des holdings de capitalisation (« tirelires fiscales ») dans le projet de loi de finances.",
      citoyen:
        "Comprendre pourquoi un milliardaire dont les dividendes restent logés dans une holding paie en pourcentage moins d'impôt sur le revenu qu'un salarié de la classe moyenne.",
    },
    questionsAudition: [
      "Quel est le taux effectif d'imposition des revenus économiques réels capitalisés dans les holdings familiales par rapport aux salariés ?",
      "Le pacte Dutreil remplit-il son objectif initial de protection des PME ou profite-t-il majoritairement aux très grands patrimoines ?",
      "Quels garde-fous garantissent l'indépendance éditoriale des journaux économiques détenus par des groupes du CAC 40 ?",
    ],
    sources: [
      { label: 'Annuaire des Entreprises — LVMH / Financière Agache', url: 'https://annuaire-entreprises.data.gouv.fr/rechercher?terme=FINANCIERE+AGACHE' },
      { label: 'Cour des comptes — Rapports sur les niches fiscales', url: 'https://www.ccomptes.fr/' },
      { label: 'Portail du Sénat — rechercher : Travaux sur la fiscalité du patrimoine et des holdings', url: 'https://www.senat.fr/' },
    ],
    requeteApi: 'FINANCIERE AGACHE',
  },
  {
    id: 'xavier-niel',
    nom: 'Xavier Niel (Iliad / NJJ)',
    categorie: 'Personnes',
    statut: 'Mécanisme légal documenté (optimisation / rente / LBO)',
    periode: '2010–2025',
    chiffreCle: 'Retrait de la Bourse d’Iliad (2021) · 3,1 Md€ d’OPA',
    accroche:
      'Sortie de Bourse réduisant la publicité financière, holdings d’investissement (NJJ) et déclaration de 2013 sur la fiscalité des entrepreneurs.',
    resume30s:
      "Fondateur d'Iliad (Free), Xavier Niel illustre de manière légale et assumée la tendance au retrait de la Bourse (delisting en 2021), qui allège considérablement les obligations de transparence publique d'un géant des télécoms. En 2013, devant de jeunes entrepreneurs, il avait déclaré que « la France est un paradis fiscal » pour les créateurs d'entreprise.",
    etapes: [
      {
        titre: 'Retrait de la cote boursière (OPA de 2021)',
        detail:
          "En 2021, Xavier Niel lance une OPA simplifiée de 3,1 Md€ pour sortir Iliad de la Bourse de Paris et en reprendre le contrôle quasi total via sa holding HoldCo II.",
      },
      {
        titre: 'Baisse mécanique de la transparence publique',
        detail:
          "Une fois sorti des marchés réglementés d'Euronext, le groupe n'est plus soumis aux mêmes obligations de publication trimestrielle et de gouvernance boursière que les sociétés cotées.",
      },
      {
        titre: 'Déploiement via la holding NJJ Holding',
        detail:
          "Sa holding personnelle NJJ investit massivement dans les télécoms européens, l'immobilier, la tech (Station F) et la presse (Groupe Le Monde, Nice-Matin, Paris-Turf).",
      },
      {
        titre: 'Une déclaration de 2013 sur la fiscalité des entrepreneurs',
        detail:
          "En 2013, lors d'une conférence pour de jeunes entrepreneurs, Xavier Niel présente la France comme un « paradis fiscal » pour créer une entreprise. Les règles fiscales ont évolué depuis.",
      },
    ],
    faitsOfficiels: [
      "Octobre 2021 : retrait obligatoire d'Iliad SA d'Euronext Paris (valorisation de l'offre à 182 € par action).",
      "2013 : déclaration publique de Xavier Niel, devant de jeunes entrepreneurs, qualifiant la France de « paradis fiscal » (relevée par Politis).",
      "Détenu par NJJ Holding : participations documentées dans les médias français (Le Monde via Le Nouveau Monde, Nice-Matin) et dans l'écosystème start-up soutenu par des dispositifs publics.",
    ],
    mecanismesIds: [7, 25, 27, 33],
    nomsLies: ['Bernard Arnault (Galaxie LVMH / Agache)', 'Vincent Bolloré', 'Ardian & BlackRock (Finance de l\'ombre & Finance passive)'],
    conseilsEnquete: {
      journaliste:
        "Comparer les informations publiées par Iliad avant et après son retrait de la Bourse en 2021 et analyser les flux de dette obligataire utilisés pour financer l'OPA.",
      police:
        "Comprendre le fonctionnement légal du report d'imposition (article 150-0 B ter du CGI) et vérifier les obligations de réinvestissement économique lorsqu'il est mobilisé.",
      parlementaire:
        "Auditer le coût budgétaire du mécanisme d'apport-cession (150-0 B ter) et envisager des obligations de transparence comptable renforcées pour les grandes entreprises non cotées.",
      citoyen:
        "Quand une grande entreprise quitte la Bourse, les citoyens et les syndicats perdent une grande partie des informations publiques sur ses comptes et ses dirigeants.",
    },
    questionsAudition: [
      "Pourquoi les grands groupes sortis de Bourse échappent-ils à une partie des exigences de transparence imposées aux sociétés cotées ?",
      "Quel est le manque à gagner fiscal annuel lié aux dispositifs d'apport-cession et de report d'imposition sur les cessions de titres ?",
      "Comment est assurée l'indépendance des titres de presse détenus par des grands acteurs des télécoms et de la tech ?",
    ],
    sources: [
      { label: 'Politis — La déclaration de 2013', url: 'https://www.politis.fr/articles/2013/10/niel-service-apres-vente-de-francois-hollande-24075/' },
      { label: 'Annuaire des Entreprises — Iliad / NJJ Holding', url: 'https://annuaire-entreprises.data.gouv.fr/rechercher?terme=NJJ+HOLDING' },
      { label: 'Légifrance — Article 150-0 B ter du Code général des impôts', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000048804457' },
      { label: 'AMF — Archives des offres publiques et retraits obligatoires', url: 'https://www.amf-france.org/' },
    ],
    requeteApi: 'NJJ HOLDING',
  },
  {
    id: 'nicolas-dufourcq',
    nom: 'Nicolas Dufourcq (Direction de BPI France)',
    categorie: 'Personnes',
    statut: 'Rapport officiel (Cour des comptes / Sénat / AN)',
    periode: '2013–2025',
    chiffreCle: 'Ordonnance de 2020 · Plus de 60 Md€ injectés par an',
    accroche:
      'À la tête de Bpifrance depuis sa création ; la Cour des comptes et le Sénat ont formulé des observations sur l’institution (gouvernance, transparence des fonds financés).',
    resume30s:
      "Directeur général de BPI France depuis 2013, Nicolas Dufourcq incarne la montée en puissance de la banque publique d'investissement. Une ordonnance de juin 2020 a transformé BPI France en établissement bancaire autonome, réduisant le contrôle direct du Parlement, tandis que la Cour des comptes et le Sénat pointent le manque de transparence sur les fonds privés financés et l'évaluation des retombées industrielles.",
    etapes: [
      {
        titre: 'Création d’un acteur central du financement public',
        detail:
          "Issue de la fusion d'Oséo, du FSI et de CDC Entreprises en 2012-2013, BPI France concentre garanties de prêts, subventions d'innovation et prises de participations.",
      },
      {
        titre: 'Ordonnance de juin 2020 et autonomisation bancaire',
        detail:
          "En pleine crise sanitaire, l'ordonnance n° 2020-739 regroupe les entités en une société anonyme bancaire unique soumise au secret bancaire, ce qui restreint l'accès du Parlement au détail des dossiers financés.",
      },
      {
        titre: 'Modèle de « fonds de fonds » vers le Private Equity',
        detail:
          "BPI France investit massivement comme souscripteur dans des fonds privés de capital-investissement, dont certains financent des opérations de LBO ou des start-up qui s'implantent ensuite hors de France.",
      },
      {
        titre: 'Alertes officielles de la Cour des comptes et du Sénat',
        detail:
          "Les rapports publics soulignent la difficulté de mesurer l'impact net sur l'emploi industriel en France et demandent davantage de redevabilité devant la représentation nationale.",
      },
    ],
    faitsOfficiels: [
      "17 juin 2020 : ordonnance n° 2020-739 relative à la réorganisation de Bpifrance, créant une banque unique et encadrant sa gouvernance.",
      "Rapports de la Cour des comptes sur les aides publiques aux entreprises et les interventions en fonds propres de Bpifrance (exigences d'évaluation d'impact).",
      "2025 : travaux de la commission d'enquête du Sénat sur les aides publiques aux grandes entreprises interrogeant la conditionnalité et la transparence des soutiens Bpifrance.",
    ],
    mecanismesIds: [1, 2, 5, 10, 28],
    nomsLies: ['BPI France (Banque Publique d\'Investissement)', 'Les Aides Publiques aux Entreprises (sans contrepartie)', 'Les « Fonds Secondaires / Voiture-Balai » du Private Equity'],
    conseilsEnquete: {
      journaliste:
        "Demander via CADA les évaluations d'impact des programmes d'aides publiques distribués par Bpifrance et croiser la liste des fonds privés partenaires.",
      police:
        "Vérifier, en cas de défaillance d'une entreprise aidée ou de fraude aux PGE/subventions, la traçabilité entre aides publiques et remontées vers des holdings privées.",
      parlementaire:
        "Exiger la levée du secret bancaire opposé aux commissions des finances pour les fonds publics gérés ou garantis par l'État chez Bpifrance.",
      citoyen:
        "Bpifrance engage des milliards d'euros garantis par l'État : les citoyens ont le droit de savoir quelles entreprises et quels fonds privés en bénéficient réellement.",
    },
    questionsAudition: [
      "Pourquoi le secret bancaire empêche-t-il les parlementaires de connaître la rentabilité détaillée et les bénéficiaires finaux des fonds privés abondés par Bpifrance ?",
      "Quelle part des entreprises soutenues par Bpifrance a ensuite été revendue à des acteurs extra-européens avec transfert de propriété intellectuelle ?",
      "Combien de milliards d'euros de Bpifrance sont exposés à des fonds de capital-investissement en difficulté de sortie (fonds secondaires) ?",
    ],
    sources: [
      { label: 'Légifrance — Ordonnance n° 2020-739 du 17 juin 2020', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000042007339' },
      { label: 'Cour des comptes — Publications sur Bpifrance', url: 'https://www.ccomptes.fr/' },
      { label: 'Portail du Sénat — rechercher : Commission d’enquête sur les aides publiques', url: 'https://www.senat.fr/' },
    ],
    requeteApi: 'BPIFRANCE',
  },
  {
    id: 'alexandre-benalla',
    nom: 'Alexandre Benalla',
    categorie: 'Personnes',
    statut: 'Condamnation définitive',
    periode: '2018–2024',
    chiffreCle: '3 ans de prison (dont 1 ferme aménagé) · Contrats privés enquêtés',
    accroche:
      'Ex-chargé de mission à l’Élysée condamné définitivement pour violences et usage illicite de passeports diplomatiques, sur fond d’enquêtes sur des contrats privés.',
    resume30s:
      "L'affaire Benalla a révélé les zones grises autour de certains collaborateurs proches du sommet de l'État : usage abusif de passeports diplomatiques après licenciement, condamnation définitive en 2024 (3 ans de prison dont 1 ferme sous bracelet électronique) et enquêtes distinctes du PNF concernant des contrats de sécurité privée conclus avec un milliardaire russe alors qu'il était encore en fonction ou proche de l'exécutif.",
    etapes: [
      {
        titre: 'Statut hybride au sommet de l’exécutif',
        detail:
          "Recruté comme chargé de mission à la présidence de la République, il dispose de moyens officiels (passeports diplomatiques, voiture de fonction, port d'arme encadré) malgré l'absence de statut de policier.",
      },
      {
        titre: 'Violences du 1er mai 2018 et révélations de presse',
        detail:
          "Identifié par Le Monde en juillet 2018 portant un brassard « Police » lors d'interpellations violentes place de la Contrescarpe, il est licencié puis visé par des enquêtes parlementaires et judiciaires.",
      },
      {
        titre: 'Usage post-licenciement des passeports diplomatiques',
        detail:
          "Malgré son départ de l'Élysée, il continue d'utiliser des passeports diplomatiques lors de voyages d'affaires en Afrique, ce qui lui vaut des poursuites pour faux et usage sans droit.",
      },
      {
        titre: 'Condamnation définitive et volet contrats russes',
        detail:
          "En juin 2024, la Cour de cassation rend définitive sa condamnation à 3 ans de prison dont 1 ferme (aménagé). Par ailleurs, une enquête distincte du PNF porte sur des contrats privés de sécurité (présomption d'innocence sur les faits non définitivement jugés).",
      },
    ],
    faitsOfficiels: [
      "26 juin 2024 : la Cour de cassation rejette le pourvoi d'Alexandre Benalla et rend définitive sa condamnation par la cour d'appel de Paris (3 ans de prison dont 1 ferme aménagé, 500 € d'amende et interdiction de fonction publique).",
      "Février 2019 : rapport de la commission des lois du Sénat documentant les dysfonctionnements graves au sein de l'exécutif dans la gestion des passeports diplomatiques et habilitations.",
      "Enquête financière distincte ouverte par le PNF sur des contrats de sécurité privée (société Mars / Velours, volet oligarque russe) — présomption d'innocence sur toute procédure non définitivement jugée.",
    ],
    mecanismesIds: [15, 17, 13, 32],
    nomsLies: ['Le Pantouflage Bercy ↔ Finance & la HATVP', 'Affaire du Fonds Marianne'],
    conseilsEnquete: {
      journaliste:
        "Vérifier les créations de sociétés de conseil ou sécurité privée par d'anciens conseillers ministériels ou élyséens juste avant ou après leur départ de la sphère publique.",
      police:
        "Croiser les dates d'attribution de documents officiels, déplacements professionnels et flux de facturation de sociétés de sécurité ou d'intermédiation internationale.",
      parlementaire:
        "Contrôler la délivrance et le retrait effectif des passeports diplomatiques ainsi que la soumission intégrale des collaborateurs présidentiels au contrôle de la HATVP.",
      citoyen:
        "Cette affaire montre l'importance des commissions d'enquête parlementaires et de la presse pour contrôler l'entourage non élu du pouvoir exécutif.",
    },
    questionsAudition: [
      "Quels contrôles déontologiques s'appliquent aux chargés de mission non fonctionnaires recrutés en cabinet ministériel ou présidentiel ?",
      "Comment garantir la révocation immédiate des passeports diplomatiques et badges d'accès dès la fin d'une fonction ?",
      "Quelles sanctions disciplinaires ou pénales encadrent le démarchage commercial d'affaires étrangères par un agent public en fonction ?",
    ],
    sources: [
      { label: 'Sénat — Rapport de la commission d’enquête sur l’affaire Benalla (2019)', url: 'https://www.senat.fr/rap/r18-324/r18-324.html' },
      { label: 'Cour de cassation — Communiqués et décisions publiques', url: 'https://www.courdecassation.fr/' },
      { label: 'HATVP — Règles déontologiques des cabinets', url: 'https://www.hatvp.fr/' },
    ],
    requeteApi: 'BENALLA',
  },
  {
    id: 'airbus',
    nom: 'Airbus',
    categorie: 'Entreprises & Fonds',
    statut: 'CJIP / Amende négociée (sans aveu de culpabilité)',
    periode: '2004–2020',
    chiffreCle: '2,08 Md€ en France (3,6 Md€ mondial) — Record historique',
    accroche:
      'Amende record de 3,6 milliards d’euros négociée en 2020 avec la France, le Royaume-Uni et les États-Unis pour solder un vaste réseau d’intermédiaires commerciaux.',
    resume30s:
      "En janvier 2020, Airbus a signé un accord coordonné historique de 3,6 milliards d'euros — dont 2,08 milliards d'euros via une CJIP en France — pour mettre fin à des enquêtes pour corruption d'agents publics étrangers lors de ventes d'avions. Cette justice négociée a permis au géant européen d'éviter un procès pénal public et l'exclusion automatique des marchés publics internationaux.",
    etapes: [
      {
        titre: 'Mise en place d’un réseau interne d’intermédiaires (SMO)',
        detail:
          "Au sein d'Airbus, une division dédiée (Strategy and Marketing Organization) rémunérait des consultants et intermédiaires dans de nombreux pays pour faciliter la signature de contrats aéronautiques.",
      },
      {
        titre: 'Révélation interne et saisine des autorités britanniques et françaises',
        detail:
          "En 2016, face à des irrégularités détectées lors d'une demande de crédit export britannique (UKEF), Airbus s'auto-signale au Serious Fraud Office (SFO), puis au PNF français et au DOJ américain.",
      },
      {
        titre: 'Accord tripartite de justice négociée en janvier 2020',
        detail:
          "Le 31 janvier 2020, le tribunal judiciaire de Paris valide la CJIP de 2,083 Md€ au profit du Trésor public français, en parallèle d'accords DPA au Royaume-Uni (991 M€) et aux États-Unis (526 M€).",
      },
      {
        titre: 'Pas de procès pénal ni d’exclusion des marchés publics',
        detail:
          "Grâce à la CJIP (sans aveu de culpabilité ni casier judiciaire), Airbus préserve son accès aux appels d'offres publics et accepte trois ans de contrôle de conformité par l'AFA.",
      },
    ],
    faitsOfficiels: [
      "31 janvier 2020 : ordonnance de validation de la CJIP entre le PNF et Airbus SE par le tribunal judiciaire de Paris (2 083 137 455 € d'amende d'intérêt public).",
      "Montant total de l'accord coordonné France (PNF) / Royaume-Uni (SFO) / États-Unis (DOJ) : 3,598 milliards d'euros.",
      "Programme de mise en conformité supervisé par l'Agence française anticorruption (AFA) sur trois ans (achevé en 2023).",
    ],
    mecanismesIds: [17, 31, 38, 28],
    nomsLies: ['Le Parquet National Financier — La Justice Négociée (CJIP / CRPC)', 'Société Générale', 'Vincent Bolloré'],
    conseilsEnquete: {
      journaliste:
        "Comparer le texte détaillé de la CJIP française avec le « Statement of Facts » britannique du SFO pour analyser le niveau de transparence sur les pays et bénéficiaires.",
      police:
        "Suivre les commissions versées à des « agents commerciaux » domiciliés dans des juridictions tierces (Hong Kong, Dubaï, Panama) sur les grands contrats export.",
      parlementaire:
        "Interroger l'impact réel de la CJIP sur la responsabilité pénale individuelle des anciens dirigeants et sur les garanties publiques à l'exportation (Bpifrance Assurance Export).",
      citoyen:
        "La CJIP a rapporté 2 milliards d'euros au budget de l'État, mais elle a aussi évité un procès public où toutes les responsabilités individuelles auraient été débattues.",
    },
    questionsAudition: [
      "Pourquoi aucune condamnation pénale individuelle d'ampleur n'a-t-elle suivi une amende record de 3,6 milliards d'euros ?",
      "Comment Bpifrance Assurance Export vérifie-t-elle l'absence de commissions occultes avant d'accorder la garantie de l'État français ?",
      "L'AFA publie-t-elle intégralement ses conclusions à l'issue des trois ans de monitoring post-CJIP ?",
    ],
    sources: [
      { label: 'AFA — Texte officiel de la CJIP Airbus SE (2020)', url: 'https://www.agence-francaise-anticorruption.gouv.fr/fr/les-conventions-judiciaires-dinteret-public' },
      { label: 'Annuaire des Entreprises — Airbus', url: 'https://annuaire-entreprises.data.gouv.fr/rechercher?terme=AIRBUS' },
      { label: 'Légifrance — Loi Sapin II instituant la CJIP', url: 'https://www.legifrance.gouv.fr/loda/id/JORFTEXT000033558528' },
    ],
    requeteApi: 'AIRBUS',
  },
  {
    id: 'mcdonalds-france',
    nom: "McDonald's France",
    categorie: 'Entreprises & Fonds',
    statut: 'CJIP / Amende négociée (sans aveu de culpabilité)',
    periode: '2009–2022',
    chiffreCle: '1,245 Md€ versés (dont 508 M€ d’amende CJIP)',
    accroche:
      'Accord historique de 1,245 milliard d’euros en 2022 après l’enquête sur le transfert de redevances de marque vers le Luxembourg pour réduire l’impôt en France.',
    resume30s:
      "Pendant des années, les restaurants McDonald's en France ont reversé d'importantes redevances de marque à une filiale située au Luxembourg, faisant baisser artificiellement les bénéfices imposables en France. Après une plainte de syndicats de salariés et une enquête du PNF, McDonald's a accepté en juin 2022 de payer 1,245 milliard d'euros (amende CJIP et régularisation fiscale), sans reconnaissance de culpabilité.",
    etapes: [
      {
        titre: 'Augmentation des redevances vers le Luxembourg (2009)',
        detail:
          "En 2009, le taux de redevances payées par McDonald's France pour utiliser la marque et le savoir-faire est fortement relevé (de 5 % à 10 % du chiffre d'affaires) au profit de McD Europe Franchising au Luxembourg.",
      },
      {
        titre: 'Érosion de la base imposable en France',
        detail:
          "Ces redevances viennent en charge déductible des comptes français : bien que la France soit l'un des marchés les plus rentables du groupe, l'impôt sur les sociétés payé localement s'effondre.",
      },
      {
        titre: 'Alerte syndicale et enquête du PNF (2015–2022)',
        detail:
          "Des représentants du personnel et syndicats lancent l'alerte car la baisse artificielle du bénéfice français réduisait aussi la participation aux bénéfices due aux salariés. Le fisc et le PNF ouvrent des enquêtes.",
      },
      {
        titre: 'CJIP et transaction fiscale de 1,245 Md€ (juin 2022)',
        detail:
          "Le 16 juin 2022, le tribunal judiciaire de Paris valide la CJIP : 508 M€ d'amende pénale négociée + 737 M€ de rappels d'impôts et pénalités fiscales.",
      },
    ],
    faitsOfficiels: [
      "16 juin 2022 : validation par le tribunal judiciaire de Paris de la CJIP signée entre le PNF et trois sociétés du groupe McDonald's pour blanchiment de fraude fiscale (508 M€ d'amende).",
      "Accord fiscal concomitant avec la DGFiP portant sur 737 M€ de régularisation d'impôts pour la période 2009–2020 (total : 1,245 milliard d'euros).",
      "Rôle déterminant des représentants salariés (comité d'entreprise) dans le signalement initial de l'érosion des bénéfices français.",
    ],
    mecanismesIds: [26, 31, 39, 36],
    nomsLies: ['Google (Alphabet) France', 'McKinsey France', 'Le Parquet National Financier — La Justice Négociée (CJIP / CRPC)'],
    conseilsEnquete: {
      journaliste:
        "Comparer le chiffre d'affaires réalisé en France par les grandes franchises internationales avec le montant d'impôt sur les sociétés et de redevances intragroupe figurant en annexe des comptes.",
      police:
        "Analyser les conventions de prix de transfert (redevances de marque, management fees) et la substance économique réelle (effectifs) de la filiale bénéficiaire au Luxembourg ou en Irlande.",
      parlementaire:
        "Rendre public le reporting pays par pays (Country-by-Country Reporting) pour toutes les multinationales opérant en France, sans seuils d'exemption opaques.",
      citoyen:
        "Chaque fois qu'une multinationale déplace artificiellement ses profits au Luxembourg, les salariés perdent de la participation et les citoyens compensent le manque d'impôts.",
    },
    questionsAudition: [
      "Comment des redevances de marque doublées vers une filiale luxembourgeoise ont-elles pu rester incontestées pendant plusieurs exercices ?",
      "Les salariés privés de participation aux bénéfices pendant les années de transfert de profits ont-ils été indemnisés ?",
      "Combien de multinationales de la restauration ou de la distribution utilisent aujourd'hui des schémas comparables de redevances intragroupe ?",
    ],
    sources: [
      { label: 'AFA — Texte officiel de la CJIP McDonald’s (2022)', url: 'https://www.agence-francaise-anticorruption.gouv.fr/fr/les-conventions-judiciaires-dinteret-public' },
      { label: 'Annuaire des Entreprises — McDonald’s France', url: 'https://annuaire-entreprises.data.gouv.fr/rechercher?terme=MCDONALD+S+FRANCE' },
      { label: 'Cour des comptes — Lutte contre l’évasion fiscale des multinationales', url: 'https://www.ccomptes.fr/' },
    ],
    requeteApi: "MCDONALD'S FRANCE",
  },
  {
    id: 'google-france',
    nom: 'Google (Alphabet) France',
    categorie: 'Entreprises & Fonds',
    statut: 'CJIP / Amende négociée (sans aveu de culpabilité)',
    periode: '2011–2019',
    chiffreCle: '965 M€ (dont 500 M€ d’amende CJIP en 2019)',
    accroche:
      'Facturation des recettes publicitaires françaises depuis l’Irlande soldée par près d’un milliard d’euros de CJIP et de régularisation fiscale en 2019.',
    resume30s:
      "Pendant des années, les annonceurs français achetaient leurs publicités auprès de Google Ireland plutôt que de Google France, réduisant drastiquement l'impôt sur les sociétés acquitté en France via le montage dit « Double Irlandais ». Après des perquisitions en 2016, Google a conclu en septembre 2019 un accord global de 965 M€ (500 M€ d'amende CJIP et 465 M€ de redressement fiscal) sans reconnaissance de culpabilité.",
    etapes: [
      {
        titre: 'Facturation irlandaise d’une activité réalisée en France',
        detail:
          "Les équipes commerciales de Google France négociaient avec les clients français, mais les contrats publicitaires étaient juridiquement conclus et facturés par Google Ireland Limited.",
      },
      {
        titre: 'Schéma « Double Irlandais » et transfert vers les Bermudes',
        detail:
          "Les profits transitant par l'Irlande étaient largement transférés en redevances de propriété intellectuelle vers une filiale immatriculée en Irlande mais résidente fiscale aux Bermudes (schéma clos à partir de 2020).",
      },
      {
        titre: 'Perquisitions du PNF à Paris (mai 2016)',
        detail:
          "Alors que le juge administratif avait initialement annulé un premier redressement de 1,1 Md€ pour défaut d'« établissement stable », le PNF mène une enquête pénale pour fraude fiscale aggravée.",
      },
      {
        titre: 'CJIP de 500 M€ + transaction fiscale de 465 M€ (2019)',
        detail:
          "En septembre 2019, Google règle 965 M€ au Trésor français et met fin à tous les contentieux fiscaux et pénaux pour la période concernée.",
      },
    ],
    faitsOfficiels: [
      "12 septembre 2019 : validation de la CJIP entre le PNF et Google Ireland / Google France (amende d'intérêt public de 500 M€).",
      "Accord fiscal concomitant avec la DGFiP : versement de 465 M€ d'impôts supplémentaires.",
      "Réforme irlandaise et règles OCDE (Pilier 2 — impôt minimum mondial de 15 % entré en vigueur dans l'UE en 2024) visant à limiter ces transferts.",
    ],
    mecanismesIds: [26, 31, 39],
    nomsLies: ["McDonald's France", 'McKinsey France', 'Le Parquet National Financier — La Justice Négociée (CJIP / CRPC)'],
    conseilsEnquete: {
      journaliste:
        "Vérifier dans les comptes déposés en France l'évolution du chiffre d'affaires déclaré par les filiales françaises des géants du numérique après les réformes fiscales.",
      police:
        "Rechercher les preuves matérielles d'un « établissement stable » en France : pouvoir de négociation des prix, validation des contrats par les équipes locales, directives commerciales.",
      parlementaire:
        "Évaluer les recettes réelles de la taxe sur les services numériques (taxe GAFAM) et l'application effective de l'impôt minimum mondial de 15 %.",
      citoyen:
        "Un commerce local paie ses impôts là où il vend ; les géants numériques ont longtemps payé les leurs dans des pays à fiscalité très basse malgré des milliards gagnés en France.",
    },
    questionsAudition: [
      "Comment la notion fiscale d'« établissement stable » a-t-elle été adaptée à l'économie numérique sans présence physique traditionnelle ?",
      "L'impôt minimum mondial de 15 % (Pilier 2) met-il réellement fin aux transferts de propriété intellectuelle vers des juridictions à faible fiscalité ?",
      "Pourquoi les géants numériques ont-ils pu conclure des accords globaux sans débat public sur les années de sous-imposition ?",
    ],
    sources: [
      { label: 'AFA — Texte officiel de la CJIP Google (2019)', url: 'https://www.agence-francaise-anticorruption.gouv.fr/fr/les-conventions-judiciaires-dinteret-public' },
      { label: 'Annuaire des Entreprises — Google France', url: 'https://annuaire-entreprises.data.gouv.fr/rechercher?terme=GOOGLE+FRANCE' },
      { label: 'Portail du Sénat — rechercher : Rapports sur la fiscalité du numérique', url: 'https://www.senat.fr/' },
    ],
    requeteApi: 'GOOGLE FRANCE',
  },
  {
    id: 'societe-generale',
    nom: 'Société Générale',
    categorie: 'Entreprises & Fonds',
    statut: 'CJIP / Amende négociée (sans aveu de culpabilité)',
    periode: '2004–2018',
    chiffreCle: '250 M€ en France (500 M€ avec les USA, 2018)',
    accroche:
      'Première grande CJIP franco-américaine pour corruption d’agents publics étrangers liée à des placements du fonds souverain libyen (LIA).',
    resume30s:
      "Entre 2004 et 2009, la Société Générale a versé environ 90 millions de dollars de commissions à une société écran panaméenne dirigée par un intermédiaire libyen afin de capter des investissements de la Libyan Investment Authority (LIA). En 2018, la banque a soldé les poursuites par une CJIP de 250 M€ en France et un accord équivalent aux États-Unis, sans reconnaissance pénale de culpabilité en France.",
    etapes: [
      {
        titre: 'Démarchage du fonds souverain libyen (LIA)',
        detail:
          "Pour décrocher plus de 3,6 milliards de dollars d'investissements du fonds souverain libyen entre 2004 et 2009, la banque recourt à une société intermédiaire panaméenne (Leinada).",
      },
      {
        titre: 'Versement de commissions opaques',
        detail:
          "Plus de 90 M$ sont versés à cet intermédiaire pour obtenir des mandats financiers très rémunérateurs, dont une partie est ensuite redistribuée à des proches du régime libyen selon les autorités américaines et françaises.",
      },
      {
        titre: 'Enquêtes coordonnées DOJ (États-Unis) et PNF (France)',
        detail:
          "L'affaire éclate après la chute du régime libyen et une action civile de la LIA à Londres (soldée par 963 M€ de transaction civile en 2017). Le DOJ et le PNF mènent des enquêtes pénales parallèles.",
      },
      {
        titre: 'CJIP de 250 M€ en France (juin 2018)',
        detail:
          "Société Générale signe en juin 2018 une CJIP historique (première coordination directe PNF/DOJ) partageant 500 M€ d'amende entre France et États-Unis, avec suivi de conformité par l'AFA.",
      },
    ],
    faitsOfficiels: [
      "4 juin 2018 : validation par le tribunal de grande instance de Paris de la CJIP entre le PNF et Société Générale (250 150 755 € d'amende d'intérêt public).",
      "Accord parallèle avec le Department of Justice (DOJ) américain pour un montant équivalent (plus volet distinct sur la manipulation du taux Libor).",
      "Transaction civile antérieure (mai 2017) entre Société Générale et la Libyan Investment Authority (LIA) pour 963 millions d'euros.",
    ],
    mecanismesIds: [17, 31, 38, 25],
    nomsLies: ['Airbus', 'Affaire « CumEx / CumCum » (Arbitrage de dividendes)', 'Le Parquet National Financier — La Justice Négociée (CJIP / CRPC)'],
    conseilsEnquete: {
      journaliste:
        "Vérifier dans les rapports annuels des banques systémiques la rubrique « Litiges et provisions » ainsi que les accords publiés par le DOJ américain et l'AFA.",
      police:
        "Tracer les « frais d'apporteurs d'affaires » payés par des banques d'investissement à des sociétés offshore lors d'opérations avec des fonds souverains.",
      parlementaire:
        "Interroger l'extraterritorialité du droit américain (FCPA) qui capte la moitié des amendes payées par des banques françaises et évaluer les capacités propres du PNF.",
      citoyen:
        "Les amendes pour corruption pèsent sur les comptes des banques, mais le recours à la justice négociée laisse souvent les responsabilités individuelles dans l'ombre.",
    },
    questionsAudition: [
      "Comment des commissions de 90 millions de dollars versées à une société panaméenne ont-elles passé les contrôles internes de conformité bancaire ?",
      "Pourquoi les enquêtes sur la corruption internationale des grandes banques européennes partent-elles si souvent d'initiatives américaines ou britanniques ?",
      "Quelles sanctions disciplinaires internes ont été prises contre les responsables de la ligne métier concernée ?",
    ],
    sources: [
      { label: 'AFA — Texte officiel de la CJIP Société Générale (2018)', url: 'https://www.agence-francaise-anticorruption.gouv.fr/fr/les-conventions-judiciaires-dinteret-public' },
      { label: 'Annuaire des Entreprises — Société Générale', url: 'https://annuaire-entreprises.data.gouv.fr/rechercher?terme=SOCIETE+GENERALE' },
      { label: 'Légifrance — Code de procédure pénale (article 41-1-2 sur la CJIP)', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000042777903' },
    ],
    requeteApi: 'SOCIETE GENERALE',
  },
  {
    id: 'ubs-france',
    nom: 'UBS (Suisse / France)',
    categorie: 'Entreprises & Fonds',
    statut: 'Condamnation définitive',
    periode: '2004–2025',
    chiffreCle: '835 M€ (accord définitif 2025 après culpabilité confirmée)',
    accroche:
      'Condamnation définitive de la banque suisse pour démarchage bancaire illicite et blanchiment aggravé de fraude fiscale auprès de contribuables français.',
    resume30s:
      "Pendant des années, des chargés d'affaires d'UBS Suisse ont démarché en France des clients fortunés (tournois de golf, concerts, réceptions) pour placer des milliards d'euros non déclarés en Suisse, suivis dans des carnets parallèles (« carnets du lait »). Reconnue définitivement coupable par la Cour de cassation en novembre 2023, UBS a finalement réglé 835 millions d'euros en septembre 2025 pour clore définitivement le volet financier.",
    etapes: [
      {
        titre: 'Chasse commerciale organisée sur le territoire français',
        detail:
          "Sans agrément pour démarcher en France, des banquiers suisses d'UBS repèrent des clients français lors d'événements mondains, avec l'appui d'UBS France.",
      },
      {
        titre: 'Comptabilité parallèle (« les carnets du lait »)',
        detail:
          "Pour masquer les apports d'argent non déclaré franchissant la frontière, une comptabilité manuelle occulte enregistre les flux transférés vers Genève et Zurich.",
      },
      {
        titre: 'Alerte de lanceurs d’alerte internes et procès historique',
        detail:
          "Des cadres internes (dont Stéphanie Gibaud et Nicolas Forissier) alertent la justice. En 2019, UBS est condamnée en première instance à une amende record de 3,7 Md€ + 800 M€ de dommages et intérêts, ramenés à 1,8 Md€ en appel en 2021.",
      },
      {
        titre: 'Culpabilité définitive (2023) et règlement final (2025)',
        detail:
          "En novembre 2023, la Cour de cassation confirme définitivement la culpabilité d'UBS tout en renvoyant le calcul des sanctions financières. En septembre 2025, la banque conclut un accord définitif de 835 M€ avec la justice et l'État français.",
      },
    ],
    faitsOfficiels: [
      "15 novembre 2023 : la Cour de cassation confirme définitivement la culpabilité d'UBS AG et UBS France pour démarchage bancaire illicite et blanchiment aggravé de fraude fiscale.",
      "23 septembre 2025 : règlement final de 835 millions d'euros (amende pénale et dommages et intérêts à l'État français) mettant fin à la procédure judiciaire.",
      "Rôle clé des lanceurs d'alerte internes, qui a contribué à faire évoluer la protection légale en France (loi Sapin II puis loi Waserman de 2022).",
    ],
    mecanismesIds: [25, 36, 31, 38],
    nomsLies: ['Jérôme Cahuzac', 'Affaire « CumEx / CumCum » (Arbitrage de dividendes)', 'Le Parquet National Financier — La Justice Négociée (CJIP / CRPC)'],
    conseilsEnquete: {
      journaliste:
        "Rappeler le coût personnel payé par les lanceurs d'alerte bancaires et vérifier la mise en œuvre effective de l'échange automatique d'informations fiscales (CRS).",
      police:
        "S'appuyer sur les témoignages protégés de salariés du secteur financier et recouper les déplacements transfrontaliers de chargés d'affaires privés.",
      parlementaire:
        "Évaluer les failles résiduelles de l'échange automatique d'informations (immobilier, œuvres d'art, crypto-actifs, juridictions non coopératives).",
      citoyen:
        "L'affaire UBS prouve que l'évasion fiscale n'est pas seulement individuelle : elle peut être organisée industriellement par de grandes banques, et que les lanceurs d'alerte sont essentiels.",
    },
    questionsAudition: [
      "Pourquoi les lanceurs d'alerte ayant permis à l'État de récupérer des centaines de millions d'euros ont-ils subi des années d'isolement professionnel ?",
      "L'échange automatique de données bancaires avec la Suisse empêche-t-il aujourd'hui les montages via des sociétés écrans non financières ?",
      "Comment les sanctions prononcées contre les banques sont-elles calibrées par rapport aux profits générés par la fraude ?",
    ],
    sources: [
      { label: 'Cour de cassation — Arrêt du 15 novembre 2023 (Affaire UBS)', url: 'https://www.courdecassation.fr/' },
      { label: 'Légifrance — Loi Waserman du 21 mars 2022 sur les lanceurs d’alerte', url: 'https://www.legifrance.gouv.fr/loda/id/JORFTEXT000045388745' },
      { label: 'Annuaire des Entreprises — UBS France', url: 'https://annuaire-entreprises.data.gouv.fr/rechercher?terme=UBS+FRANCE' },
    ],
    requeteApi: 'UBS FRANCE',
  },
  {
    id: 'mckinsey-france',
    nom: 'McKinsey France',
    categorie: 'Entreprises & Fonds',
    statut: 'Rapport officiel (Cour des comptes / Sénat / AN)',
    periode: '2011–2024',
    chiffreCle: '0 € d’impôt sur les sociétés en France sur 10 ans (Sénat 2022)',
    accroche:
      'Explosion des missions de conseil payées par l’État, prix de transfert vers le siège américain et enquêtes judiciaires en cours après le rapport du Sénat.',
    resume30s:
      "La commission d'enquête du Sénat de mars 2022 a révélé que les dépenses de l'État en cabinets de conseil dépassaient le milliard d'euros en 2021 et que McKinsey France, malgré un chiffre d'affaires supérieur à 300 M€, n'avait payé aucun impôt sur les sociétés en France pendant dix ans grâce aux remontées de frais vers sa maison mère américaine. Le PNF a ouvert des enquêtes (blanchiment de fraude fiscale, comptes de campagne), dans lesquelles la présomption d'innocence s'applique.",
    etapes: [
      {
        titre: 'Montée en puissance des contrats publics de conseil',
        detail:
          "Les ministères et agences publiques (santé, éducation, transformation publique) multiplient le recours à des accords-cadres (UGAP, DITP) attribués à des cabinets privés dont McKinsey.",
      },
      {
        titre: 'Optimisation fiscale par prix de transfert vers le Delaware',
        detail:
          "La filiale française reverse des redevances et frais de structure à la maison mère immatriculée dans le Delaware (États-Unis), annulant son résultat imposable à l'IS en France entre 2011 et 2020 selon le Sénat.",
      },
      {
        titre: 'Révélation par la commission d’enquête du Sénat (mars 2022)',
        detail:
          "Sous serment devant les sénateurs, les dirigeants confirment l'absence de paiement d'IS en France sur la décennie, déclenchant une crise politique et la transmission du dossier au parquet.",
      },
      {
        titre: 'Enquêtes judiciaires et encadrement législatif',
        detail:
          "Le PNF ouvre une enquête préliminaire pour blanchiment aggravé de fraude fiscale (perquisitions en 2022 ; présomption d'innocence). L'État promet de réduire les dépenses de conseil et une loi d'encadrement est débattue.",
      },
    ],
    faitsOfficiels: [
      "17 mars 2022 : rapport de la commission d'enquête du Sénat « Un phénomène tentaculaire : l'influence croissante des cabinets de conseil sur les politiques publiques » (rapporteure Éliane Assassi).",
      "Constat sénatorial : 0 € d'impôt sur les sociétés acquitté en France par McKinsey entre 2011 et 2020 malgré environ 329 M€ de chiffre d'affaires annuel déclaré en 2020.",
      "Mars 2022 et octobre 2022 : ouvertures d'enquêtes par le PNF (blanchiment de fraude fiscale, puis financement des campagnes électorales) — procédures non définitivement jugées, présomption d'innocence.",
    ],
    mecanismesIds: [4, 15, 26, 10],
    nomsLies: ['Affaire des Cabinets de Conseil dans les Ministères', "McDonald's France", 'Le Pantouflage Bercy ↔ Finance & la HATVP'],
    conseilsEnquete: {
      journaliste:
        "Interroger les données du BOAMP et des Données Essentielles de la Commande Publique (DECP) sur les lots d'accords-cadres de conseil attribués par chaque ministère.",
      police:
        "Vérifier l'existence de prestations pro bono non déclarées, les conflits d'intérêts d'anciens consultants passés en cabinet ministériel et la réalité économique des frais refacturés par le siège étranger.",
      parlementaire:
        "Exiger la publication annuelle exhaustive de tous les contrats de conseil (objet, montant, livrables, évaluation) et le plafonnement strict des dépenses dans le budget de l'État.",
      citoyen:
        "L'État a payé des dizaines de millions d'euros de conseil à un cabinet qui ne payait pas d'impôt sur les sociétés en France : c'est un double paradoxe pour l'argent public.",
    },
    questionsAudition: [
      "Pourquoi les ministères ont-ils externalisé des tâches de stratégie publique alors qu'ils disposent d'inspections générales et de hauts fonctionnaires ?",
      "Quelles vérifications fiscales l'acheteur public effectue-t-il sur les candidats à un marché public lorsqu'ils déclarent zéro impôt sur les sociétés pendant dix ans ?",
      "Les livrables payés sur fonds publics appartiennent-ils intégralement à l'État et peuvent-ils être communiqués aux citoyens via la CADA ?",
    ],
    sources: [
      { label: 'Sénat — Rapport de la commission d’enquête sur les cabinets de conseil (2022)', url: 'https://www.senat.fr/rap/r21-578-1/r21-578-1.html' },
      { label: 'Annuaire des Entreprises — McKinsey & Company France', url: 'https://annuaire-entreprises.data.gouv.fr/rechercher?terme=MCKINSEY' },
      { label: 'Cour des comptes — Recours aux prestations de conseil', url: 'https://www.ccomptes.fr/' },
    ],
    requeteApi: 'MCKINSEY',
  },
];
