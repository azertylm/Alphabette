import type { DetectorItem } from '../types';

export const DETECTORS_PART_2: DetectorItem[] = [
  // AXE 3 (suite : 26 à 30)
  {
    id: 26,
    axe: 3,
    axeLabel: "Finance de l'ombre, LBO & Souveraineté",
    titre: 'Alerte prix de transfert et redevances de marque offshore',
    resumeSimple:
      "Repère le transfert légal ou abusif de bénéfices réalisés en France vers une filiale située dans un pays à faible fiscalité (Irlande, Luxembourg, Pays-Bas, Delaware) via des redevances de marque ou frais de siège.",
    signauxFaibles: [
      'Chiffre d’affaires français élevé associé à un résultat net proche de zéro ou déficitaire pendant plusieurs années.',
      'Charges externes ou « redevances intragroupe » absorbant la quasi-totalité de la marge opérationnelle.',
      'Filiale bénéficiaire à l’étranger disposant de très peu de salariés par rapport aux milliards encaissés.',
    ],
    sourcesOfficielles: 'Comptes sociaux (annexes transactions parties liées), CJIP publiées (AFA), rapports OCDE Pilier 2.',
    questionsCles: [
      'Quel pourcentage du chiffre d’affaires français remonte en redevances de marque ou frais de siège vers l’étranger ?',
      'La filiale étrangère destinataire dispose-t-elle d’une substance économique et d’effectifs réels justifiant ces montants ?',
    ],
    promptSpecialise:
      "Analyse les signaux de prix de transfert, de redevances de propriété intellectuelle et d'érosion de la base imposable en France.",
  },
  {
    id: 27,
    axe: 3,
    axeLabel: "Finance de l'ombre, LBO & Souveraineté",
    titre: 'Suivi des sorties de Bourse (delisting vers le non-coté opaque)',
    resumeSimple:
      "Suit les grandes entreprises qui quittent la Bourse par OPA ou retrait obligatoire, réduisant d'un coup leurs obligations de transparence publique envers les citoyens et les salariés.",
    signauxFaibles: [
      'OPA lancée par l’actionnaire majoritaire ou un fonds de Private Equity financée par un fort endettement.',
      'Disparition des publications trimestrielles détaillées et des documents d’enregistrement universels AMF.',
      'Transformation juridique ultérieure en SAS permettant de limiter la publicité de gouvernance.',
    ],
    sourcesOfficielles: 'AMF (avis d’offres publiques et retraits obligatoires), Euronext, RNE/INPI.',
    questionsCles: [
      'Quelles informations financières et sociales ne sont plus publiées depuis le retrait de la cote ?',
      'Comment l’endettement contracté pour racheter les actions en Bourse pèse-t-il sur l’entreprise ?',
    ],
    promptSpecialise:
      "Évalue les conséquences d'une sortie de Bourse (delisting) sur la transparence financière, la gouvernance et la charge de dette d'un grand groupe.",
  },
  {
    id: 28,
    axe: 3,
    axeLabel: "Finance de l'ombre, LBO & Souveraineté",
    titre: 'Indice de souveraineté industrielle (défense, énergie, santé)',
    resumeSimple:
      "Évalue les risques de perte de contrôle national ou européen sur des actifs critiques (énergie, santé, défense, semi-conducteurs, données) rachetés ou financés par des acteurs étrangers.",
    signauxFaibles: [
      'Cession d’une filiale stratégique ou d’un fournisseur clé à un fonds ou groupe soumis à des lois extraterritoriales.',
      'Engagement de maintien d’emplois ou de R&D limité à 2 ou 3 ans seulement lors de l’autorisation de Bercy.',
      'Dépendance critique à un prestataire cloud ou technologique non européen pour des données publiques.',
    ],
    sourcesOfficielles: 'Rapports annuels du contrôle IEF (Direction générale du Trésor), commissions d’enquête parlementaires.',
    questionsCles: [
      'Quelles conditions contraignantes le ministère de l’Économie a-t-il imposées dans le cadre du contrôle IEF ?',
      'Les engagements de souveraineté pris lors du rachat ont-ils fait l’objet d’un contrôle vérifié à 3 et 5 ans ?',
    ],
    promptSpecialise:
      "Analyse les enjeux de souveraineté industrielle, sanitaire ou technologique associés aux capitaux et contrats de l'entité étudiée.",
  },
  {
    id: 29,
    axe: 3,
    axeLabel: "Finance de l'ombre, LBO & Souveraineté",
    titre: 'Détecteur de « sale & leaseback » immobilier abusif (usines, EHPAD, cliniques)',
    resumeSimple:
      "Identifie la vente des murs d'une usine, d'une clinique ou d'un EHPAD pour encaisser du cash immédiat tout en imposant à l'établissement de payer ensuite des loyers lourds à perpétuité.",
    signauxFaibles: [
      'Scission entre une société d’exploitation (OpCo) et une société foncière immobilière (PropCo).',
      'Explosion de la ligne « loyers et charges locatives » dans le compte de résultat après un rachat.',
      'Fragilisation financière de l’exploitation en cas de baisse d’activité, tandis que la foncière reste protégée.',
    ],
    sourcesOfficielles: 'Rapports Sénat (EHPAD 2022, financiarisation de la santé 2024), comptes annuels (annexes engagements de crédit-bail et loyers).',
    questionsCles: [
      'Qui a encaissé le produit de la vente des murs immobiliers et à quoi cet argent a-t-il servi ?',
      'Quel pourcentage du chiffre d’affaires ou des dotations publiques part désormais dans le paiement des loyers ?',
    ],
    promptSpecialise:
      "Repère les montages de cession-bail (sale & leaseback) et la séparation OpCo/PropCo susceptibles d'affaiblir une structure productive ou de soins.",
  },
  {
    id: 30,
    axe: 3,
    axeLabel: "Finance de l'ombre, LBO & Souveraineté",
    titre: 'Observatoire des frais de gestion sans risque des gérants de fonds',
    resumeSimple:
      "Met en lumière la rémunération garantie des sociétés de gestion (1,5 % à 2 % par an sur les montants levés + frais de transaction) qui enrichit les gérants même si les entreprises souffrent.",
    signauxFaibles: [
      'Frais de gestion calculés sur le capital engagé plutôt que sur la performance réelle finale.',
      'Facturation additionnelle de « frais de suivi » (monitoring fees) directement aux entreprises rachetées.',
      'Fiscalité allégée sur les plus-values des gérants (carried interest) comparée aux revenus du travail.',
    ],
    sourcesOfficielles: 'Rapports AMF sur les frais des fonds non cotés, rapports parlementaires sur le carried interest.',
    questionsCles: [
      'Quel est le taux total de frais annuels prélevés (gestion, transaction, suivi) avant toute performance nette ?',
      'Les entreprises du portefeuille paient-elles des honoraires de conseil supplémentaires à leur propre fonds actionnaire ?',
    ],
    promptSpecialise:
      "Examine la structure de frais de gestion, de monitoring fees et de carried interest prélevés par les gérants financiers dans le dossier.",
  },

  // AXE 4 — Justice économique, Médias & Protection des sources (31 à 40)
  {
    id: 31,
    axe: 4,
    axeLabel: 'Justice économique, Médias & Protection des sources',
    titre: 'Observatoire des CJIP et plaider-coupable (PNF) vs chiffre d’affaires',
    resumeSimple:
      "Compare le montant des amendes négociées sans procès (CJIP / CRPC) au chiffre d'affaires et aux profits des groupes concernés, ainsi qu'au sort judiciaire des dirigeants.",
    signauxFaibles: [
      'Amende négociée représentant une faible fraction du bénéfice annuel ou du gain estimé de la fraude.',
      'Absence de condamnation pénale de personnes physiques parallèlement à une CJIP de plusieurs centaines de millions.',
      'Maintien de l’accès aux marchés publics grâce à l’absence d’inscription au casier judiciaire.',
    ],
    sourcesOfficielles: 'Registre officiel des CJIP de l’AFA, bilans annuels du Parquet National Financier (PNF).',
    questionsCles: [
      'Quel ratio représente l’amende CJIP par rapport au chiffre d’affaires annuel et au bénéfice net du groupe ?',
      'Des dirigeants personnes physiques ont-ils été poursuivis et jugés publiquement pour les mêmes faits ?',
    ],
    promptSpecialise:
      "Compare les sanctions négociées (CJIP/CRPC) à la taille financière de l'entreprise et analyse l'impact sur la transparence et la responsabilité individuelle.",
  },
  {
    id: 32,
    axe: 4,
    axeLabel: 'Justice économique, Médias & Protection des sources',
    titre: 'Chronomètre des enquêtes préliminaires financières enlisées',
    resumeSimple:
      "Suit la durée des enquêtes financières ouvertes par les parquets et le PNF, où les délais longs (parfois 5 à 10 ans) peuvent affaiblir la portée des procès ou mener à la prescription.",
    signauxFaibles: [
      'Enquête préliminaire ouverte depuis plus de 3 ans sans communication sur un renvoi ou un classement.',
      'Multiplication des recours procéduraux (QPC, nullités) retardant l’audience au fond de plusieurs années.',
      'Sous-effectif chronique documenté de la brigade financière et des magistrats spécialisés.',
    ],
    sourcesOfficielles: 'Rapports d’activité du PNF, rapports budgétaires Justice (Sénat / AN), décisions publiques de justice.',
    questionsCles: [
      'Combien d’années se sont écoulées depuis l’ouverture de l’enquête initiale et quel est le risque de prescription ?',
      'De quels moyens d’enquête spécialisés (assistants spécialisés, enquêteurs fiscaux) dispose la juridiction saisie ?',
    ],
    promptSpecialise:
      "Évalue la temporalité judiciaire du dossier en respectant strictement la présomption d'innocence et en identifiant les étapes procédurales publiques connues.",
  },
  {
    id: 33,
    axe: 4,
    axeLabel: 'Justice économique, Médias & Protection des sources',
    titre: "Carte de propriété des médias et conflits d'intérêts éditoriaux",
    resumeSimple:
      "Croise les dossiers économiques étudiés avec la propriété des journaux, chaînes TV et radios détenus par les mêmes milliardaires ou groupes industriels.",
    signauxFaibles: [
      'Un groupe impliqué dans une affaire financière ou une commande publique possède directement des médias nationaux.',
      'Traitement éditorial disproportionné ou silence remarqué sur une affaire concernant l’actionnaire ou ses partenaires.',
      'Pression sur les rédactions, départ de journalistes ou remise en cause de chartes déontologiques.',
    ],
    sourcesOfficielles: 'Commission d’enquête du Sénat sur la concentration des médias, rapports Arcom, carte des médias indépendants.',
    questionsCles: [
      'Quels titres de presse ou chaînes audiovisuelles appartiennent directement ou indirectement à l’actionnaire étudié ?',
      'Existe-t-il un droit d’agrément ou une société des journalistes protégeant l’indépendance de la rédaction ?',
    ],
    promptSpecialise:
      "Identifie les liens capitalistiques entre les acteurs économiques du dossier et les groupes de médias français, ainsi que les enjeux de pluralisme.",
  },
  {
    id: 34,
    axe: 4,
    axeLabel: 'Justice économique, Médias & Protection des sources',
    titre: 'Détecteur de « trous noirs médiatiques » (presse étrangère vs France)',
    resumeSimple:
      "Repère les affaires françaises abondamment documentées par la justice ou la presse étrangère (Financial Times, Bloomberg, presse suisse ou allemande) mais peu couvertes en France.",
    signauxFaibles: [
      'Sanction ou procédure majeure publiée par le DOJ, le SFO ou un régulateur européen passant inaperçue en France.',
      'Absence de reprise d’une enquête publique étrangère impliquant un grand annonceur publicitaire français.',
      'Décalage de plusieurs mois entre la révélation à l’étranger et le débat parlementaire français.',
    ],
    sourcesOfficielles: 'Communiqués DOJ / SFO / SEC, registres européens (ESMA, Commission européenne), archives de presse internationale.',
    questionsCles: [
      'Quelles informations publiques déjà disponibles à l’étranger (États-Unis, Royaume-Uni, Suisse, UE) manquent dans le débat français ?',
      'Quels annonceurs ou propriétaires de médias pourraient expliquer une couverture limitée ?',
    ],
    promptSpecialise:
      "Propose des pistes de recoupement auprès des régulateurs et sources publiques étrangères (DOJ, SFO, SEC, registres UE) pour combler les angles morts nationaux.",
  },
  {
    id: 35,
    axe: 4,
    axeLabel: 'Justice économique, Médias & Protection des sources',
    titre: 'Veille des procédures-bâillons (SLAPP) contre journalistes et syndicalistes',
    resumeSimple:
      "Repère les poursuites judiciaires abusives (diffamation, dénigrement commercial, secret des affaires) visant à intimider ou ruiner financièrement ceux qui enquêtent sur des intérêts puissants.",
    signauxFaibles: [
      'Assignations multiples devant le tribunal de commerce (dénigrement) plutôt que le droit de la presse plus protecteur.',
      'Demandes de dommages et intérêts disproportionnées par rapport aux ressources d’un média indépendant ou d’une ONG.',
      'Invocation extensive de la loi sur le secret des affaires pour empêcher la publication d’informations d’intérêt général.',
    ],
    sourcesOfficielles: 'Directive européenne anti-SLAPP (2024/1069), jurisprudence Cour européenne des droits de l’homme (CEDH art. 10), Maison des Lanceurs d’Alerte.',
    questionsCles: [
      'L’acteur visé a-t-il multiplié les procédures judiciaires ensuite rejetées contre des journalistes, ONG ou lanceurs d’alerte ?',
      'Les protections européennes anti-SLAPP et l’exception d’intérêt général du secret des affaires s’appliquent-elles ?',
    ],
    promptSpecialise:
      "Identifie les précautions juridiques (contradictoire, vérification des sources, prudence rédactionnelle) nécessaires pour publier une enquête rigoureuse et résister aux procédures-bâillons.",
  },
  {
    id: 36,
    axe: 4,
    axeLabel: 'Justice économique, Médias & Protection des sources',
    titre: "Boussole légale des lanceurs d'alerte (loi Waserman, 100 % local)",
    resumeSimple:
      "Rappelle le cadre légal protecteur issu de la loi Waserman du 21 mars 2022 : qui est protégé, quels canaux utiliser (interne, externe, public) et quelles précautions informatiques prendre.",
    signauxFaibles: [
      'Risque d’exposition directe si une alerte est envoyée depuis une messagerie ou un ordinateur d’entreprise.',
      'Méconnaissance du droit de saisir directement une autorité externe (Défenseur des droits, AFA, PNF, AMF) sans passer par sa hiérarchie.',
      'Présence de métadonnées cachées dans les documents bureautiques ou PDF transmis.',
    ],
    sourcesOfficielles: 'Loi n° 2022-401 du 21 mars 2022 (loi Waserman), Défenseur des droits, Maison des Lanceurs d’Alerte.',
    questionsCles: [
      'Les 4 conditions légales de protection (personne physique, bonne foi, absence de contrepartie financière, connaissance personnelle/pro) sont-elles réunies ?',
      'Quelle autorité externe compétente (Défenseur des droits, AFA, AMF, PNF) faut-il saisir en priorité ?',
    ],
    promptSpecialise:
      "Rappelle de façon pédagogique et sans fournir de conseil d'avocat individualisé les principes de protection de la loi Waserman et les autorités compétentes à contacter.",
  },
  {
    id: 37,
    axe: 4,
    axeLabel: 'Justice économique, Médias & Protection des sources',
    titre: 'Générateur de demandes CADA (accès aux documents administratifs cachés)',
    resumeSimple:
      "Active le droit constitutionnel et légal de tout citoyen d'obtenir des documents publics (contrats, études payées par l'État, grilles de subvention, rapports d'inspection) sous 1 mois.",
    signauxFaibles: [
      'Refus implicite (silence de l’administration au bout d’un mois) ouvrant automatiquement le droit de saisir la CADA.',
      'Invocation abusive du « secret des affaires » pour masquer le montant global ou l’objet d’un contrat financé par l’impôt.',
      'Document existant déjà sous forme numérique mais non mis en ligne volontairement.',
    ],
    sourcesOfficielles: 'Code des relations entre le public et l’administration (CRPA, art. L.300-1, L.311-1, L.311-6), cada.fr.',
    questionsCles: [
      'Quels documents administratifs précis (conventions, annexes financières, rapports finaux, PV de jury) peuvent être demandés via la CADA ?',
      'Quelles mentions relèvent légitimement d’une occultation partielle (vie privée) sans justifier le refus du reste du document ?',
    ],
    promptSpecialise:
      "Liste les documents administratifs précis à demander en priorité via une demande CADA (CRPA) pour vérifier les faits sur ce dossier.",
  },
  {
    id: 38,
    axe: 4,
    axeLabel: 'Justice économique, Médias & Protection des sources',
    titre: 'Croisement sanctions internationales (DOJ, SFO, Banque mondiale) et marchés français',
    resumeSimple:
      "Vérifie si une entreprise sanctionnée ou exclue par la Banque mondiale ou des justices étrangères continue de remporter librement des marchés publics ou des aides en France.",
    signauxFaibles: [
      'Société ou filiale figurant sur la liste d’exclusion (Debarred Firms) de la Banque mondiale.',
      'Accord DPA américain ou britannique pour corruption non relayé dans les critères d’attribution en France.',
      'Changement de raison sociale ou recours à une filiale sœur pour continuer à répondre aux appels d’offres.',
    ],
    sourcesOfficielles: 'World Bank Listing of Ineligible Firms, OpenSanctions, DOJ, SFO, BOAMP.',
    questionsCles: [
      'L’entreprise ou une de ses filiales a-t-elle fait l’objet d’une sanction ou exclusion internationale au cours des 5 dernières années ?',
      'L’acheteur public français a-t-il vérifié les motifs d’exclusion facultatifs prévus par le Code de la commande publique ?',
    ],
    promptSpecialise:
      "Propose les bases internationales (DOJ, SFO, Banque mondiale, OpenSanctions) à croiser avec les marchés publics français attribués au groupe.",
  },
  {
    id: 39,
    axe: 4,
    axeLabel: 'Justice économique, Médias & Protection des sources',
    titre: 'Détecteur de comptes annuels cachés ou déposés en retard',
    resumeSimple:
      "Signale les entreprises ou holdings qui ne déposent pas leurs comptes annuels au greffe malgré l'obligation légale, ou qui demandent une option de confidentialité.",
    signauxFaibles: [
      'Absence de chiffres financiers récents dans l’API Recherche d’Entreprises malgré une taille importante.',
      'Retard systématique de dépôt au greffe pour payer une petite amende plutôt que révéler ses marges ou sa dette.',
      'Recours à la société en nom collectif (SNC) ou à la domiciliation à l’étranger pour éviter la publicité des comptes.',
    ],
    sourcesOfficielles: 'API Recherche d’Entreprises, RNE / INPI (data.inpi.fr), greffes des tribunaux de commerce.',
    questionsCles: [
      'L’absence de comptes publics résulte-t-elle d’une option légale de confidentialité (PME) ou d’un non-dépôt caractérisé ?',
      'Des injonctions de dépôt ont-elles été prononcées par le président du tribunal de commerce ?',
    ],
    promptSpecialise:
      "Explique ce que signifie l'absence de comptes publiés dans l'API Entreprises (distinction confidentialité légale / non-dépôt) et comment vérifier au RNE/INPI.",
  },
  {
    id: 40,
    axe: 4,
    axeLabel: 'Justice économique, Médias & Protection des sources',
    titre: "Carnet d'enquête 100 % local sans aucun serveur",
    resumeSimple:
      "Garantit que les notes, pistes, chronologies et graphes d'un journaliste, citoyen ou enquêteur restent strictement dans son navigateur (localStorage) sans transiter par aucun serveur tiers.",
    signauxFaibles: [
      'Risque de fuite de sources si des brouillons sensibles sont hébergés sur des clouds grand public non chiffrés.',
      'Nécessité de séparer dans ses notes ce qui est sourcé et prouvé de ce qui reste une hypothèse de travail.',
      'Besoin d’exporter localement un dossier propre (JSON de sauvegarde ou HTML/PDF imprimable) et de pouvoir tout effacer en 1 clic.',
    ],
    sourcesOfficielles: 'Stockage local du navigateur (localStorage), onglet Carnet & Graphe et tiroir Réglages.',
    questionsCles: [
      'Toutes les notes sensibles sont-elles conservées hors cloud et sauvegardées localement de façon maîtrisée ?',
      'Chaque fait conservé dans le carnet comporte-t-il sa source exacte et vérifiable ?',
    ],
    promptSpecialise:
      "Structure les informations du dossier de façon prête à être classée dans un carnet d'enquête local (séparation stricte faits sourcés / pistes à vérifier).",
  },

  // AXE 5 — Moteur d'aide à l'enquête & Transparence (41 à 50)
  {
    id: 41,
    axe: 5,
    axeLabel: "Moteur d'aide à l'enquête & Transparence",
    titre: "Moteur de pistes d'enquête priorisées (combinaison de signaux faibles)",
    resumeSimple:
      "Croise plusieurs signaux factuels (holding dirigeante + comptes absents + marchés publics + juridiction sensible) pour hiérarchiser les vérifications les plus utiles.",
    signauxFaibles: [
      'Accumulation de 3 signaux faibles indépendants sur une même entité ou un même contrat public.',
      'Disproportion entre des effectifs quasi nuls et des montants importants de contrats ou subventions.',
      'Convergence temporelle entre création de société, nomination et attribution financière.',
    ],
    sourcesOfficielles: 'Croisement API Entreprises + BOAMP + RNE + HATVP + rapports publics.',
    questionsCles: [
      'Quelle est la toute première vérification documentaire simple qui permet de confirmer ou d’écarter le signal faible ?',
      'Quelles sources publiques officielles permettent de recouper les trois signaux identifiés ?',
    ],
    promptSpecialise:
      "Hiérarchise 5 pistes de vérification concrètes par ordre d'impact et de facilité d'accès aux preuves publiques.",
  },
  {
    id: 42,
    axe: 5,
    axeLabel: "Moteur d'aide à l'enquête & Transparence",
    titre: "Générateur de 10 questions d'audition / interview contradictoire",
    resumeSimple:
      "Prépare des questions factuelles, précises et sourcées destinées à une audition parlementaire, un échange contradictoire journalistique ou une enquête administrative.",
    signauxFaibles: [
      'Questions trop vagues permettant des réponses de communication sans engagement chiffré.',
      'Absence de respect du principe du contradictoire avant toute publication journalistique.',
      'Manque de pièces datées à soumettre directement à l’interlocuteur lors de l’audition.',
    ],
    sourcesOfficielles: 'Charte de Munich (déontologie journalistique), règlement des commissions d’enquête parlementaires.',
    questionsCles: [
      'Chaque question repose-t-elle sur une date, un chiffre ou un document public vérifiable ?',
      'Un délai raisonnable de réponse contradictoire a-t-il été laissé à la personne ou l’entreprise concernée ?',
    ],
    promptSpecialise:
      "Rédige 10 questions d'audition ou d'interview contradictoire chirurgicales, courtoises, strictement factuelles et impossibles à esquiver par un simple élément de langage.",
  },
  {
    id: 43,
    axe: 5,
    axeLabel: "Moteur d'aide à l'enquête & Transparence",
    titre: 'Feuille de route adaptée au rôle (Journaliste / Police / Parlementaire / Citoyen)',
    resumeSimple:
      "Adapte les démarches légales et opérationnelles selon qui enquête : CADA et contradictoire pour un journaliste, réquisitions pour la police, amendements et auditions pour un élu, veille locale pour un citoyen.",
    signauxFaibles: [
      'Confusion entre les pouvoirs d’enquête judiciaire, le contrôle parlementaire et le droit d’accès citoyen.',
      'Outils publics gratuits (CADA, questions écrites, data.gouv.fr) souvent sous-utilisés.',
      'Manque de méthode étape par étape pour passer d’une intuition à un dossier solide.',
    ],
    sourcesOfficielles: 'CRPA (CADA), Code de procédure pénale, Règlements de l’Assemblée nationale et du Sénat.',
    questionsCles: [
      'Quels leviers juridiques spécifiques mon profil m’autorise-t-il à activer dès aujourd’hui ?',
      'À quelle institution compétente transmettre les éléments une fois documentés ?',
    ],
    promptSpecialise:
      "Établis une feuille de route opérationnelle en 4 étapes strictement adaptée au profil d'enquêteur sélectionné et dans le respect total du cadre légal français.",
  },
  {
    id: 44,
    axe: 5,
    axeLabel: "Moteur d'aide à l'enquête & Transparence",
    titre: 'Séparation stricte « Faits publics sourcés / Pistes à vérifier »',
    resumeSimple:
      "Impose une cloison étanche entre ce qui est officiellement établi (jugement, rapport, registre) et ce qui reste une hypothèse d'enquête soumise à la présomption d'innocence.",
    signauxFaibles: [
      'Mélange dangereux entre soupçons, enquêtes en cours et condamnations définitives.',
      'Confusion entre un montage légal contesté politiquement et une infraction pénale.',
      'Absence de citation précise de la date et de la source de chaque chiffre avancé.',
    ],
    sourcesOfficielles: 'Article 9-1 du Code civil (présomption d’innocence), loi du 29 juillet 1881 sur la liberté de la presse.',
    questionsCles: [
      'Ce dossier relève-t-il d’une condamnation définitive, d’une CJIP sans aveu, d’un rapport officiel, d’un mécanisme légal ou d’une enquête en cours ?',
      'Chaque affirmation est-elle reliée à une source primaire publique vérifiable ?',
    ],
    promptSpecialise:
      "Sépare impérativement ta réponse en deux blocs étanches : 1) Faits publics sourcés présents dans les données fournies, 2) Pistes d'enquête à vérifier sous présomption d'innocence.",
  },
  {
    id: 45,
    axe: 5,
    axeLabel: "Moteur d'aide à l'enquête & Transparence",
    titre: 'Analyseur local de rapports, conventions et bilans collés ou importés',
    resumeSimple:
      "Extrait instantanément en local (sans clé API et sans envoi réseau) les montants, SIREN/SIRET cliquables, juridictions sensibles et mots-clés de montages financiers d'un texte ou fichier.",
    signauxFaibles: [
      'Mention discrète d’une filiale au Luxembourg, au Delaware ou en Irlande en note de bas de page d’un rapport.',
      'Numéros SIREN cités dans un contrat public permettant de vérifier immédiatement les dirigeants et comptes.',
      'Termes révélateurs (redevances, LBO, sale & leaseback, avenant, sans mise en concurrence) noyés dans 80 pages.',
    ],
    sourcesOfficielles: 'Outil Analyseur local de documents (onglet Boîte à outils — 100 % navigateur).',
    questionsCles: [
      'Quels SIREN/SIRET et quelles juridictions étrangères apparaissent dans le document importé ?',
      'Quels montants clés méritent un recoupement immédiat avec les registres officiels ?',
    ],
    promptSpecialise:
      "Synthétise les entités, montants, juridictions sensibles et clauses financières clés repérés dans le document fourni.",
  },
  {
    id: 46,
    axe: 5,
    axeLabel: "Moteur d'aide à l'enquête & Transparence",
    titre: 'Comparateur de similitudes textuelles (amendement vs note de lobby)',
    resumeSimple:
      "Mesure objectivement le pourcentage de séquences de 4 mots identiques (n-grammes) entre un texte public et un document privé ou de lobby, avec surlignage visuel immédiat.",
    signauxFaibles: [
      'Taux de recouvrement supérieur à 15–20 % sur des passages techniques ou des exposés des motifs.',
      'Reprise mot pour mot d’expressions rares, d’exemples chiffrés ou de formulations juridiques spécifiques.',
      'Coïncidence entre la date de diffusion d’une note sectorielle et le dépôt d’un amendement.',
    ],
    sourcesOfficielles: 'Outil Comparateur anti-lobby (onglet Boîte à outils — calcul local par 4-grammes).',
    questionsCles: [
      'Les passages communs relèvent-ils de formules juridiques standard ou d’un copier-coller d’arguments spécifiques ?',
      'Quel représentant d’intérêts déclaré à la HATVP a produit le document d’origine ?',
    ],
    promptSpecialise:
      "Analyse les similitudes repérées entre un texte public et une note externe en distinguant formules légales banales et reprises d'arguments spécifiques.",
  },
  {
    id: 47,
    axe: 5,
    axeLabel: "Moteur d'aide à l'enquête & Transparence",
    titre: 'Conseil multi-IA réel via OpenRouter (zéro simulation)',
    resumeSimple:
      "Interroge en parallèle plusieurs modèles d'IA réels (avec la propre clé API de l'utilisateur) sous 4 angles complémentaires : Audit financier, Droit public, Investigation, Vulgarisation.",
    signauxFaibles: [
      'Divergence entre deux modèles IA signalant une zone d’incertitude nécessitant une vérification humaine directe.',
      'Risque d’hallucination si l’IA n’est pas strictement ancrée dans les données Open Data réelles injectées.',
      'Nécessité de conserver la transparence sur le modèle exact appelé, le statut HTTP et la latence.',
    ],
    sourcesOfficielles: 'API OpenRouter / Mistral / Gemini (BYOK, clé stockée uniquement dans le navigateur).',
    questionsCles: [
      'Quelles pistes convergent entre les différents angles d’analyse (financier, juridique, journalistique) ?',
      'Quelles affirmations doivent être vérifiées manuellement dans les registres officiels avant toute reprise ?',
    ],
    promptSpecialise:
      "Croise les angles audit financier, droit public, investigation et vulgarisation en t'appuyant exclusivement sur les données fournies sans jamais inventer de faits.",
  },
  {
    id: 48,
    axe: 5,
    axeLabel: "Moteur d'aide à l'enquête & Transparence",
    titre: 'Export propre et horodaté de Dossier de rédaction / saisine (HTML imprimable)',
    resumeSimple:
      "Compile en un clic un dossier autonome, horodaté et imprimable en PDF contenant les fiches, faits sourcés, pistes, frise 90 jours, relations et rappels déontologiques.",
    signauxFaibles: [
      'Dispersion des preuves, URLs et dates dans des fichiers épars rendant la relecture juridique difficile.',
      'Oubli des mentions légales de présomption d’innocence lors d’un partage interne en rédaction.',
      'Besoin d’un document propre, sans script externe ni traceur, archivé localement.',
    ],
    sourcesOfficielles: 'Exportateur HTML/PDF autonome intégré dans l’onglet Carnet & Graphe.',
    questionsCles: [
      'Chaque fait inscrit dans le dossier exporté est-il accompagné de sa source et de sa date ?',
      'Les pistes non encore vérifiées sont-elles clairement distinguées des faits établis ?',
    ],
    promptSpecialise:
      "Prépare une synthèse structurée et horodatée prête à être intégrée dans un dossier de rédaction ou une note de saisine.",
  },
  {
    id: 49,
    axe: 5,
    axeLabel: "Moteur d'aide à l'enquête & Transparence",
    titre: 'Mode « Grand Public » (histoire résumée en 5 points sans jargon)',
    resumeSimple:
      "Transforme une enquête financière complexe en un récit clair de 5 points simples : qui est impliqué, comment l'argent circule, qui paie la facture et quel est le statut officiel.",
    signauxFaibles: [
      'Opacité technique servant involontairement ou volontairement à décourager l’attention citoyenne.',
      'Confusion entre chiffres annuels, cumulés et valorisations boursières.',
      'Absence d’explication claire sur l’impact concret pour les impôts et les services publics.',
    ],
    sourcesOfficielles: 'Fiches Histoires en 30 secondes + Traducteur anti-jargon.',
    questionsCles: [
      'Un citoyen sans formation financière comprend-il en moins d’une minute qui profite et qui paie ?',
      'Les ordres de grandeur sont-ils ramenés à des repères concrets et vérifiés ?',
    ],
    promptSpecialise:
      "Rédige un résumé en 5 points limpides pour le grand public, sans aucun jargon financier non expliqué, en précisant exactement le statut juridique.",
  },
  {
    id: 50,
    axe: 5,
    axeLabel: "Moteur d'aide à l'enquête & Transparence",
    titre: 'Journal de transparence des sources et rappel déontologique permanent',
    resumeSimple:
      "Maintient une traçabilité rigoureuse de toutes les sources primaires consultées (API de l'État, rapports, jugements) et rappelle systématiquement la présomption d'innocence.",
    signauxFaibles: [
      'Citation d’un chiffre de seconde main sans avoir vérifié le rapport officiel d’origine.',
      'Oubli de mettre à jour le statut juridique après un appel, une cassation ou un non-lieu.',
      'Présentation d’une hypothèse d’enquête ou d’une réponse IA comme un fait établi.',
    ],
    sourcesOfficielles: 'Légifrance, Cour des comptes, Sénat, Assemblée nationale, AFA, HATVP, Annuaire des Entreprises.',
    questionsCles: [
      'Ai-je consulté et archivé la source primaire officielle pour chaque montant et chaque date cités ?',
      'Le statut juridique exact (condamnation définitive, CJIP sans aveu, rapport officiel, mécanisme légal ou enquête en cours) est-il affiché sans ambiguïté ?',
    ],
    promptSpecialise:
      "Vérifie la rigueur déontologique de la synthèse : liste les sources primaires à contrôler et signale toute affirmation nécessitant un contradictoire ou une réserve juridique.",
  },
];
