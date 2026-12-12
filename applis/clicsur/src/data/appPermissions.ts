export interface AppPermissionCategory {
  id: string;
  name: string;
  shortNeed: string;
  normal: string[];
  suspicious: string[];
}

export const APP_PERMISSION_CATEGORIES: AppPermissionCategory[] = [
  {
    id: 'lampe-torche',
    name: 'Lampe torche',
    shortNeed: 'Allume simplement le flash arrière (souvent déjà intégré au téléphone sans appli).',
    normal: ['Accès au flash / appareil photo (uniquement pour allumer la diode)'],
    suspicious: [
      'Position GPS',
      'Contacts et carnet d’adresses',
      'SMS et appels téléphoniques',
      'Microphone',
      'Photos et fichiers personnels',
    ],
  },
  {
    id: 'meteo',
    name: 'Météo',
    shortNeed: 'Affiche la météo de votre ville.',
    normal: [
      'Position approximative (uniquement pendant l’utilisation, ou vous pouvez taper votre ville à la main)',
      'Notifications (si vous voulez des alertes pluie ou vigilance)',
    ],
    suspicious: [
      'Accès aux contacts',
      'Accès aux SMS ou appels',
      'Microphone ou appareil photo',
      'Accès aux photos personnelles',
    ],
  },
  {
    id: 'recettes',
    name: 'Recettes de cuisine',
    shortNeed: 'Permet de lire, enregistrer et chercher des idées de repas.',
    normal: [
      'Aucune autorisation obligatoire',
      'Appareil photo (seulement si vous publiez vos propres photos de plats)',
    ],
    suspicious: [
      'Position GPS précise',
      'Contacts',
      'SMS et journal d’appels',
      'Microphone en permanence',
    ],
  },
  {
    id: 'jeu-solo',
    name: 'Jeu solo (mots croisés, solitaire, puzzle)',
    shortNeed: 'Fonctionne seul sur votre écran pour se détendre.',
    normal: ['Aucune autorisation obligatoire (le jeu n’a besoin ni de votre identité ni de votre position)'],
    suspicious: [
      'Position GPS',
      'Contacts',
      'SMS et appels',
      'Microphone ou caméra',
      'Accès à tous les fichiers du téléphone',
    ],
  },
  {
    id: 'podometre',
    name: 'Podomètre / Marche',
    shortNeed: 'Compte vos pas quotidiens.',
    normal: [
      'Capteur d’activité physique (compteur de pas)',
      'Position GPS (uniquement si vous voulez tracer le parcours sur une carte)',
    ],
    suspicious: [
      'SMS et appels',
      'Contacts',
      'Microphone ou caméra',
      'Photos personnelles',
    ],
  },
  {
    id: 'gps',
    name: 'GPS et cartes',
    shortNeed: 'Calcule un itinéraire et vous guide sur la route ou à pied.',
    normal: [
      'Position GPS précise (pendant l’utilisation de l’application)',
      'Microphone (seulement si vous dictez une adresse à la voix)',
    ],
    suspicious: [
      'SMS et journal d’appels',
      'Accès à votre galerie de photos',
      'Autorisation d’installer d’autres applications',
    ],
  },
  {
    id: 'messagerie',
    name: 'Messagerie (WhatsApp, Signal, SMS)',
    shortNeed: 'Permet d’échanger des messages, photos ou appels avec vos proches.',
    normal: [
      'Contacts (pour retrouver vos proches)',
      'Microphone et caméra (pour les messages vocaux et appels vidéo)',
      'Photos choisies (uniquement quand vous en envoyez une)',
      'Notifications',
    ],
    suspicious: [
      'Position GPS « Toujours » en arrière-plan (inutile en dehors d’un partage volontaire)',
      'Accès administrateur / contrôle de tout l’écran (accessibilité détournée)',
    ],
  },
  {
    id: 'banque',
    name: 'Banque (appli officielle uniquement)',
    shortNeed: 'Consulte vos comptes et valide vos paiements de manière sécurisée.',
    normal: [
      'Notifications (pour valider vos paiements)',
      'Empreinte digitale ou reconnaissance faciale (gérée par le téléphone)',
      'Caméra (uniquement pour scanner un RIB ou un chèque)',
    ],
    suspicious: [
      'Accès à tous vos contacts',
      'Lecture de tous vos SMS personnels',
      'Demande de téléchargement hors magasin officiel (fichier .apk)',
    ],
  },
  {
    id: 'retouche-photo',
    name: 'Retouche photo',
    shortNeed: 'Recadre ou améliore une image de votre choix.',
    normal: [
      'Accès limité aux photos que vous sélectionnez',
      'Caméra (si vous prenez une photo directement depuis l’appli)',
    ],
    suspicious: [
      'Contacts',
      'SMS et appels',
      'Position GPS permanente',
      'Microphone',
    ],
  },
  {
    id: 'scanner',
    name: 'Scanner de documents',
    shortNeed: 'Prend en photo un papier pour en faire un fichier PDF propre.',
    normal: [
      'Appareil photo (pendant l’utilisation)',
      'Enregistrement du fichier créé dans vos documents',
    ],
    suspicious: [
      'Position GPS',
      'Contacts',
      'SMS et appels',
      'Microphone',
    ],
  },
  {
    id: 'reveil',
    name: 'Réveil / Minuteur',
    shortNeed: 'Sonne à l’heure choisie (déjà présent d’origine sur tous les téléphones).',
    normal: ['Notifications / alarmes'],
    suspicious: [
      'Position GPS',
      'Contacts',
      'Caméra ou microphone',
      'SMS et appels',
      'Photos',
    ],
  },
  {
    id: 'actualites',
    name: 'Actualités / Journal',
    shortNeed: 'Permet de lire des articles d’information.',
    normal: ['Notifications (facultatives, si vous souhaitez les alertes info)'],
    suspicious: [
      'Contacts',
      'SMS et appels',
      'Microphone et caméra',
      'Position GPS précise en permanence',
    ],
  },
];

export interface PreInstallItem {
  id: string;
  label: string;
  detail: string;
}

export const PRE_INSTALL_CHECKLIST: PreInstallItem[] = [
  {
    id: 'pre-1',
    label: 'Passer uniquement par le magasin officiel (Play Store ou App Store)',
    detail: 'Ne jamais installer une application envoyée par SMS, WhatsApp ou via un site inconnu.',
  },
  {
    id: 'pre-2',
    label: 'Vérifier le nom exact de l’éditeur sous le titre',
    detail: 'Les copies d’applis bancaires ou publiques ont souvent un nom d’éditeur étrange ou rempli de chiffres.',
  },
  {
    id: 'pre-3',
    label: 'Repérer les fautes grossières ou promesses irréalistes',
    detail: 'Des textes mal traduits ou « Nettoie 100 % des virus en 1 clic ! » sont un très mauvais signe.',
  },
  {
    id: 'pre-4',
    label: 'Lire les avis les plus récents (pas seulement la note globale)',
    detail: 'Si plusieurs personnes récentes signalent des prélèvements cachés ou des pubs envahissantes, passez votre chemin.',
  },
  {
    id: 'pre-5',
    label: 'Regarder si votre téléphone propose déjà cette fonction',
    detail: 'Lampe torche, réveil, calculatrice, loupe et scanner QR sont déjà intégrés sans rien télécharger.',
  },
  {
    id: 'pre-6',
    label: 'Refuser les autorisations inutiles au premier lancement',
    detail: 'Choisissez « Ne pas autoriser » ou « Uniquement lorsque l’appli est active » dès qu’une demande vous semble étrange.',
  },
];
