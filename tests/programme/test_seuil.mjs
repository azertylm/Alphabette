// Seuil adaptatif : la formule JS (gouvernance) et PHP (_programme.php) doivent donner les mêmes résultats avec les mêmes constantes.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { seuilAvisAdaptatif } from '../../scripts/labo/gouvernance.mjs';

const cfg = JSON.parse(readFileSync('data/labo/gouvernance.json', 'utf8'));
const a = cfg.criteres.communaute.seuil_adaptatif;
let ko = 0;
const verif = (nom, cond, d = '') => { if (!cond) { ko++; console.error(`✗ ${nom} ${d}`); } };

const attendu = { 0: 10, 50: 10, 100: 10, 101: 11, 400: 20, 900: 30, 2500: 50, 10000: 50 };
for (const [n, v] of Object.entries(attendu)) verif(`JS ${n} participants → ${v}`, seuilAvisAdaptatif(Number(n), cfg) === v, String(seuilAvisAdaptatif(Number(n), cfg)));

const php = readFileSync('serveur/php/createurs/_programme.php', 'utf8');
const const_ = (nom) => Number(new RegExp(`const ${nom} = ([0-9.]+);`).exec(php)?.[1]);
verif('constantes PHP = JSON', const_('SEUIL_BASE') === a.base && const_('SEUIL_REFERENCE') === a.participants_reference && const_('SEUIL_EXPOSANT') === a.exposant && const_('SEUIL_PLAFOND') === a.plafond && const_('SEUIL_FENETRE_JOURS') === a.fenetre_jours);
verif('départ = 10 avis et 75 %', cfg.criteres.communaute.avis_positifs_min === 10 && cfg.criteres.communaute.ratio_positif_min === 0.75);

const sortie = execFileSync('php', ['-r', `define('X',1); $_SERVER['SCRIPT_FILENAME']='x'; function env_reglage($n){return '';} require 'serveur/php/createurs/_programme.php'; foreach ([0,50,100,101,400,900,2500,10000,333,1234] as $n) echo $n,'=',seuil_avis_adaptatif($n),"\\n";`], { encoding: 'utf8' });
for (const l of sortie.trim().split('\n')) { const [n, v] = l.split('=').map(Number); verif(`PHP = JS pour ${n}`, seuilAvisAdaptatif(n, cfg) === v, `${seuilAvisAdaptatif(n, cfg)} ≠ ${v}`); }

if (ko) { console.error(`${ko} échec(s)`); process.exit(1); }
console.log('✓ seuil adaptatif : JS, PHP et gouvernance.json concordent');
