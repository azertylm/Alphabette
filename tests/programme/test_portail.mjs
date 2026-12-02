// Structure du portail /proposer/ : double barre, charte .fr/.eu, deux onglets, dictée, aperçu, charte à 3 cases, AAA (jetons abui), liens d'entrée.
import { readFileSync } from 'node:fs';
let ko = 0;
const verif = (nom, cond) => { if (!cond) { ko++; console.error(`✗ ${nom}`); } };
const h = readFileSync('labo/pages/proposer.html', 'utf8');

verif('double barre autonome', /src="\/assets\/alphabette-barre\.js(\?[^"]*)?"[^>]*data-masquer="defilement"/.test(h));
verif('kit d\'interface chargé', h.includes('/assets/alphabette-ui.css') && h.includes('/assets/alphabette-ui.js'));
verif('charte .eu / .fr posée avant le kit', h.indexOf('data-abui-charte') < h.indexOf('alphabette-ui.js') && /alphabette\\.eu/.test(h));
verif('deux onglets accessibles', /role="tablist"/.test(h) && (h.match(/role="tab"\s/g) ?? []).length === 2 && h.includes("J'ai déjà une application") && h.includes('Créez et hébergez mon application pour moi'));
verif('navigation clavier des onglets', h.includes("'ArrowRight'") && h.includes("'Home'"));
verif('test d\'intégration + détection de blocage', h.includes("Tester l'intégration dans Alphabette") && h.includes('<iframe') && h.includes('X-Frame-Options') && h.includes('setTimeout'));
verif('deux formules', h.includes('external_free') && h.includes('hosted_creator_20') && h.includes('20 €/an'));
verif('dictée sur les champs de description', (h.match(/data-abui-dicter="#(idee|description|fonctions|ia-prevue)"/g) ?? []).length === 4);
verif('sélecteur IA à 3 choix', ['sans', 'gratuite', 'byok'].every((v) => h.includes(`name="ia" value="${v}"`)));
verif('aperçu de carte (nom, description, catégorie, icône, couleur)', ['c-nom', 'c-desc', 'c-cat', 'c-icone', 'couleurs', 'emojis'].every((i) => h.includes(`id="${i}"`)));
verif('charte : 3 cases obligatoires', ['c1', 'c2', 'c3'].every((i) => h.includes(`id="${i}"`)) && h.includes('aucun traçage'));
verif('bloc pédagogique repliable (7 jours, 5 actions, 15 €, 10 €/5 €, 20 €)', /<details id="principe">/.test(h) && ['7 jours', '5 actions gratuites', '15 € par an', '10 € pour vous', '5 € pour Alphabette', '20 € par an', 'automatiquement'].every((t) => h.includes(t)));
verif('textes adaptés au domaine', h.includes('Vous êtes dans le Laboratoire') && h.includes('Vous êtes sur la Vitrine') && h.includes('Laboratoire alphabette.eu'));
verif('API du Laboratoire depuis .fr', h.includes("'https://alphabette.eu'") && h.includes('X-Alphabette'));
verif('aucune couleur de texte codée en dur (jetons abui seulement)', !/\sco[l]or:\s*#[0-9a-f]{3,6}/i.test(h.replace(/\.pc-carte__icone[^}]*}/g, '')));
verif('aucun speechSynthesis direct', !h.includes('speechSynthesis'));
verif('pas de pop-up au démarrage', !/alert\(|confirm\(|prompt\(/.test(h));
for (const [f, motif] of [['src/components/Accueil.tsx', '/proposer/'], ['src/components/BasAccueil.tsx', '/proposer/'], ['labo/pages/createur.html', '/proposer/'], ['labo/pages/badge.html', '/proposer/']]) verif(`lien d'entrée dans ${f}`, readFileSync(f, 'utf8').includes(motif));
verif('page copiée par le build sur .fr et .eu', /'createur', 'proposer'\]/.test(readFileSync('scripts/build-static.mjs', 'utf8')) && readFileSync('scripts/build-static.mjs', 'utf8').includes("path.join(sortie, 'proposer'"));
if (ko) { console.error(`${ko} échec(s)`); process.exit(1); }
console.log('✓ portail /proposer/ : structure conforme');
