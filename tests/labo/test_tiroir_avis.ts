/**
 * tests/labo/test_tiroir_avis.ts — tiroir « Donner mon avis en 10 secondes » : correspondance note /10 ↔ étoiles,
 * priorité des catégories, préfixe de commentaire, refus de pseudo. Usage : bun tests/labo/test_tiroir_avis.ts
 */
import { NOTES, PUCES, categorieDepuisPuces, composerCommentaire } from '../../packages/shell/src/labo/tiroirAvis';

import { DELAI_UTILISATION_MS } from '../../packages/shell/src/labo/retourTest';
import { readFileSync } from 'node:fs';

let ko = 0;
const verifier = (nom: string, cond: boolean, info = '') => { if (!cond) { ko++; console.log('ÉCHEC', nom, info); } };

verifier('5 visages', NOTES.length === 5);
verifier('notes 2/4/6/8/10 ↔ 1..5 étoiles', NOTES.every((n, i) => n.etoiles === i + 1 && n.sur10 === (i + 1) * 2), JSON.stringify(NOTES));
verifier('6 puces', PUCES.length === 6);
verifier('catégorie sans puce = Autre', categorieDepuisPuces([]) === 'Autre');
verifier('bug prioritaire sur design et idée', categorieDepuisPuces(['idee', 'mobile', 'bug']) === 'Bug');
verifier('design prioritaire sur idée', categorieDepuisPuces(['idee', 'lisibilite']) === 'Design');
verifier('idée seule', categorieDepuisPuces(['idee']) === 'Idée');
verifier('commentaire : puces seules → entre crochets', /^\[.+\]$/.test(composerCommentaire(['bug'], '')));
verifier('commentaire : texte seul inchangé', composerCommentaire([], ' bonjour ') === 'bonjour');
verifier('commentaire : puces + texte', /^\[.+\] bonjour$/.test(composerCommentaire(['bug', 'mobile'], 'bonjour')));
verifier('commentaire vide', composerCommentaire([], '') === '');

verifier('bulle d’Octet : 45 s d’utilisation', DELAI_UTILISATION_MS === 45_000);
const bas = readFileSync('packages/shell/src/labo/basLibre.ts', 'utf8');
verifier('bas d’écran libre : ⚙ Confort, Pause/Masquer et souris-lanceur masqués', ['.ab-socle-bouton', '#octet-controls', 'div.ab-octet'].every((s) => bas.includes(s)));
const barre = readFileSync('public/assets/alphabette-barre.js', 'utf8');
verifier('barre autonome : mêmes règles (bas libre, entrées du menu, 45 s)', barre.includes('abt-bas-libre') && barre.includes('Réglages et confort') && barre.includes('45000'));

if (ko) { console.log(`${ko} échec(s)`); process.exit(1); }
console.log('test_tiroir_avis : OK');
