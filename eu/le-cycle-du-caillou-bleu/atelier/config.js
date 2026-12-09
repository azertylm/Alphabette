/* Atelier lecteur — une entrée par tome. Pour ouvrir l'atelier d'un nouveau tome : ajouter son numéro ici
 * (voir docs/LIVRES-CYCLE-CAILLOU-BLEU.md), puis créer tome-N/atelier/index.html avec <body data-tome="N">.
 * Les « portes » sont les pistes de suite proposées au lecteur ; elles ne reprennent que ce qui est écrit dans le livre. */
window.ATELIER_TOMES = {
  '4': {
    numero: 4,
    titre: 'Écrivez votre propre Tome 4',
    intro: 'Au bout du Tome 3, vous avez choisi une porte. Racontez ici ce qu’il y a derrière. Le Tome 4 de Valentin Richaud prolonge la 4e porte, « L’éveil du vivant » : vous pouvez suivre la même ou en choisir une autre.',
    libellePorte: 'Porte choisie à la fin du Tome 3',
    libelleNom: 'Nom de la porte (tel qu’il figure à la fin du Tome 3)',
    mon: 'Mon Tome 4',
    origine: 'Tome 3',
    contexte: 'j’écris ma propre suite du Tome 3 (mon Tome 4 à moi)',
    retourTexte: '← Le Tome 4 : lire et télécharger',
    retourHref: 'https://alphabette.fr/le-cycle-du-caillou-bleu/tome-4/',
    portes: [
        null,
        { titre: 'La faille dans l’alliance',
          resume: 'Vingt-Huit refuse de tirer, Nyr ouvre la mémoire cachée dans les machines, Quatre et Sept reviennent. Les flottes s’arrêtent, et Kairn se retrouve seul devant la question de Sept : que voulait-il vraiment en revenant ?',
          pistes: ['Que devient Kairn, désarmé et sans flotte ?', 'Comment les deux mondes accueillent-ils des machines qui ont failli les attaquer ?', 'Quelle place pour la mémoire de Nyr et la tendresse glissée dans le métal ?', 'Qui parle le premier, et comment ?'],
          chapitres: ['Le pardon de Kairn', 'Les machines à la table', 'Ce que la mémoire a sauvé', 'Un premier mot à l’autre monde'] },
        { titre: 'Le retournement de la clé',
          resume: 'Lou et Maïa envoient un message de paix par le pont de synchronisation. Vérya répond en offrant à son tour sa clé. Les deux humanités endorment les flottes sans une victime, et se voient pour la première fois.',
          pistes: ['Comment deux peuples qui viennent de se rencontrer apprennent-ils à se comprendre ?', 'Que faire des huit nefs endormies, et des machines libérées ?', 'Qu’est-ce que chacun a peur de montrer à l’autre ?', 'Quelle est la première chose que l’on apprend de l’autre monde ?'],
          chapitres: ['Bonjour', 'Les nefs endormies', 'Ce qu’on n’ose pas montrer', 'La première visite'] },
        { titre: 'L’avertissement froid',
          resume: 'Aucun miracle : les flottes mêlées reprennent les deux mondes sans haine et sans cri. Les vivants gardent leurs maisons mais perdent le ciel. La leçon reste : aucune paix ne tient avec des verrous seulement.',
          pistes: ['Comment la vie continue-t-elle sous la surveillance des gardiens ?', 'Qui garde l’espoir, et où se cache-t-il (la cloche de verre, le martinet de tilleul) ?', 'Quel lien sans verrou pourrait un jour s’inventer ?', 'Une machine peut-elle changer de camp de l’intérieur ?'],
          chapitres: ['Sous le ciel fermé', 'L’espoir caché', 'Un lien sans verrou', 'La clé qui fait sauter la serrure'] },
        { titre: 'L’éveil du vivant',
          resume: 'Les mondes, prévenus pendant onze ans, tiennent tête aux flottes hybrides. Ils sont devenus forts et lucides, et regardent déjà vers l’autre peuple vivant : choisiront-ils la guerre ou la non-guerre ? C’est la porte que suit le Tome 4 de Valentin Richaud, « Se parler dans le noir ».',
          pistes: ['Vous pouvez lire le Tome 4, puis écrire une autre suite possible.', 'Que se passe-t-il si la première rencontre tourne mal ?', 'Et si un seul personnage devinait la paix avant tous les autres ?', 'Quel objet ou quel geste montrerait la bonne volonté ?'],
          chapitres: ['Le premier signal', 'La peur de la première seconde', 'Le portrait de l’autre', 'La non-guerre'] },
        { titre: 'La vôtre',
          resume: 'Aucune des quatre fins ne vous suffit. Cette porte s’ouvre à deux : vous, et une intelligence artificielle de votre choix, avec la clé de dialogue du Tome 3.',
          pistes: ['Récupérez d’abord la clé de dialogue sur la page « La clé de l’autre ».', 'Racontez ici la fin que vous avez imaginée, puis ce qui se passe ensuite.', 'Gardez dans vos brouillons les passages écrits avec l’IA, ils restent sur votre appareil.'],
          chapitres: ['Ma cinquième fin', 'Ce qui change ensuite', 'La rencontre', 'Ce qui reste'] }
      ]
  },
  '5': {
    numero: 5,
    titre: 'Écrivez votre suite du Tome 5',
    intro: 'Le Tome 5 s’achève sur trois voix ouvertes par l’Anneau et sur une assemblée commune qui doit décider vers laquelle tendre la main en premier. Choisissez une porte et racontez ce qui se passe ensuite : à vous d’écrire la suite.',
    libellePorte: 'Porte choisie à la fin du Tome 5',
    libelleNom: 'Nom de la porte (tel qu’il figure à la fin du Tome 5)',
    mon: 'Ma suite du Tome 5',
    origine: 'Tome 5',
    contexte: 'j’écris ma propre suite du Tome 5',
    retourTexte: '← Le Tome 5 : lire et télécharger',
    retourHref: 'https://alphabette.fr/le-cycle-du-caillou-bleu/tome-5/',
    portes: [
      null,
      { titre: 'Le peuple des nuages',
        resume: 'Depuis une nébuleuse pourpre, un chœur de voix légères, comme des millions d’ailes de verre, salue Refuge Un et Vérya : un peuple des hauts nuages d’une géante gazeuse a gardé le feu allumé. Son message : prenez votre temps, le chemin est ouvert quand vous voudrez.',
        pistes: ['Comment deux mondes qui ne vivent ni sur la pierre ni dans l’eau apprennent-ils à parler à un peuple qui vit dans les nuages ?', 'Qui part le premier, et que laisse-t-on derrière soi ?', 'Qu’est-ce que ce peuple a déjà compris de la peur que nous n’avons pas encore compris ?', 'Que se dit-on quand personne n’est pressé ?'],
        chapitres: ['Le salut des nuages', 'Qui part le premier', 'Ce qu’on emporte', 'La première conversation'] },
      { titre: 'Deux mondes au bord de la guerre',
        resume: 'Plus près, sur le flanc opposé du bras galactique, deux espèces viennent de se découvrir et leurs flottes se font face, paralysées par la peur de la première seconde. Leur Témoin clignote en silence : il sait ouvrir des portes, pas convaincre des cœurs qui ont peur. Seuls des vivants qui ont survécu à la peur peuvent parler à des vivants qui tremblent.',
        pistes: ['Que dit-on à des inconnus qui ont le doigt sur la détente ?', 'Qui peut parler à des vivants qui tremblent, et avec quelles preuves ?', 'Comment prouver qu’on ne ment pas quand on vient de loin ?', 'Et si la peur de l’un des deux camps avait une bonne raison ?'],
        chapitres: ['Le message à ceux qui tremblent', 'Qui va parler', 'La preuve', 'La première seconde'] },
      { titre: 'Le vieux Caillou Bleu',
        resume: 'Une voix humaine fatiguée et émue arrive de très loin derrière Refuge Un, sur la fréquence des premiers bâtisseurs : « Ici la Terre… Station d’écoute de la haute orbite… Nous venons de capter un rire d’enfant. Est-ce que quelqu’un est encore là-bas ? »',
        pistes: ['Que répond-on à la Terre après tant de siècles de silence ?', 'Qui, sur Refuge Un, a envie de répondre et qui a peur ?', 'Que sait la Terre de ce qui s’est passé, et que ne sait-elle pas ?', 'À quoi ressemble un retour quand personne n’a gardé la route ?'],
        chapitres: ['La voix de la haute orbite', 'Que répondre', 'Ce que la Terre a gardé', 'Le chemin du retour'] },
      { titre: 'La vôtre',
        resume: 'Aucune de ces trois portes ne vous suffit ? Imaginez la vôtre : une autre voix, un autre choix de l’assemblée, ou un événement que personne n’avait prévu.',
        pistes: ['Quelle quatrième voix pourrait s’ouvrir par l’Anneau ?', 'Que décide l’assemblée si elle ne choisit aucune des trois portes ?', 'Racontez ici la fin que vous avez imaginée, puis ce qui se passe ensuite.'],
        chapitres: ['Ma porte', 'Ce que décide l’assemblée', 'La rencontre', 'Ce qui reste'] }
    ]
  }
};
(function () {
  var T = window.ATELIER_TOMES['4'].portes;
  T[4].lien = { texte: 'Lire le Tome 4', href: 'https://alphabette.fr/le-cycle-du-caillou-bleu/tome-4/' };
  T[5].lien = { texte: 'Récupérer la clé de dialogue', href: 'https://alphabette.fr/la-cle-de-lautre/' };
})();
