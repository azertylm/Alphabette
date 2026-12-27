// Variantes AVIF : une image d'origine remplacée ne doit jamais rester masquée par son ancienne variante.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (r) => JSON.parse(readFileSync(path.join(r, 'src/data/images-avif.json'), 'utf8'));
const liste = lire(racine);
for (const [adresse, empreinte] of Object.entries(liste.octet)) {
  const f = path.join(racine, 'public', adresse);
  assert.equal(crypto.createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 16), empreinte, `${adresse} a changé : relancer scripts/images-avif.mjs`);
  assert.ok(existsSync(f.replace(/\.webp$/, '.avif')), `${adresse} : variante AVIF absente`);
}
const tmp = mkdtempSync(path.join(tmpdir(), 'ab-avif-'));
for (const d of ['src/data', 'public/avif', 'public/covers', 'public/assets/alphabette-banniere.webp']) cpSync(path.join(racine, d), path.join(tmp, d), { recursive: true });
const lancer = () => execFileSync('node', [path.join(racine, 'scripts/images-avif.mjs'), '--liste'], { env: { ...process.env, ALPHABETTE_ROOT: tmp } });
lancer();
const cle = Object.keys(lire(tmp).images).find((k) => k.startsWith('/covers/'));
writeFileSync(path.join(tmp, 'public', decodeURIComponent(cle)), 'nouvelle image');
lancer();
assert.ok(!lire(tmp).images[cle], 'image remplacée : variante périmée retirée de la liste');
console.log('images AVIF : OK');
