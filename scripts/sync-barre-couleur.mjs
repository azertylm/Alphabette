#!/usr/bin/env node
/**
 * Recopie packages/shell/src/ui/barreCouleur.ts (types retirés) dans public/assets/alphabette-barre.js,
 * entre les repères /* BARRE-COULEUR:DEBUT *​/ et /* BARRE-COULEUR:FIN *​/ : une seule source pour la barre React et la barre autonome.
 *   node scripts/sync-barre-couleur.mjs           écrit
 *   node scripts/sync-barre-couleur.mjs --verifier  échoue si la copie n'est pas à jour
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(path.join(racine, 'packages/shell/src/ui/barreCouleur.ts'), 'utf8');
const code = transformSync(source.replace(/^export /gm, ''), { loader: 'ts', target: 'es2017', minifyWhitespace: false, legalComments: 'none' }).code.trim();
const bloc = `/* BARRE-COULEUR:DEBUT (généré par scripts/sync-barre-couleur.mjs depuis packages/shell/src/ui/barreCouleur.ts : ne pas modifier ici) */\n${code}\n/* BARRE-COULEUR:FIN */`;
const cible = path.join(racine, 'public/assets/alphabette-barre.js');
const actuel = readFileSync(cible, 'utf8');
const re = /\/\* BARRE-COULEUR:DEBUT[\s\S]*?\/\* BARRE-COULEUR:FIN \*\//;
if (!re.test(actuel)) { console.error('Repères BARRE-COULEUR absents de alphabette-barre.js'); process.exit(2); }
const nouveau = actuel.replace(re, () => bloc);
if (process.argv.includes('--verifier')) {
  if (nouveau !== actuel) { console.error('alphabette-barre.js n’est pas à jour : lancer node scripts/sync-barre-couleur.mjs'); process.exit(1); }
  console.log('alphabette-barre.js à jour'); process.exit(0);
}
writeFileSync(cible, nouveau); console.log('alphabette-barre.js : couleurs de barre synchronisées');
