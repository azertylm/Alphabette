// Contrôle bloquant « Abonnement » : une appli héritée d'AI Studio avec l'ancienne offre ne doit jamais être publiée.
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { scanner } from '../../scripts/labo/controle-abonnement.mjs';

const ex = { apps: [], fichiers: [], fichiers_offre_groupee: ['src/shell/pricing.ts'] };
const faire = (fichiers) => {
  const d = mkdtempSync(path.join(os.tmpdir(), 'abo-'));
  for (const [nom, txt] of Object.entries(fichiers)) { mkdirSync(path.dirname(path.join(d, nom)), { recursive: true }); writeFileSync(path.join(d, nom), txt); }
  return d;
};

// 1. L'ancienne offre est bloquée sous toutes ses formes.
for (const txt of ['<p>40 € / an pour toutes les applis</p>', 'Toutes les applications Alphabette : 40 € TTC / an', 'tarif 40€ par an (abonnement)', 'Lancement de l’abonnement payant le 7 mai', 'offre bouquet Alphabette']) {
  assert.ok(scanner(faire({ 'src/Bar.tsx': txt }), ex).length > 0, `devrait être bloqué : ${txt}`);
}
// 2. Le texte officiel passe.
assert.deepEqual(scanner(faire({ 'src/Bar.tsx': '<p>Gratuit jusqu’au 7 mai 2027, puis 15 € / an par application, tarif unique.</p>' }), ex), []);
// 3. Faux positifs écartés : bouquet de fleurs, prix de travaux, tests.
assert.deepEqual(scanner(faire({ 'src/data.ts': 'un bouquet de fleurs', 'src/devis.ts': 'isolation : 40 € le m²', 'tests/x.mjs': 'bouquet 40 € applis' }), ex), []);
// 4. Fichiers exemptés (commentaire du shell officiel).
assert.deepEqual(scanner(faire({ 'src/shell/pricing.ts': '// aucun bouquet, jamais d’offre multi-applis' }), ex), []);
console.log('OK test_controle_abonnement');
