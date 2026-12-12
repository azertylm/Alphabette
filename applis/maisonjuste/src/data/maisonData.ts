import { MaisonJusteState } from '../types';

export interface StandbyDevice {
  id: string;
  label: string;
  watts: number;
  hoursPerDay: number;
  multipriseCompatible: boolean;
  savableHoursPerDay: number;
  note: string;
}

export const STANDBY_DEVICES: StandbyDevice[] = [
  {
    id: 'box-internet',
    label: 'Box internet et boîtier fibre',
    watts: 14,
    hoursPerDay: 24,
    multipriseCompatible: true,
    savableHoursPerDay: 8,
    note: 'Peut être coupée la nuit (8 h) si vous n’avez pas de téléphone fixe ou de téléassistance dessus.',
  },
  {
    id: 'decodeur-tv',
    label: 'Décodeur TV',
    watts: 12,
    hoursPerDay: 20,
    multipriseCompatible: true,
    savableHoursPerDay: 18,
    note: 'Reste souvent tiède même éteint à la télécommande : idéal sur une multiprise à interrupteur.',
  },
  {
    id: 'tv-recente',
    label: 'Téléviseur récent en veille',
    watts: 2,
    hoursPerDay: 20,
    multipriseCompatible: true,
    savableHoursPerDay: 18,
    note: 'Faible veille individuellement, facile à couper avec le décodeur.',
  },
  {
    id: 'tv-ancienne',
    label: 'Ancien téléviseur en veille',
    watts: 10,
    hoursPerDay: 20,
    multipriseCompatible: true,
    savableHoursPerDay: 18,
    note: 'Les modèles de plus de 10 ans consomment sensiblement plus en veille.',
  },
  {
    id: 'console-jeux',
    label: 'Console de jeux en veille rapide',
    watts: 12,
    hoursPerDay: 22,
    multipriseCompatible: true,
    savableHoursPerDay: 20,
    note: 'Le mode démarrage instantané maintient la console presque active en permanence.',
  },
  {
    id: 'pc-fixe',
    label: 'Ordinateur fixe et écran en veille',
    watts: 8,
    hoursPerDay: 18,
    multipriseCompatible: true,
    savableHoursPerDay: 16,
    note: 'Éteindre complètement l’ordinateur puis couper la multiprise du bureau.',
  },
  {
    id: 'imprimante',
    label: 'Imprimante restée allumée',
    watts: 5,
    hoursPerDay: 24,
    multipriseCompatible: true,
    savableHoursPerDay: 23,
    note: 'Brancher uniquement au besoin ou sur la multiprise du bureau.',
  },
  {
    id: 'micro-ondes',
    label: 'Micro-ondes avec horloge allumée',
    watts: 3,
    hoursPerDay: 24,
    multipriseCompatible: true,
    savableHoursPerDay: 22,
    note: 'L’affichage lumineux fonctionne toute l’année pour quelques minutes de chauffe par jour.',
  },
  {
    id: 'cafetiere',
    label: 'Cafetière ou machine à expresso en veille',
    watts: 4,
    hoursPerDay: 22,
    multipriseCompatible: true,
    savableHoursPerDay: 21,
    note: 'Couper l’interrupteur principal ou débrancher après le café du matin.',
  },
  {
    id: 'enceinte-connectee',
    label: 'Enceinte connectée',
    watts: 3,
    hoursPerDay: 24,
    multipriseCompatible: true,
    savableHoursPerDay: 16,
    note: 'En écoute permanente ; facile à couper la nuit ou lors des absences.',
  },
  {
    id: 'chargeurs',
    label: 'Chargeurs restés branchés à vide',
    watts: 1,
    hoursPerDay: 20,
    multipriseCompatible: true,
    savableHoursPerDay: 20,
    note: 'Peu par chargeur, mais accumulés dans plusieurs pièces cela finit par compter.',
  },
  {
    id: 'radiateur-veille',
    label: 'Radiateur électrique en veille électronique',
    watts: 2,
    hoursPerDay: 24,
    multipriseCompatible: false,
    savableHoursPerDay: 0,
    note: 'Hors saison de chauffe, couper au disjoncteur dédié ou sur l’interrupteur arrêt complet.',
  },
  {
    id: 'deuxieme-frigo',
    label: 'Deuxième réfrigérateur peu rempli (garage, cave)',
    watts: 35,
    hoursPerDay: 24,
    multipriseCompatible: false,
    savableHoursPerDay: 0,
    note: 'Puissance moyenne lissée (~305 kWh/an). Le débrancher lorsqu’il ne sert pas économise beaucoup.',
  },
  {
    id: 'seche-serviettes',
    label: 'Sèche-serviettes oublié ou laissé en marche continue',
    watts: 25,
    hoursPerDay: 24,
    multipriseCompatible: false,
    savableHoursPerDay: 0,
    note: 'Équivalent moyen sur l’année lorsqu’il tourne trop longtemps chaque jour (~220 kWh/an).',
  },
];

export interface ApplianceCostPreset {
  id: string;
  name: string;
  watts: number;
  defaultDurationMinutes: number;
  defaultUsesPerWeek: number;
  benchmark: string;
}

export const APPLIANCE_COST_PRESETS: ApplianceCostPreset[] = [
  {
    id: 'radiateur-1500',
    name: 'Radiateur électrique (1 500 W)',
    watts: 1500,
    defaultDurationMinutes: 180,
    defaultUsesPerWeek: 7,
    benchmark: 'C’est l’un des appareils les plus coûteux : 3 h par jour pendant 5 mois d’hiver représentent environ 170 € (à 0,25 €/kWh).',
  },
  {
    id: 'four',
    name: 'Four électrique (2 200 W)',
    watts: 2200,
    defaultDurationMinutes: 45,
    defaultUsesPerWeek: 4,
    benchmark: 'Éviter le préchauffage trop long et éteindre 5 min avant la fin utilise la chaleur déjà dans le four.',
  },
  {
    id: 'lave-linge-60',
    name: 'Lave-linge à 60 °C (cycle ~1,2 kWh)',
    watts: 1200,
    defaultDurationMinutes: 60,
    defaultUsesPerWeek: 4,
    benchmark: 'Passer de 60 °C à 30 °C divise par presque 3 la dépense d’électricité : environ 40 € économisés par an (4 lessives par semaine, à 0,25 €/kWh).',
  },
  {
    id: 'lave-linge-30',
    name: 'Lave-linge à 30 °C (cycle ~0,4 kWh)',
    watts: 400,
    defaultDurationMinutes: 60,
    defaultUsesPerWeek: 4,
    benchmark: 'L’essentiel de l’énergie sert à chauffer l’eau : à 30 °C, les lessives modernes lavent très bien au quotidien.',
  },
  {
    id: 'seche-linge',
    name: 'Sèche-linge (2 500 W)',
    watts: 2500,
    defaultDurationMinutes: 60,
    defaultUsesPerWeek: 3,
    benchmark: 'Sécher sur un étendoir dès que la météo le permet économise autour de 90 € à 100 € par an (3 cycles par semaine, à 0,25 €/kWh).',
  },
  {
    id: 'bouilloire',
    name: 'Bouilloire électrique (2 000 W)',
    watts: 2000,
    defaultDurationMinutes: 4,
    defaultUsesPerWeek: 14,
    benchmark: 'Ne chauffer que la quantité d’eau utile (une ou deux tasses) réduit directement le temps de chauffe.',
  },
  {
    id: 'lave-vaisselle',
    name: 'Lave-vaisselle programme Éco (cycle ~1 kWh)',
    watts: 1000,
    defaultDurationMinutes: 60,
    defaultUsesPerWeek: 5,
    benchmark: 'Le mode Éco dure plus longtemps mais chauffe moins l’eau : il consomme moins qu’un programme rapide.',
  },
  {
    id: 'clim-mobile',
    name: 'Climatiseur mobile (1 200 W)',
    watts: 1200,
    defaultDurationMinutes: 240,
    defaultUsesPerWeek: 7,
    benchmark: 'Un climatiseur mobile coûte environ 25 fois plus cher à faire tourner qu’un simple ventilateur.',
  },
  {
    id: 'ventilateur',
    name: 'Ventilateur sur pied (45 W)',
    watts: 45,
    defaultDurationMinutes: 240,
    defaultUsesPerWeek: 7,
    benchmark: 'Très économe : 4 heures par jour coûtent moins de 5 centimes par jour (à 0,25 €/kWh).',
  },
  {
    id: 'ampoule-led',
    name: 'Ampoule LED (9 W)',
    watts: 9,
    defaultDurationMinutes: 240,
    defaultUsesPerWeek: 7,
    benchmark: 'Une ampoule LED consomme environ 6 à 8 fois moins qu’une ancienne ampoule à filament ou halogène.',
  },
  {
    id: 'chauffe-eau',
    name: 'Chauffe-eau électrique 200 L (chauffe journalière)',
    watts: 2000,
    defaultDurationMinutes: 180,
    defaultUsesPerWeek: 7,
    benchmark: 'Réglé entre 55 °C et 60 °C et détartré régulièrement, il dure plus longtemps et consomme moins.',
  },
  {
    id: 'fer-repasser',
    name: 'Fer à repasser (1 400 W en moyenne)',
    watts: 1400,
    defaultDurationMinutes: 45,
    defaultUsesPerWeek: 2,
    benchmark: 'Puissance moyenne réelle (thermostat qui coupe par cycles) : ~1 400 W sur la durée du repassage.',
  },
  {
    id: 'aspirateur',
    name: 'Aspirateur traîneau (750 W)',
    watts: 750,
    defaultDurationMinutes: 30,
    defaultUsesPerWeek: 2,
    benchmark: 'Un sac ou un filtre propre préserve la puissance d’aspiration et évite au moteur de forcer.',
  },
  {
    id: 'plaque-induction',
    name: 'Plaque à induction (un foyer moyen)',
    watts: 1600,
    defaultDurationMinutes: 30,
    defaultUsesPerWeek: 10,
    benchmark: 'Poser un couvercle sur la casserole économise environ 25 % à 30 % d’énergie à chaque cuisson.',
  },
  {
    id: 'congelateur',
    name: 'Congélateur indépendant (moyenne continue)',
    watts: 35,
    defaultDurationMinutes: 1440,
    defaultUsesPerWeek: 7,
    benchmark: '3 mm de givre augmentent la consommation d’environ 30 % : un dégivrage par an paie vite.',
  },
  {
    id: 'ordinateur',
    name: 'Ordinateur portable ou fixe léger (80 W)',
    watts: 80,
    defaultDurationMinutes: 180,
    defaultUsesPerWeek: 7,
    benchmark: 'Un ordinateur portable consomme généralement 3 à 4 fois moins qu’un gros ordinateur de bureau.',
  },
];

export interface RepairDiagnosticItem {
  id: string;
  name: string;
  extraWarning?: string;
  checks: { title: string; detail: string }[];
}

export const REPAIR_DIAGNOSTICS: RepairDiagnosticItem[] = [
  {
    id: 'lave-linge',
    name: 'Lave-linge',
    checks: [
      {
        title: 'Nettoyer le filtre de vidange en bas de façade',
        detail: 'Placez une serviette et un plat peu profond : pièces, boutons ou mouchoirs bloquent souvent la vidange.',
      },
      {
        title: 'Vérifier le tuyau d’arrivée d’eau et le robinet',
        detail: 'Assurez-vous que le robinet est bien ouvert et que le tuyau n’est pas plié derrière la machine.',
      },
      {
        title: 'Nettoyer le joint de hublot et le bac à lessive',
        detail: 'Les résidus de lessive gênent la fermeture ou créent des odeurs et fuites légères.',
      },
      {
        title: 'Contrôler le verrouillage de la porte et l’équilibre',
        detail: 'Une porte mal claquée ou un linge trop lourd d’un seul côté empêche l’essorage de démarrer.',
      },
      {
        title: 'Tester la prise murale et le disjoncteur',
        detail: 'Branchez une simple lampe sur la même prise pour vérifier si le courant arrive bien.',
      },
    ],
  },
  {
    id: 'lave-vaisselle',
    name: 'Lave-vaisselle',
    checks: [
      {
        title: 'Retirer et rincer le filtre en fond de cuve',
        detail: 'Un filtre encrassé provoque de la vaisselle sale, une mauvaise vidange ou un code d’erreur.',
      },
      {
        title: 'Vérifier que les bras d’aspersion tournent librement',
        detail: 'Un manche de casserole ou un pépin coincé dans une buse bloque l’arrosage.',
      },
      {
        title: 'Contrôler le sel régénérant et le liquide de rinçage',
        detail: 'Une eau calcaire laisse des traces blanches et encrasse progressivement les circuits.',
      },
      {
        title: 'Vérifier les tuyaux d’arrivée et d’évacuation',
        detail: 'Inspectez sous l’évier que le tuyau de vidange n’est ni pincé ni bouché au niveau du siphon.',
      },
      {
        title: 'Essuyer le joint de porte et réinitialiser',
        detail: 'Nettoyez le pourtour au chiffon humide, puis débranchez 2 minutes avant de rebrancher.',
      },
    ],
  },
  {
    id: 'refrigerateur',
    name: 'Réfrigérateur / congélateur',
    checks: [
      {
        title: 'Dépoussiérer la grille arrière (condenseur)',
        detail: 'Appareil débranché, aspirez délicatement la poussière à l’arrière : le moteur force moins et refroidit mieux.',
      },
      {
        title: 'Vérifier l’étanchéité du joint de porte',
        detail: 'Coincez une feuille de papier dans la porte fermée : si elle glisse sans résistance, nettoyez ou remplacez le joint.',
      },
      {
        title: 'Déboucher le petit trou d’évacuation d’eau au fond',
        detail: 'Si de l’eau stagne sous le bac à légumes, débouchez doucement l’orifice avec un coton-tige ou un cure-pipe.',
      },
      {
        title: 'Dégivrer dès qu’il y a plus de 3 mm de givre',
        detail: 'Une couche de glace isole le froid et fait tourner le compresseur presque sans arrêt.',
      },
      {
        title: 'Laisser 5 cm d’air à l’arrière et contrôler le thermostat',
        detail: 'Vérifiez que la molette n’a pas été décalée par inadvertance (visez ~4 °C au frigo, -18 °C au congélateur).',
      },
    ],
  },
  {
    id: 'cafetiere',
    name: 'Cafetière / machine à café',
    checks: [
      {
        title: 'Faire un détartrage complet',
        detail: 'Le tartre est la cause numéro 1 des machines qui coulent lentement, fuient ou ne chauffent plus assez.',
      },
      {
        title: 'Vérifier le bon emboîtement du réservoir d’eau',
        detail: 'Un réservoir légèrement de travers empêche la pompe d’aspirer l’eau.',
      },
      {
        title: 'Nettoyer la buse de sortie et le porte-filtre',
        detail: 'Les fines particules de marc bloquent vite les petits orifices.',
      },
      {
        title: 'Inspecter le joint du réservoir ou du percolateur',
        detail: 'S’il est sec ou encrassé de calcaire, rincez-le à l’eau tiède sans produit abrasif.',
      },
      {
        title: 'Vérifier la prise et le bouton marche/arrêt',
        detail: 'Testez sur une autre prise murale pour écarter un souci d’alimentation.',
      },
    ],
  },
  {
    id: 'aspirateur',
    name: 'Aspirateur',
    checks: [
      {
        title: 'Vider le bac ou changer le sac',
        detail: 'Un sac plein aux trois quarts suffit déjà à faire chuter fortement l’aspiration.',
      },
      {
        title: 'Nettoyer ou laver les filtres (mousse et filtre moteur)',
        detail: 'Laissez sécher un filtre lavable au moins 24 heures complètes avant de le remettre.',
      },
      {
        title: 'Vérifier si le tube ou le flexible est bouché',
        detail: 'Détachez le flexible et faites passer un manche à balai fin ou une bille pour vérifier qu’il est libre.',
      },
      {
        title: 'Dégager la brosse des cheveux et fils enroulés',
        detail: 'Une brosse bloquée peut mettre l’appareil en sécurité surchauffe.',
      },
      {
        title: 'Laisser refroidir 30 min si coupure thermique',
        detail: 'Beaucoup d’aspirateurs s’arrêtent automatiquement quand un filtre bouché fait chauffer le moteur.',
      },
    ],
  },
  {
    id: 'four',
    name: 'Four',
    checks: [
      {
        title: 'Vérifier l’horloge et la sécurité enfant',
        detail: 'Après une micro-coupure de courant, de nombreux fours refusent de chauffer tant que l’heure n’est pas réglée.',
      },
      {
        title: 'Contrôler le disjoncteur dédié au tableau électrique',
        detail: 'Le four possède son propre disjoncteur (souvent 16 A ou 20 A) qui peut avoir sauté.',
      },
      {
        title: 'Inspecter le joint de porte et la fermeture',
        detail: 'Une porte qui ferme mal fait fuir la chaleur et fausse la température de cuisson.',
      },
      {
        title: 'Vérifier le mode choisi (chaleur tournante vs gril)',
        detail: 'Testez un autre mode pour voir si seule une résistance (haute ou basse) pose souci.',
      },
      {
        title: 'Couper le disjoncteur 5 minutes pour réinitialiser',
        detail: 'Une simple réinitialisation remet parfois d’aplomb une carte électronique figée.',
      },
    ],
  },
  {
    id: 'micro-ondes',
    name: 'Micro-ondes',
    extraWarning:
      'Attention sécurité absolue : n’ouvrez JAMAIS le capot d’un micro-ondes. Même débranché, son condensateur interne conserve une tension électrique mortelle.',
    checks: [
      {
        title: 'Vérifier la fermeture franche de la porte',
        detail: 'Des miettes dans les loquets empêchent le contact de sécurité : sans clic net, il ne démarre pas.',
      },
      {
        title: 'Nettoyer la plaque mica à l’intérieur de la paroi',
        detail: 'Des éclaboussures grasses sur la petite plaque grise sur le côté peuvent créer des étincelles.',
      },
      {
        title: 'Vérifier l’entraînement du plateau tournant',
        detail: 'Nettoyez les petites roulettes sous le plateau et remettez-le bien dans l’axe central.',
      },
      {
        title: 'Contrôler la prise murale et les aérations',
        detail: 'Vérifiez que rien ne bouche les grilles d’air au-dessus ou sur les côtés (mise en sécurité surchauffe).',
      },
      {
        title: 'Tester un verre d’eau 1 minute (sans métal)',
        detail: 'Si la lumière s’allume et le plateau tourne mais l’eau reste froide, confiez-le à un réparateur qualifié.',
      },
    ],
  },
  {
    id: 'grille-pain',
    name: 'Grille-pain',
    extraWarning:
      'Ne glissez jamais un couteau ou une fourchette dans un grille-pain, même éteint : débranchez-le toujours et attendez qu’il soit froid.',
    checks: [
      {
        title: 'Vider et nettoyer le tiroir ramasse-miettes',
        detail: 'Des miettes accumulées empêchent le mécanisme de descendre ou provoquent fumée et mauvaise odeur.',
      },
      {
        title: 'Retourner l’appareil débranché et froid au-dessus de l’évier',
        detail: 'Tapotez doucement pour déloger une croûte coincée dans la glissière.',
      },
      {
        title: 'Vérifier que la prise murale est bien alimentée',
        detail: 'Sur la plupart des modèles, le levier ne reste enclenché en bas que lorsque le courant arrive.',
      },
      {
        title: 'Contrôler le thermostat et le bouton arrêt',
        detail: 'Vérifiez que le bouton « Annuler » n’est pas coincé et que le niveau n’est pas à zéro.',
      },
      {
        title: 'Observer l’état du cordon électrique',
        detail: 'Si le câble est abîmé ou brûlé, cessez de l’utiliser et faites-le réparer.',
      },
    ],
  },
  {
    id: 'volets-roulants',
    name: 'Volets roulants',
    checks: [
      {
        title: 'Changer les piles de la télécommande',
        detail: 'Une pile faible allume parfois le voyant sans réussir à envoyer le signal au moteur.',
      },
      {
        title: 'Vérifier qu’aucun objet ne bloque les coulisses',
        detail: 'Inspectez le rebord de fenêtre, les feuilles ou le gel éventuel dans les rails latéraux.',
      },
      {
        title: 'Laisser reposer 15 minutes en cas de manœuvres répétées',
        detail: 'Les moteurs de volets disposent d’une sécurité thermique qui coupe brièvement après plusieurs montées/descentes.',
      },
      {
        title: 'Vérifier le disjoncteur au tableau électrique',
        detail: 'Testez si d’autres volets du même circuit répondent encore.',
      },
      {
        title: 'Nettoyer doucement les rails latéraux',
        detail: 'Un chiffon sec ou légèrement savonneux facilite le glissement sans jamais utiliser de graisse épaisse.',
      },
    ],
  },
  {
    id: 'chauffage-appoint',
    name: 'Petit chauffage d’appoint',
    extraWarning:
      'Branchez toujours un chauffage d’appoint directement sur une prise murale, jamais sur une multiprise qui risque de surchauffer.',
    checks: [
      {
        title: 'Vérifier la sécurité anti-basculement sous l’appareil',
        detail: 'Beaucoup de modèles ont un petit bouton poussoir dessous : posé sur un tapis épais, il se coupe par sécurité.',
      },
      {
        title: 'Dépoussiérer les grilles d’entrée et de sortie d’air',
        detail: 'Appareil débranché et froid, aspirez la poussière : un flux d’air bloqué déclenche la coupure surchauffe.',
      },
      {
        title: 'Attendre 20 minutes de refroidissement',
        detail: 'Après une surchauffe, le thermostat de sécurité réarme souvent l’appareil une fois refroidi.',
      },
      {
        title: 'Vérifier la température réglée au thermostat',
        detail: 'Si la pièce est déjà plus chaude que le réglage demandé, l’appareil ne se déclenche pas.',
      },
      {
        title: 'Contrôler la prise murale et le cordon',
        detail: 'Si la fiche chauffe anormalement au toucher, n’utilisez plus l’appareil avant vérification.',
      },
    ],
  },
];

export interface RepairBonusCategory {
  id: string;
  label: string;
  bonusEuro: number;
  typicalLifespanYears: number;
  qualireparNote: string;
}

export interface RepairBonusCategory {
  id: string;
  label: string;
  bonusEuro: number;
  minInvoice: number;
  typicalLifespanYears: number;
  qualireparNote: string;
}

/** Grille du label QualiRépar d’avril 2026 (label-qualirepar.fr). */
export const REPAIR_BONUS_CATEGORIES: RepairBonusCategory[] = [
  { id: 'lave-linge', label: 'Lave-linge', bonusEuro: 50, minInvoice: 0, typicalLifespanYears: 11, qualireparNote: 'Déduit sur la facture.' },
  { id: 'lave-vaisselle', label: 'Lave-vaisselle', bonusEuro: 50, minInvoice: 0, typicalLifespanYears: 11, qualireparNote: 'Déduit sur la facture.' },
  { id: 'seche-linge', label: 'Sèche-linge', bonusEuro: 50, minInvoice: 0, typicalLifespanYears: 11, qualireparNote: 'Déduit sur la facture.' },
  { id: 'refrigerateur', label: 'Réfrigérateur / congélateur', bonusEuro: 25, minInvoice: 0, typicalLifespanYears: 12, qualireparNote: 'Déduit sur la facture.' },
  { id: 'four-cuisson', label: 'Four / plaque de cuisson', bonusEuro: 25, minInvoice: 0, typicalLifespanYears: 12, qualireparNote: 'Déduit sur la facture.' },
  { id: 'micro-ondes', label: 'Micro-ondes', bonusEuro: 20, minInvoice: 0, typicalLifespanYears: 9, qualireparNote: 'Déduit sur la facture.' },
  { id: 'aspirateur', label: 'Aspirateur', bonusEuro: 40, minInvoice: 0, typicalLifespanYears: 8, qualireparNote: 'Déduit sur la facture.' },
  { id: 'televiseur', label: 'Téléviseur', bonusEuro: 60, minInvoice: 0, typicalLifespanYears: 9, qualireparNote: 'Déduit sur la facture.' },
  { id: 'smartphone', label: 'Téléphone portable', bonusEuro: 25, minInvoice: 0, typicalLifespanYears: 5, qualireparNote: 'Déduit sur la facture.' },
  { id: 'ordinateur', label: 'Ordinateur portable ou fixe', bonusEuro: 50, minInvoice: 150, typicalLifespanYears: 7, qualireparNote: 'Facture d’au moins 150 €.' },
  { id: 'cafetiere', label: 'Cafetière à filtre ou à dosettes', bonusEuro: 15, minInvoice: 0, typicalLifespanYears: 6, qualireparNote: 'Déduit sur la facture.' },
  { id: 'expresso', label: 'Machine à café à grains (automatique)', bonusEuro: 25, minInvoice: 0, typicalLifespanYears: 8, qualireparNote: 'Déduit sur la facture.' },
  { id: 'vae', label: 'Vélo à assistance électrique', bonusEuro: 15, minInvoice: 65, typicalLifespanYears: 12, qualireparNote: '15 € dès 65 € de facture, 30 € dès 120 €.' },
  { id: 'velo', label: 'Vélo sans assistance', bonusEuro: 0, minInvoice: 0, typicalLifespanYears: 12, qualireparNote: 'Pas de bonus national ; certaines communes proposent une aide.' },
  { id: 'autre-electro', label: 'Autre petit appareil électrique', bonusEuro: 0, minInvoice: 0, typicalLifespanYears: 7, qualireparNote: 'Le montant dépend de l’appareil (souvent 15 à 20 €) : demandez au réparateur.' },
];

export interface WinterAuditItem {
  id: string;
  room: string;
  title: string;
  tip: string;
  budget: string;
}

export const WINTER_AUDIT_ITEMS: WinterAuditItem[] = [
  {
    id: 'porte-entree',
    room: 'Porte d’entrée',
    title: 'Bas de porte et joints périphériques',
    tip: 'Passez la main autour de la porte par temps frais. Un boudin de porte ou un joint en mousse/silicone coupe immédiatement le courant d’air glacé.',
    budget: '5 € à 20 €',
  },
  {
    id: 'fenetres',
    room: 'Fenêtres',
    title: 'Test de la feuille de papier et rideaux épais',
    tip: 'Si une feuille glisse facilement fenêtre fermée, posez un joint adhésif souple. Fermez volets et rideaux épais dès la tombée de la nuit.',
    budget: '8 € à 25 €',
  },
  {
    id: 'coffres-volets',
    room: 'Coffres de volets roulants',
    title: 'Vérifier les entrées d’air autour du caisson',
    tip: 'Les anciens coffres laissent souvent passer le vent. Un isolant mince dédié ou un joint sur la fente de sangle réduit vite la sensation de paroi froide.',
    budget: '15 € à 35 €',
  },
  {
    id: 'radiateurs',
    room: 'Radiateurs',
    title: 'Purger, dégager et refléter la chaleur',
    tip: 'Purgez les radiateurs à eau en début d’hiver, ne placez pas de canapé collé devant, et posez un panneau réflecteur derrière ceux fixés sur un mur donnant sur l’extérieur.',
    budget: '0 € à 20 €',
  },
  {
    id: 'aeration',
    room: 'Aération quotidienne',
    title: 'Ouvrir en grand 10 minutes par jour (chauffage baissé)',
    tip: 'Une aération courte et franche renouvelle l’air humide sans refroidir les murs. Un air sec demande nettement moins d’énergie à chauffer.',
    budget: 'Gratuit',
  },
  {
    id: 'trappe-grenier',
    room: 'Trappe de grenier ou accès cave',
    title: 'Joint autour de la trappe et panneau isolant',
    tip: 'L’air chaud monte naturellement : une trappe de combles mal fermée agit comme une cheminée qui aspire votre chauffage.',
    budget: '10 € à 30 €',
  },
];

export interface SummerRoutineSlot {
  id: string;
  period: string;
  hours: string;
  title: string;
  detail: string;
}

export const SUMMER_ROUTINE_SLOTS: SummerRoutineSlot[] = [
  {
    id: 'matin-tot',
    period: 'Matin tôt',
    hours: '6 h – 9 h',
    title: 'Ouvrir en grand pour faire entrer la fraîcheur',
    detail: 'Créez un courant d’air traversant dans toute la maison tant que l’air extérieur est plus frais que l’intérieur.',
  },
  {
    id: 'midi-journee',
    period: 'Milieu de journée',
    hours: '10 h – 18 h',
    title: 'Fermer fenêtres et volets côté soleil',
    detail: 'Arrêtez les rayons avant qu’ils ne frappent la vitre. Évitez d’allumer le four ou le sèche-linge aux heures chaudes.',
  },
  {
    id: 'soiree',
    period: 'Soirée',
    hours: '19 h – 22 h',
    title: 'Attendre que dehors soit plus frais que dedans',
    detail: 'Vérifiez avec la main ou un thermomètre : ouvrir trop tôt fait entrer la chaleur stockée par les murs extérieurs.',
  },
  {
    id: 'nuit',
    period: 'Nuit',
    hours: '22 h – 6 h',
    title: 'Rafraîchir les murs en sécurité',
    detail: 'Ventilez les pièces sûres (fenêtres entrebâillées ou moustiquaires). Un simple ventilateur ou un linge humide apporte un vrai confort.',
  },
];

export interface EmergencyKitItem {
  id: string;
  label: string;
  detail: string;
}

export const EMERGENCY_KIT_ITEMS: EmergencyKitItem[] = [
  { id: 'lampe', label: 'Lampe torche ou lampe frontale', detail: 'Plus sûre que les bougies pour se déplacer la nuit.' },
  { id: 'piles', label: 'Piles de rechange adaptées', detail: 'Vérifier le format (AA, AAA) et la date une fois par an.' },
  { id: 'eau', label: 'Eau potable (3 litres par personne et par jour)', detail: 'Soit au moins 6 litres par personne pour tenir 48 h calmement.' },
  { id: 'radio', label: 'Petite radio à piles ou à manivelle', detail: 'Pour suivre les informations locales si le réseau téléphone faiblit.' },
  { id: 'batterie', label: 'Batterie externe chargée pour téléphone', detail: 'Permet 2 à 3 recharges complètes en cas de coupure.' },
  { id: 'medicaments', label: 'Médicaments habituels d’avance et copie d’ordonnance', detail: 'Toujours garder quelques jours de marge et une petite trousse de secours.' },
  { id: 'numeros', label: 'Numéros importants écrits sur papier', detail: 'Proches, médecin, mairie, dépannage Enedis (09 72 67 50 + n° de département), 15 / 18 / 112.' },
  { id: 'especes', label: 'Un peu d’espèces en petites coupures', detail: 'Utile si les terminaux de carte bancaire ne fonctionnent plus.' },
  { id: 'aliments', label: 'Aliments prêts sans cuisson et ouvre-boîte manuel', detail: 'Conserves, fruits secs, biscuits, compotes.' },
  { id: 'couvertures', label: 'Couvertures chaudes et vêtements secs', detail: 'Indispensables si une coupure survient en hiver.' },
];

export const DEFAULT_STATE: MaisonJusteState = {
  version: 1,
  kwhPrice: 0.25,
  standby: {
    'box-internet': { checked: true, qty: 1 },
    'decodeur-tv': { checked: true, qty: 1 },
    'tv-recente': { checked: true, qty: 1 },
    'micro-ondes': { checked: true, qty: 1 },
    chargeurs: { checked: true, qty: 2 },
  },
  heating: {
    annualBill: 1400,
    currentTemp: 21,
    targetTemp: 19,
    waterHeater55: true,
    aerators: true,
    waterHeaterKwh: 170,
    aeratorEuro: 75,
  },
  winterAudit: {},
  summerRoutine: {},
  seniorContacts: [],
  emergencyKit: {},
  car: {
    useDirectFuel: false,
    monthlyFuelDirect: 120,
    kmPerYear: 12000,
    litersPer100: 6.5,
    fuelPrice: 1.8,
    insurancePerYear: 550,
    maintenancePerYear: 650,
    parkingTollsPerMonth: 25,
    purchasePrice: 12000,
    resaleValue: 3000,
    ownershipYears: 8,
  },
  commute: {
    keepCar: true,
    bikeYearly: 45,
    ebikeYearly: 95,
    oneWayKm: 6,
    roundTripsPerWeek: 4,
    transitMonthlyCost: 45,
  },
  ecoDrive: {
    highwayKm: 300,
    litersPer100At130: 7.2,
    savingPct: 20,
    fuelPrice: 1.8,
  },
  appliances: [],
  subscriptions: [],
  wishlist48h: [],
  openRouterKey: '',
  openRouterModel: 'mistralai/mistral-small-2603',
};
