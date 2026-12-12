export interface EmergencyStep {
  id: string;
  title: string;
  detail: string;
}

export interface EmergencyPlan {
  id: 'clicked' | 'password' | 'payment' | 'remote';
  shortTitle: string;
  questionLabel: string;
  reassurance: string;
  steps: EmergencyStep[];
}

export const EMERGENCY_PLANS: EmergencyPlan[] = [
  {
    id: 'clicked',
    shortTitle: 'Lien ouvert sans rien saisir',
    questionLabel: "J'ai juste ouvert le message ou cliqué sur un lien (sans rien saisir)",
    reassurance:
      "Respirez tranquillement : dans l'immense majorité des cas, le simple fait d'ouvrir un message ou une page internet sans rien taper ni télécharger ne suffit pas à pirater votre appareil.",
    steps: [
      {
        id: 'clicked-1',
        title: 'Fermez immédiatement la page ouverte',
        detail: "Ne cliquez sur aucun bouton, ne fermez pas une fausse fenêtre d'alerte en cliquant sur « OK » : fermez simplement l'onglet ou l'application du navigateur.",
      },
      {
        id: 'clicked-2',
        title: "Vérifiez qu'aucun fichier ne s'est téléchargé",
        detail: "Regardez dans le dossier « Téléchargements » de votre téléphone ou ordinateur. Si un fichier inconnu vient d'apparaître, supprimez-le sans l'ouvrir.",
      },
      {
        id: 'clicked-3',
        title: 'Signalez puis supprimez le message suspect',
        detail: 'Si c’est un SMS, transférez-le gratuitement au 33700. Si c’est un mail, cliquez sur « Signaler comme indésirable » ou « hameçonnage » (faux message) puis supprimez-le.',
      },
      {
        id: 'clicked-4',
        title: 'Vérifiez que votre appareil est à jour',
        detail: 'Une mise à jour récente de votre téléphone ou navigateur bloque la plupart des pièges techniques connus.',
      },
    ],
  },
  {
    id: 'password',
    shortTitle: 'Mot de passe saisi sur un faux site',
    questionLabel: "J'ai tapé mon mot de passe sur un faux site",
    reassurance:
      "Vous pouvez reprendre le contrôle rapidement. L'essentiel est de changer le mot de passe avant que l'escroc ne l'utilise, en commençant par le compte concerné.",
    steps: [
      {
        id: 'password-1',
        title: 'Changez immédiatement le mot de passe du compte concerné',
        detail: "Allez sur le vrai site officiel en tapant son adresse vous-même (ou depuis l'application habituelle), puis créez un nouveau mot de passe solide (vous pouvez utiliser l'onglet « Mots de passe »).",
      },
      {
        id: 'password-2',
        title: 'Changez-le aussi partout où vous utilisiez le même',
        detail: "Si vous utilisiez ce même mot de passe sur votre boîte mail, votre banque ou un autre site, modifiez-le aussi sur chacun de ces comptes.",
      },
      {
        id: 'password-3',
        title: 'Activez la double vérification sur ce compte',
        detail: 'Dans les réglages de sécurité du compte, activez la validation en deux étapes (code par SMS ou application) et déconnectez tous les appareils inconnus.',
      },
      {
        id: 'password-4',
        title: 'Si c’était votre boîte mail : vérifiez les transferts cachés',
        detail: "Dans les paramètres de votre messagerie (rubrique « Transfert » ou « Filtres »), vérifiez qu'aucune adresse inconnue ne reçoit une copie de vos mails.",
      },
      {
        id: 'password-5',
        title: 'Gardez une capture d’écran du faux message',
        detail: 'Prenez une photo ou capture du message piégé avant de le supprimer, cela peut servir si vous devez faire un signalement.',
      },
    ],
  },
  {
    id: 'payment',
    shortTitle: 'Carte bancaire donnée ou paiement validé',
    questionLabel: "J'ai donné ma carte bancaire ou validé un paiement",
    reassurance:
      "Ne restez pas seul et ne culpabilisez pas : ces arnaques sont très bien montées. Agir vite auprès de votre banque permet de stopper les dégâts.",
    steps: [
      {
        id: 'payment-1',
        title: 'Faites opposition immédiatement sur votre carte bancaire',
        detail: "Utilisez votre application bancaire officielle ou appelez le numéro inscrit au dos de votre carte bancaire (jamais un numéro donné dans le message suspect).",
      },
      {
        id: 'payment-2',
        title: 'Demandez à bloquer les opérations en cours',
        detail: "Précisez à votre banque s'il s'agit d'un numéro de carte saisi, d'un virement ou d'une validation sur l'application, et vérifiez la liste des bénéficiaires ajoutés.",
      },
      {
        id: 'payment-3',
        title: 'Conservez toutes les preuves avant de rien effacer',
        detail: "Faites des captures d'écran du SMS, du mail, du site internet, du numéro de téléphone qui vous a appelé et des débits sur votre relevé.",
      },
      {
        id: 'payment-4',
        title: 'Signalez la fraude sur Perceval (Ma Sécurité)',
        detail: "Si votre carte est toujours entre vos mains et que des achats en ligne ne viennent pas de vous, faites d’abord opposition puis déclarez-les sur Perceval (site officiel gratuit). Vous recevez un justificatif utile pour votre banque.",
      },
      {
        id: 'payment-5',
        title: 'Déposez plainte si un paiement ou virement a abouti',
        detail: 'Vous pouvez signaler l’escroquerie en ligne via la plateforme officielle THESEE (site Ma Sécurité) ou au commissariat / à la gendarmerie.',
      },
    ],
  },
  {
    id: 'remote',
    shortTitle: 'Appli douteuse ou prise de main à distance',
    questionLabel: "J'ai installé une application douteuse ou laissé quelqu'un prendre la main sur mon écran",
    reassurance:
      "Couper la connexion internet arrête immédiatement toute action à distance. Suivez ensuite ces étapes dans l'ordre, calmement.",
    steps: [
      {
        id: 'remote-1',
        title: 'Coupez tout de suite le Wi-Fi et les données mobiles (mode Avion)',
        detail: "Sur téléphone, activez le mode Avion. Sur ordinateur, débranchez le câble réseau ou éteignez le Wi-Fi. Cela coupe immédiatement l'accès à distance.",
      },
      {
        id: 'remote-2',
        title: 'Désinstallez l’application installée récemment',
        detail: "Supprimez l'application douteuse ou le logiciel de prise de contrôle à distance (ex. AnyDesk, TeamViewer, RustDesk s'il a été installé à la demande d'un inconnu).",
      },
      {
        id: 'remote-3',
        title: 'Depuis un AUTRE appareil sain, sécurisez vos comptes sensibles',
        detail: "Depuis un autre téléphone ou ordinateur, changez en priorité le mot de passe de votre boîte mail principale et vérifiez votre espace bancaire.",
      },
      {
        id: 'remote-4',
        title: 'Vérifiez si des virements ou achats ont été lancés',
        detail: "Si la personne a eu accès à votre banque ou à votre carte, faites opposition immédiatement avec le numéro inscrit au dos de votre carte.",
      },
      {
        id: 'remote-5',
        title: 'En cas de doute persistant, faites réinitialiser l’appareil',
        detail: 'Sauvegardez vos photos personnelles puis demandez à un proche de confiance ou un réparateur de remettre l’appareil à zéro. Vous pouvez aussi consulter Cybermalveillance.gouv.fr.',
      },
    ],
  },
];

export interface OfficialResource {
  name: string;
  role: string;
  contact: string;
  url?: string;
}

export const OFFICIAL_RESOURCES: OfficialResource[] = [
  {
    name: '33700',
    role: 'Signaler un SMS ou appel vocal suspect (gratuit)',
    contact: 'Transférez le SMS au 33700',
    url: 'https://www.33700.fr',
  },
  {
    name: 'Perceval',
    role: 'Déclarer des achats en ligne faits avec votre carte, que vous avez toujours en main (après opposition)',
    contact: 'Téléservice gratuit sur Ma Sécurité',
    url: 'https://www.masecurite.interieur.gouv.fr/fr/demarches-en-ligne/fraude-carte-bancaire-perceval',
  },
  {
    name: 'Cybermalveillance.gouv.fr',
    role: 'Diagnostic gratuit, conseils officiels et assistance aux victimes',
    contact: 'www.cybermalveillance.gouv.fr',
    url: 'https://www.cybermalveillance.gouv.fr',
  },
  {
    name: 'SignalConso',
    role: 'Signaler une boutique douteuse, une arnaque commerciale ou un faux site marchand',
    contact: 'signal.conso.gouv.fr',
    url: 'https://signal.conso.gouv.fr',
  },
  {
    name: 'THESEE',
    role: 'Porter plainte ou signaler une escroquerie sur internet',
    contact: 'Plainte en ligne sur Ma Sécurité',
    url: 'https://www.masecurite.interieur.gouv.fr/fr/demarches-en-ligne/plainte-en-ligne-arnaques-internet-thesee',
  },
  {
    name: 'Pharos',
    role: 'Signaler un contenu ou un comportement illégal vu sur internet',
    contact: 'internet-signalement.gouv.fr',
    url: 'https://www.internet-signalement.gouv.fr',
  },
];
