#!/usr/bin/env node
/**
 * Écrit docs/COULEURS-BARRE.md : couleurs de la double barre (haut / bas) de chaque application Alphabette du hub et du
 * laboratoire (couleur d'identité lue dans data-accent), en jour et Onyx, sur .fr et .eu. Vitrine figée et applis de
 * créateurs tiers exclues. Les valeurs viennent de packages/shell/src/ui/barreCouleur.ts (la même source que les barres).
 */
import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { paletteBarre } from '../packages/shell/src/ui/barreCouleur.ts';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const trouvees = [];
function parcourir(dossier) {
  for (const nom of readdirSync(dossier)) {
    const p = path.join(dossier, nom);
    if (statSync(p).isDirectory()) { parcourir(p); continue; }
    if (!nom.endsWith('.html')) continue;
    const m = /data-accent="(#[0-9a-fA-F]{6})"/.exec(readFileSync(p, 'utf8'));
    if (m) trouvees.push({ fichier: path.relative(racine, p), accent: m[1].toLowerCase() });
  }
}
parcourir(path.join(racine, 'public')); parcourir(path.join(racine, 'labo'));
const nomDe = (f) => f.replace(/^(public|labo)\//, '').replace(/(\/index)?\.html$/, '').replace(/^pages\//, 'labo · ').replace(/^apps\//, '');
const parAccent = new Map();
for (const t of trouvees.sort((a, b) => a.fichier.localeCompare(b.fichier))) parAccent.set(t.accent, [...(parAccent.get(t.accent) || []), nomDe(t.fichier)]);
const ligne = (a) => {
  const c = (th, si) => { const p = paletteBarre(a, th, si); return `\`${p.primary}\` / \`${p.secondary}\``; };
  return `| \`${a}\` | ${parAccent.get(a).join(', ')} | ${c('jour', 'fr')} | ${c('jour', 'eu')} | ${c('nuit', 'fr')} | ${c('nuit', 'eu')} |`;
};
const sortie = [
  '# Couleurs de la double barre, application par application',
  '',
  'Généré par `node scripts/recap-couleurs-barre.mjs` depuis `packages/shell/src/ui/barreCouleur.ts` (même calcul que les barres).',
  'Chaque cellule : barre supérieure / barre de l\'application. Texte ≥ 7:1, bordures et focus ≥ 3:1, `.eu` toujours plus clair que `.fr`.',
  '',
  '| Couleur d\'identité | Applications | Clair .fr | Clair .eu | Onyx .fr | Onyx .eu |',
  '|---|---|---|---|---|---|',
  ...[...parAccent.keys()].sort().map(ligne), '',
].join('\n');
writeFileSync(path.join(racine, 'docs', 'COULEURS-BARRE.md'), sortie);
console.log(`docs/COULEURS-BARRE.md : ${parAccent.size} couleurs, ${trouvees.length} pages`);
