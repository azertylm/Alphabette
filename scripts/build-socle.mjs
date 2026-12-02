// build-socle.mjs — copie shared/alphabette-socle/ vers public/assets/ (statique, aucune dépendance).
import { cpSync, mkdirSync, copyFileSync } from 'node:fs';
const src = 'shared/alphabette-socle', out = 'public/assets';
mkdirSync(`${out}/socle`, { recursive: true });
for (const f of ['coffre-byok.js', 'sauvegarde-locale.js', 'tiroir-confort.js', 'socle-aaa.css']) copyFileSync(`${src}/${f}`, `${out}/socle/${f}`);
copyFileSync(`${src}/alphabette-socle.js`, `${out}/alphabette-socle.js`);
console.log('socle : 5 fichiers copiés dans public/assets/');