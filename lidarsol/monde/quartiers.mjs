/** Les sept quartiers du monde 3D. Une appli active du registre absente d'ici est rangée toute seule dans « nouveautes ». */
export const QUARTIERS = [
  { cle: 'quotidien', nom: 'Le quotidien', phrase: 'Manger, se loger, s’organiser, s’entraider.', applis: ['bonplan', 'frigoplacard', 'vraipanier', 'maisonjuste', 'ecobatisol', 'capserein', 'bonplansenior', 'proxilien'] },
  { cle: 'droits', nom: 'Vos droits', phrase: 'Se protéger des pièges, comprendre et vérifier.', applis: ['clicsur', 'sanspiege', 'france-service', 'vigiepublique', 'indexargentmagique', 'revolution'] },
  { cle: 'ia', nom: 'Les intelligences', phrase: 'Faire débattre, essayer, élever des IA et bien leur parler.', applis: ['iadebat', 'agora-ia', 'a-reflexion-i', 'promptmagic', 'bibliotheque-prompts', 'llmoi', 'llmoi2', 'pepiniere-ia', 'crash-testeur'] },
  { cle: 'medias', nom: 'Infos et médias', phrase: 'S’informer, écouter et regarder à votre rythme.', applis: ['info', 'infos-perso', 'orbit', 'podcasts', 'wikicom'] },
  { cle: 'jeux', nom: 'Les jeux', phrase: 'Jouer seul, en famille, et apprendre au passage.', applis: ['petits-jeux', 'ou-cest', 'ou-cest-france', 'dico-loufoque', 'juste-chiffre', 'memo-meninges', 'quiz-famille', 'quiz-musique', 'quiz-extraordinaires', 'quiz-femmes', 'goat', 'omnistat'] },
  { cle: 'creation', nom: 'La création', phrase: 'Écrire un livre, dessiner un film, exposer.', applis: ['atelierlivre', 'plan-par-plan', 'atelier-jeu-ia', 'recreer-un-site', 'marketing-simple', 'oeil-atelier', 'caillou-bleu'] },
  { cle: 'temps', nom: 'Le temps et l’espace', phrase: 'Le web d’hier et la gravité, en relief.', applis: ['retroweb', 'retrowebplus', 'retrowebnow', 'vcg'] },
];
/** Fiches d'essai du Laboratoire : pas montrées ici. */
export const EXCLUES = ['c-tranche-vite'];
/** Noms bien écrits (le registre en a certains en capitales). */
export const NOMS = { bonplan: 'Bon Plan', ecobatisol: 'Écobâtisol', 'quiz-femmes': 'Femmes extraordinaires', frigoplacard: 'Frigo-Placard', 'quiz-extraordinaires': 'Gens extraordinaires', goat: 'Goat Chèvre the King', iadebat: 'IA Débat', 'infos-perso': 'Infos Perso', 'agora-ia': 'L’Agora des IA', 'oeil-atelier': 'L’Œil de l’Atelier', 'pepiniere-ia': 'La Pépinière d’IA', 'dico-loufoque': 'Le Dico loufoque', 'juste-chiffre': 'Le Juste Chiffre', 'memo-meninges': 'Mémo-Méninges', orbit: 'Orbit', 'ou-cest': 'Où c’est ?', 'ou-cest-france': 'Où c’est en France ?', 'petits-jeux': 'Petits jeux', podcasts: 'Podcasts', promptmagic: 'Prompt Magic', proxilien: 'ProxiLien', 'quiz-famille': 'Quiz en famille', 'quiz-musique': 'Quiz musique', revolution: 'Révolution', bonplansenior: 'Senior Bon Plan', 'france-service': 'Service France', wikicom: 'Wikicom', info: 'Alphabette Info', vcg: 'VCG', indexargentmagique: 'L’Index de l’Argent Magique' };
