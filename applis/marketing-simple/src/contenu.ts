/** Tous les textes du site. Règles : français simple, aucun chiffre inventé, aucun témoignage fictif présenté comme vrai. */

export interface Etape {
  cle: string; titre: string; pose: string; poseAlt: string; resume: string;
  quoi: string[]; utile: string[]; exemple: string[]; maquette: Maquette;
  eviter: string[]; premier: string; modele?: string;
}
export type Maquette =
  | { genre: 'fenetre'; titre: string; texte: string; oui: string; non: string; legende: string }
  | { genre: 'mail'; objet: string; lignes: string[]; legende: string }
  | { genre: 'tri'; groupes: { nom: string; qui: string; quoi: string }[]; legende: string };

export const ETAPES: Etape[] = [
  {
    cle: 'cadeau', titre: 'Le petit cadeau', pose: 'present', poseAlt: 'Octet tend les mains pour offrir quelque chose',
    resume: 'Offrir quelque chose d’utile en échange d’une adresse e-mail.',
    quoi: [
      'C’est un petit encadré qui propose un cadeau utile : une fiche, une liste, un guide. En échange, la personne laisse son adresse e-mail.',
      'Quand cet encadré s’ouvre tout seul par-dessus la page, on l’appelle un pop-up.',
    ],
    utile: ['Sans adresse, un visiteur qui s’en va est perdu. Avec son accord et son adresse, tu peux lui redonner des nouvelles.'],
    exemple: ['Sur « Mon Potager », le visiteur lit tranquillement la page. À la fin, un encadré lui propose le calendrier des semis à imprimer.'],
    maquette: {
      genre: 'fenetre', titre: 'Le calendrier des semis, offert', texte: 'Une page à imprimer, mois par mois. Nous l’envoyons par e-mail, avec une nouvelle du potager par mois si vous cochez la case.',
      oui: 'Recevoir le calendrier', non: 'Non merci', legende: 'Un bon encadré : le cadeau est clair, le refus est aussi visible que l’accord.',
    },
    eviter: [
      'Ouvrir l’encadré dès la première seconde, avant que la personne ait pu lire.',
      'Cacher la croix, ou écrire un refus vexant comme « Non, je préfère rater mes légumes ».',
      'Cocher la case d’accord à la place du visiteur. En France, une case déjà cochée ne vaut pas accord.',
      'Promettre un cadeau et ne pas l’envoyer.',
    ],
    premier: 'Trouve une question que tes utilisateurs te posent souvent. La réponse, sur une page, fait un très bon cadeau.',
  },
  {
    cle: 'bienvenue', titre: 'La bienvenue', pose: 'wave', poseAlt: 'Octet fait signe de la main',
    resume: 'Un premier e-mail automatique qui dit bonjour et tient la promesse.',
    quoi: [
      'C’est l’e-mail qui part tout seul juste après l’inscription. On l’écrit une fois, il sert ensuite pour chaque nouvel inscrit.',
      'Quand il y en a deux ou trois qui se suivent sur quelques jours, on parle de séquence de bienvenue.',
    ],
    utile: ['C’est le moment où la personne se souvient de toi. Tu donnes le cadeau promis, tu dis qui tu es et ce qu’elle va recevoir.'],
    exemple: ['Une personne vient de demander le calendrier des semis. Elle reçoit aussitôt ce message.'],
    maquette: {
      genre: 'mail', objet: 'Votre calendrier des semis est là',
      lignes: ['Bonjour,', 'Voici le calendrier promis. Il tient sur une page.', 'Je m’appelle Paul, je jardine depuis longtemps et j’ai créé Mon Potager pour ne plus oublier les dates.', 'Vous recevrez une nouvelle par mois. Pour arrêter, cliquez sur « Se désinscrire ».'],
      legende: 'Un seul sujet, un seul lien important, et la porte de sortie bien visible.',
    },
    eviter: [
      'Faire attendre le cadeau, ou demander encore autre chose avant de le donner.',
      'Raconter toute l’histoire du projet dans un seul message.',
      'Essayer de vendre dès la première ligne.',
      'Répondre depuis une adresse où personne ne lit les réponses.',
    ],
    premier: 'Écris cet e-mail comme si tu répondais à un voisin. Lis-le à voix haute : si une phrase accroche, raccourcis-la.',
    modele: 'bienvenue',
  },
  {
    cle: 'panier', titre: 'Le panier oublié', pose: 'shy', poseAlt: 'Octet hésite, la main près du museau',
    resume: 'Rappeler gentiment à quelqu’un ce qu’il avait commencé.',
    quoi: ['Une personne commence un achat ou une inscription, puis s’arrête avant la fin. Un e-mail lui rappelle où elle en était. Les professionnels disent « relance de panier abandonné ».'],
    utile: ['On s’arrête souvent pour une raison simple : le téléphone sonne, un prix n’est pas clair, une question reste sans réponse. Un bon rappel répond à cette question.'],
    exemple: ['Une personne a commencé son abonnement à « Mon Potager », sans le terminer. Elle avait accepté de recevoir des e-mails. Le lendemain, elle reçoit ceci.'],
    maquette: {
      genre: 'mail', objet: 'Votre abonnement est resté en attente',
      lignes: ['Bonjour,', 'Vous aviez commencé un abonnement hier. Rien n’a été débité.', 'La question qui revient souvent : « Est-ce que cela se renouvelle tout seul ? » La réponse est écrite ici, en deux lignes.', 'Si vous avez changé d’avis, il n’y a rien à faire. C’est le seul rappel que nous envoyons.'],
      legende: 'Un rappel, une réponse utile, et le droit de changer d’avis.',
    },
    eviter: [
      'Envoyer cinq rappels en trois jours. Un suffit, deux au grand maximum.',
      'Écrire à quelqu’un qui n’a pas accepté de recevoir tes offres. Un rappel qui pousse à acheter est un message commercial.',
      'Inventer une urgence : « Votre panier sera détruit dans une heure ».',
      'Faire une remise à chaque abandon. Les gens apprennent vite à attendre.',
    ],
    premier: 'Demande à une personne de ton entourage d’aller jusqu’au bout de ton inscription. Note l’endroit exact où elle hésite.',
    modele: 'relance',
  },
  {
    cle: 'nouvelles', titre: 'Les nouvelles régulières', pose: 'write_quill', poseAlt: 'Octet écrit une lettre à la plume',
    resume: 'Donner des nouvelles de temps en temps, avec une vraie raison d’écrire.',
    quoi: ['Ce sont les e-mails que tu envoies à tes inscrits au fil des mois. Chaque envoi s’appelle une campagne. L’ensemble forme ta lettre d’information.'],
    utile: ['On oublie vite une application, même une bonne. Une nouvelle utile redonne une raison de revenir.'],
    exemple: ['En mars, « Mon Potager » ajoute les fraises. C’est une vraie nouveauté : elle mérite un message.'],
    maquette: {
      genre: 'mail', objet: 'Les fraises arrivent dans Mon Potager',
      lignes: ['Bonjour,', 'Vous étiez plusieurs à le demander : les fraises sont là, avec les dates de plantation.', 'Le conseil du mois : arrosez le matin, au pied.', 'Bonne plantation, et répondez-moi si une date vous semble fausse.'],
      legende: 'Une nouveauté, un conseil, une question. Lu en moins d’une minute.',
    },
    eviter: [
      'Écrire pour ne rien dire. Pas de nouvelle ce mois-ci ? N’envoie rien.',
      'Promettre une lettre par mois et en envoyer trois par semaine.',
      'Mettre un titre trompeur pour faire ouvrir le message.',
      'Écrire « Vous étiez plusieurs à le demander » si personne n’a rien demandé.',
    ],
    premier: 'Garde une petite liste des nouveautés et des questions reçues. Le jour d’écrire, ta lettre est déjà à moitié prête.',
    modele: 'nouveaute',
  },
  {
    cle: 'tri', titre: 'Le tri des contacts', pose: 'think', poseAlt: 'Octet réfléchit, un doigt sur le menton',
    resume: 'Ne pas envoyer la même chose à tout le monde.',
    quoi: ['On range ses contacts en quelques groupes, puis on écrit à chacun ce qui le concerne. Les professionnels appellent cela la segmentation.'],
    utile: ['Moins de messages inutiles, donc moins de gens agacés. Et moins de risque que tes e-mails finissent dans les indésirables, car les messageries regardent si les gens les signalent.'],
    exemple: ['« Mon Potager » utilise seulement trois groupes. C’est assez pour commencer.'],
    maquette: {
      genre: 'tri', legende: 'Trois groupes suffisent pour débuter.',
      groupes: [
        { nom: 'Les actifs', qui: 'Ils ont répondu ou cliqué récemment.', quoi: 'Les nouveautés et les conseils.' },
        { nom: 'Les dormants', qui: 'Aucun signe depuis six mois.', quoi: 'Un seul message : « Voulez-vous rester ? » Sans réponse, on les retire.' },
        { nom: 'Les clients', qui: 'Ils ont acheté.', quoi: 'De l’aide pour bien s’en servir. Pas une offre pour ce qu’ils ont déjà.' },
      ],
    },
    eviter: [
      'Garder des adresses pendant des années « au cas où ».',
      'Noter des informations dont tu n’as pas besoin : âge, santé, situation de famille.',
      'Surveiller chaque ouverture d’e-mail avec une image invisible, sans demander l’accord.',
      'Créer vingt groupes. Tu n’auras jamais le temps d’écrire à chacun.',
    ],
    premier: 'Fais un tableau avec trois colonnes : actifs, dormants, clients. Range tes contacts une fois par mois.',
  },
  {
    cle: 'fidelite', titre: 'La fidélité', pose: 'applause', poseAlt: 'Octet applaudit',
    resume: 'S’occuper des gens après l’achat, pas seulement avant.',
    quoi: ['C’est tout ce que tu fais pour les personnes qui t’ont déjà fait confiance : les aider, les écouter, leur montrer ce qui a changé.'],
    utile: ['Une personne satisfaite reste plus longtemps, et elle en parle autour d’elle. Ses remarques te disent aussi quoi améliorer.'],
    exemple: ['Dix jours après l’abonnement, « Mon Potager » envoie une astuce puis demande un avis, bon ou mauvais.'],
    maquette: {
      genre: 'mail', objet: 'Dix jours au potager : tout va bien ?',
      lignes: ['Bonjour,', 'Une astuce que l’on rate souvent : touchez une date pour recevoir un rappel.', 'Votre avis m’aide beaucoup, même s’il est mauvais. Qu’est-ce qui vous a manqué ?', 'Je lis toutes les réponses.'],
      legende: 'D’abord une aide, ensuite une question ouverte.',
    },
    eviter: [
      'Disparaître une fois l’argent reçu.',
      'Demander seulement les avis « 5 étoiles », ou cacher les mauvais.',
      'Offrir un cadeau en échange d’un avis positif.',
      'Proposer un autre produit avant d’avoir vérifié que le premier fonctionne.',
    ],
    premier: 'Écris aujourd’hui à trois utilisateurs. Pose une seule question : « Qu’est-ce qui t’a gêné ? »',
    modele: 'avis',
  },
];

export const ENGAGEMENTS: { oui: string; pourquoi: string }[] = [
  { oui: 'Un accord clair', pourquoi: 'La personne coche elle-même la case. Elle sait qui va écrire, sur quoi, et à quel rythme.' },
  { oui: 'Un départ en un clic', pourquoi: 'Le lien « Se désinscrire » est dans chaque e-mail. Il fonctionne sans mot de passe et sans question.' },
  { oui: 'Aucune liste achetée', pourquoi: 'Des inconnus qui n’ont rien demandé vont te signaler comme indésirable. Et ils auront raison.' },
  { oui: 'Aucun faux avis', pourquoi: 'Ni écrit par toi, ni par un ami, ni par une IA. Trois vrais avis valent mieux que cinquante inventés.' },
  { oui: 'Aucune fausse urgence', pourquoi: '« Plus que 2 places ! » n’est permis que s’il reste vraiment 2 places. Même règle pour un compte à rebours.' },
  { oui: 'Aucune promesse de revenus', pourquoi: 'Personne ne peut garantir combien une application va rapporter. Nous non plus.' },
];

/** Sources relues le 31 décembre 2026. */
export const LOI: string[] = [
  'Pour envoyer une offre par e-mail à un particulier, il faut son accord avant le premier message.',
  'La case d’accord ne doit pas être cochée d’avance. Accepter des conditions de vente ne suffit pas.',
  'Créer un compte, sans rien acheter, ne vaut pas accord pour recevoir des offres.',
  'Il existe une exception : tu peux écrire à un client pour des produits semblables à ceux qu’il a déjà achetés chez toi, si tu l’as prévenu et s’il peut refuser simplement.',
  'Pour savoir qui ouvre tes e-mails grâce à une image invisible, il faut en général un accord aussi.',
  'Les faux avis et les faux comptes à rebours sont des tromperies, contrôlées par la répression des fraudes.',
];
export const SOURCES: { nom: string; url: string }[] = [
  { nom: 'CNIL : e-mails aux prospects et aux clients, les règles', url: 'https://www.cnil.fr/fr/communication-electronique-quelles-regles' },
  { nom: 'CNIL : images de suivi dans les e-mails', url: 'https://cnil.fr/fr/recommandation-pixel-suivi-courriels' },
  { nom: 'Répression des fraudes : pratiques trompeuses', url: 'https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/pratiques-commerciales-trompeuses-les-cles-pour-les-reconnaitre-et-sen-premunir' },
  { nom: 'Répression des fraudes : faux avis', url: 'https://www.economie.gouv.fr/dgccrf/Publications/Vie-pratique/Fiches-pratiques/faux-avis-consommateurs-sur-internet' },
];

const FIN = '\n\nÀ bientôt,\n[Ton prénom], créateur de [nom de l’application]\n[Adresse pour te répondre]\n\nVous recevez cet e-mail car vous vous êtes inscrit sur [nom du site].\nSe désinscrire en un clic : [lien de désinscription]';
export const MODELES: { cle: string; nom: string; quand: string; objet: string; corps: string }[] = [
  {
    cle: 'bienvenue', nom: 'La bienvenue', quand: 'Juste après l’inscription.', objet: '[Le cadeau promis] est arrivé',
    corps: 'Bonjour,\n\nMerci pour votre inscription. Voici ce que je vous avais promis :\n[lien vers le cadeau]\n\nJe m’appelle [ton prénom]. J’ai créé [nom de l’application] pour [le problème que tu règles, en une phrase].\n\nVous recevrez [un e-mail par mois], avec [ce qu’il contient]. Rien d’autre.\n\nUne question ? Répondez simplement à ce message, je le lirai.' + FIN,
  },
  {
    cle: 'relance', nom: 'Le rappel en douceur', quand: 'Le lendemain, une seule fois, et seulement si la personne a accepté tes e-mails.', objet: 'Vous aviez commencé [inscription ou achat]',
    corps: 'Bonjour,\n\nVous aviez commencé [ton inscription ou ton achat] sur [nom de l’application], sans aller au bout. Rien n’a été débité.\n\nLa question que l’on me pose souvent : [la question].\nMa réponse : [une réponse courte et vraie].\n\nPour reprendre là où vous en étiez : [lien]\n\nVous avez changé d’avis ? Il n’y a rien à faire. Je n’enverrai pas d’autre rappel.' + FIN,
  },
  {
    cle: 'nouveaute', nom: 'La nouveauté', quand: 'Quand il y a vraiment du nouveau.', objet: 'Nouveau dans [nom de l’application] : [la nouveauté]',
    corps: 'Bonjour,\n\n[Nom de l’application] sait maintenant [ce qui est nouveau, en une phrase].\n\nÀ quoi cela vous sert : [un exemple de la vie de tous les jours].\n\nPour l’essayer : [lien]\n\nQuelque chose ne marche pas ? Dites-le-moi en répondant à ce message.' + FIN,
  },
  {
    cle: 'avis', nom: 'La demande d’avis', quand: 'Une à deux semaines après le début, quand la personne a pu essayer.', objet: 'Que pensez-vous de [nom de l’application] ?',
    corps: 'Bonjour,\n\nVous utilisez [nom de l’application] depuis [dix jours]. J’aimerais avoir votre avis, bon ou mauvais.\n\nUne seule question : qu’est-ce qui vous a manqué ?\n\nVous pouvez répondre à ce message, ou laisser un avis public ici : [lien]\n\nJe publie tous les avis, même les critiques. Merci de votre aide.' + FIN,
  },
];

export const CHECKLIST: { cle: string; groupe: string; texte: string }[] = [
  { cle: 'phrase', groupe: 'Mon application', texte: 'Je sais dire à quoi elle sert en une phrase.' },
  { cle: 'telephone', groupe: 'Mon application', texte: 'Je l’ai essayée sur un vrai téléphone, du début à la fin.' },
  { cle: 'inconnu', groupe: 'Mon application', texte: 'Trois personnes l’ont essayée devant moi, sans que je les aide.' },
  { cle: 'gros', groupe: 'Mon application', texte: 'Les textes se lisent sans lunettes ou avec le bouton BIG.' },
  { cle: 'prix', groupe: 'Ma page', texte: 'Le prix est écrit clairement, même s’il est de 0 €.' },
  { cle: 'image', groupe: 'Ma page', texte: 'Il y a une image de la vraie application.' },
  { cle: 'qui', groupe: 'Ma page', texte: 'On sait qui je suis et comment me joindre.' },
  { cle: 'vrai', groupe: 'Ma page', texte: 'Tout ce qui est annoncé existe déjà.' },
  { cle: 'case', groupe: 'Mes e-mails', texte: 'La case d’accord est vide au départ.' },
  { cle: 'bienvenue', groupe: 'Mes e-mails', texte: 'Mon e-mail de bienvenue est prêt et je me le suis envoyé.' },
  { cle: 'sortie', groupe: 'Mes e-mails', texte: 'J’ai cliqué sur mon lien « Se désinscrire » et il marche.' },
  { cle: 'premiers', groupe: 'Le lancement', texte: 'J’ai la liste de dix personnes à prévenir en premier.' },
];

export const CALENDRIER: { jour: string; titre: string; texte: string; mail?: boolean }[] = [
  { jour: 'Jour 1', titre: 'Préviens dix proches', texte: 'Un message personnel à chacun. Demande-leur d’essayer, pas de faire de la publicité.' },
  { jour: 'Jour 3', titre: 'Corrige', texte: 'Règle les deux problèmes les plus cités avant d’aller plus loin.' },
  { jour: 'Jour 5', titre: 'Annonce publique', texte: 'Un message sur le réseau que tu utilises déjà. Un seul réseau suffit.' },
  { jour: 'Jour 7', titre: 'Première lettre', texte: 'Raconte pourquoi tu as créé l’application, en dix lignes.', mail: true },
  { jour: 'Jour 10', titre: 'Montre un usage', texte: 'Une image et une phrase : « Voici comment faire… ».' },
  { jour: 'Jour 13', titre: 'Écris à une association ou à un club', texte: 'Un message personnel, là où ton application rend vraiment service.' },
  { jour: 'Jour 16', titre: 'Réponds à tout le monde', texte: 'Messages, avis, critiques. Une demi-heure suffit.' },
  { jour: 'Jour 19', titre: 'Partage une question reçue', texte: 'Publie la question et ta réponse, sans donner le nom de la personne.' },
  { jour: 'Jour 21', titre: 'Deuxième lettre', texte: 'Une nouveauté ou une correction, et un conseil utile.', mail: true },
  { jour: 'Jour 24', titre: 'Demande des avis', texte: 'À ceux qui utilisent l’application depuis au moins dix jours.' },
  { jour: 'Jour 27', titre: 'Fais ton tri', texte: 'Actifs, dormants, clients. Retire les adresses qui ne marchent plus.' },
  { jour: 'Jour 30', titre: 'Fais le bilan', texte: 'Combien de visites, d’inscrits, de retours ? Garde ce qui a marché, arrête le reste.' },
];

export const GLOSSAIRE: { mot: string; sens: string; exemple?: string }[] = [
  { mot: 'Bouton d’action (CTA)', sens: 'Le bouton qui dit quoi faire ensuite.', exemple: '« Essayer l’application ».' },
  { mot: 'Campagne', sens: 'Un message envoyé à un groupe de contacts, pour une raison précise.' },
  { mot: 'Cible', sens: 'Les personnes à qui ton application rend service.', exemple: 'Les jardiniers débutants.' },
  { mot: 'Consentement', sens: 'L’accord donné librement par une personne, qu’elle peut retirer quand elle veut.' },
  { mot: 'Conversion', sens: 'Un visiteur fait ce que tu espérais : s’inscrire, essayer ou acheter.' },
  { mot: 'Cookie traceur', sens: 'Un petit fichier qui suit une personne d’un site à l’autre. Alphabette n’en utilise pas.' },
  { mot: 'CTR (taux de clic)', sens: 'Sur 100 personnes qui voient un lien, combien cliquent dessus.', exemple: '4 clics pour 100 lecteurs, c’est un CTR de 4 %.' },
  { mot: 'Délivrabilité', sens: 'La capacité de tes e-mails à arriver dans la boîte de réception, et pas dans les indésirables.' },
  { mot: 'Désinscription', sens: 'Le lien qui permet de ne plus rien recevoir. Il est obligatoire et doit rester simple.' },
  { mot: 'Double confirmation', sens: 'La personne s’inscrit, puis clique sur un lien reçu par e-mail. On est sûr que l’adresse est bien la sienne.' },
  { mot: 'Fidélisation', sens: 'Donner envie de rester à ceux qui utilisent déjà ton application.' },
  { mot: 'Indésirables (spam)', sens: 'Les messages non demandés, et le dossier où la messagerie les range.' },
  { mot: 'Lead', sens: 'Mot anglais pour « contact intéressé » : une personne qui a laissé son adresse.' },
  { mot: 'Lettre d’information (newsletter)', sens: 'Un e-mail envoyé de temps en temps à ceux qui l’ont demandé.' },
  { mot: 'Page d’arrivée (landing page)', sens: 'La première page que voit une personne qui a cliqué sur ton lien.' },
  { mot: 'Panier abandonné', sens: 'Un achat commencé, mais pas terminé.' },
  { mot: 'Pixel de suivi', sens: 'Une image invisible dans un e-mail, qui signale que tu l’as ouvert.' },
  { mot: 'Pop-up', sens: 'Un encadré qui s’ouvre par-dessus la page.' },
  { mot: 'Prospect', sens: 'Une personne qui pourrait devenir cliente, mais qui ne l’est pas encore.' },
  { mot: 'Référencement (SEO)', sens: 'Tout ce qui aide une page à être trouvée dans un moteur de recherche.' },
  { mot: 'RGPD', sens: 'Le règlement européen qui protège les informations personnelles.' },
  { mot: 'Segmentation', sens: 'Ranger ses contacts en groupes pour écrire à chacun ce qui le concerne.' },
  { mot: 'Séquence', sens: 'Plusieurs e-mails écrits à l’avance, qui partent dans l’ordre.' },
  { mot: 'Taux de conversion', sens: 'Sur 100 visiteurs, combien vont jusqu’au bout.', exemple: '3 achats pour 100 visites, c’est 3 %.' },
  { mot: 'Taux d’ouverture', sens: 'Sur 100 e-mails reçus, combien sont ouverts. Ce chiffre est peu fiable : certaines messageries ouvrent les images toutes seules.' },
  { mot: 'Test A/B', sens: 'Montrer deux versions à deux groupes, puis garder celle qui marche le mieux. Il faut beaucoup de visiteurs pour que cela ait un sens.' },
  { mot: 'Tunnel', sens: 'Le chemin entre la première visite et l’achat. À chaque étape, des personnes s’arrêtent.' },
];

/** `base` : point d'honnêteté ou de loi ; tant qu'il manque, le résultat ne peut pas être « prêt ». */
export const QUIZ: { q: string; conseil: string; base?: boolean; lien: string; nomLien: string }[] = [
  { q: 'Sais-tu dire en une phrase à quoi sert ton application ?', conseil: 'Écris : « Mon application aide [qui] à [faire quoi] ». Essaie la phrase sur quelqu’un qui ne la connaît pas.', lien: '#/outils', nomLien: 'La checklist de lancement' },
  { q: 'As-tu regardé une personne essayer ton application sans l’aider ?', conseil: 'C’est le test le plus utile, et il est gratuit. Note chaque endroit où elle s’arrête.', lien: '#/outils', nomLien: 'La checklist de lancement' },
  { q: 'Proposes-tu quelque chose d’utile en échange d’une adresse e-mail ?', conseil: 'Une fiche d’une page suffit. Pars d’une question que l’on te pose souvent.', lien: '#/etape/cadeau', nomLien: 'Le petit cadeau' },
  { q: 'Tes inscrits ont-ils coché eux-mêmes une case pour recevoir tes e-mails ?', conseil: 'Sans accord clair, n’envoie pas d’offre. Mets une case vide et une phrase simple à côté.', base: true, lien: '#/honnete', nomLien: 'Le marketing honnête' },
  { q: 'Peut-on se désinscrire en un clic dans chacun de tes e-mails ?', conseil: 'Ajoute le lien avant ton prochain envoi, puis essaie-le toi-même.', base: true, lien: '#/honnete', nomLien: 'Le marketing honnête' },
  { q: 'Ton e-mail de bienvenue est-il écrit et essayé ?', conseil: 'Pars de notre modèle. Il se complète en quelques minutes.', lien: '#/outils/bienvenue', nomLien: 'Le modèle de bienvenue' },
  { q: 'Donnes-tu des nouvelles à un rythme que tu peux tenir ?', conseil: 'Une lettre par mois vaut mieux que quatre en janvier et plus rien ensuite.', lien: '#/etape/nouvelles', nomLien: 'Les nouvelles régulières' },
  { q: 'Sépares-tu au moins tes clients des autres contacts ?', conseil: 'Commence par trois groupes : actifs, dormants, clients.', lien: '#/etape/tri', nomLien: 'Le tri des contacts' },
  { q: 'Tes avis, tes chiffres et tes offres limitées sont-ils tous vrais ?', conseil: 'Retire tout ce qui est inventé, même un détail. Une page sans avis est plus sûre qu’une page avec de faux avis.', base: true, lien: '#/honnete', nomLien: 'Le marketing honnête' },
  { q: 'Demandes-tu leur avis à tes utilisateurs, même s’il est mauvais ?', conseil: 'Écris à trois personnes aujourd’hui, avec une seule question.', lien: '#/etape/fidelite', nomLien: 'La fidélité' },
];
