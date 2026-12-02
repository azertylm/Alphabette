// Couleurs de la double barre par application : WCAG AAA pour TOUTE teinte, .eu plus clair que .fr, copie autonome identique.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { paletteBarre, hslVersHex, contrasteBarre } from '../../packages/shell/src/ui/barreCouleur.ts';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let ok = 0;
const test = (nom, fn) => { try { fn(); ok += 1; console.log(`  ✓ ${nom}`); } catch (e) { console.error(`  ✗ ${nom}\n    ${e.message}`); process.exitCode = 1; } };

// Toutes les couleurs d'identité des pages du hub et du laboratoire + un balayage complet des teintes, saturations et clartés.
const accents = new Set(['#2563eb', '#c0392b', '#b45309', '#be185d', '#0f766e', '#6366f1', '#be123c', '#6d28d9', '#4338ca', '#0d9488', '#c2410c', '#7c3aed', '#fb7185', '#5b3df5', '#7a5a2c', '#db2777', '#334155', '#4c1d95', '#ffff00', '#ffffff', '#000000', '#808080', '#fde047', '#22c55e']);
for (let t = 0; t < 360; t += 6) for (const s of [0.1, 0.35, 0.6, 0.85, 1]) for (const l of [25, 50, 75]) accents.add(hslVersHex(t, s, l));

const COMBOS = [['jour', 'fr'], ['jour', 'eu'], ['nuit', 'fr'], ['nuit', 'eu']];

test(`texte ≥ 7:1, bordures, bouton actif et focus ≥ 3:1 — ${accents.size} couleurs × jour/Onyx × .fr/.eu`, () => {
  for (const a of accents) for (const [th, si] of COMBOS) {
    const p = paletteBarre(a, th, si); const ou = `${a} ${th} ${si}`;
    const texte = [['text', 'primary'], ['doux', 'primary'], ['text2', 'secondary'], ['text2', 'chip'], ['text2', 'chipH'], ['muted2', 'secondary'], ['muted2', 'chip'], ['onAccent', 'accent'], ['onSiteOn', 'siteOn']];
    for (const [f, b] of texte) assert.ok(contrasteBarre(p[f], p[b]) >= 7, `${ou} : ${f} sur ${b} = ${contrasteBarre(p[f], p[b]).toFixed(2)}`);
    const ui = [['border', 'secondary'], ['border', 'chip'], ['accent', 'secondary'], ['siteOn', 'primary'], ['focus', 'primary'], ['focus2', 'secondary'], ['focus2', 'chip']];
    for (const [f, b] of ui) assert.ok(contrasteBarre(p[f], p[b]) >= 3, `${ou} : ${f} sur ${b} = ${contrasteBarre(p[f], p[b]).toFixed(2)}`);
  }
});

test('.eu plus clair que .fr (fond de chaque barre), en jour comme en Onyx, pour toute couleur', () => {
  const lum = (hex) => { const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((s) => (s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  for (const a of accents) for (const th of ['jour', 'nuit']) {
    const fr = paletteBarre(a, th, 'fr'), eu = paletteBarre(a, th, 'eu');
    assert.ok(lum(eu.primary) > lum(fr.primary), `${a} ${th} : barre supérieure .eu pas plus claire`);
    assert.ok(lum(eu.secondary) > lum(fr.secondary), `${a} ${th} : barre de l'appli .eu pas plus claire`);
  }
});

test('la couleur de chaque application domine : deux teintes différentes donnent deux barres différentes (jamais un gris commun)', () => {
  const vus = new Set();
  for (const a of ['#c0392b', '#0f766e', '#6d28d9', '#b45309', '#be185d', '#4338ca']) for (const [th, si] of COMBOS) {
    const p = paletteBarre(a, th, si); const cle = `${th}${si}${p.primary}`; assert.ok(!vus.has(cle), `doublon ${cle}`); vus.add(cle);
    const rgb = [1, 3, 5].map((i) => parseInt(p.primary.slice(i, i + 2), 16)); assert.ok(Math.max(...rgb) - Math.min(...rgb) >= 6, `${a} ${th} ${si} : barre supérieure sans teinte (${p.primary})`);
  }
});

test('copie autonome (alphabette-barre.js) identique à la source TypeScript', () => {
  execFileSync('node', [path.join(racine, 'scripts/sync-barre-couleur.mjs'), '--verifier'], { stdio: 'pipe' });
  const m = /\/\* BARRE-COULEUR:DEBUT[^\n]*\n([\s\S]*?)\/\* BARRE-COULEUR:FIN \*\//.exec(readFileSync(path.join(racine, 'public/assets/alphabette-barre.js'), 'utf8'));
  const copie = new Function(`${m[1]}; return { paletteBarre };`)();
  for (const a of ['#c0392b', '#0f766e', '#fb7185', '#334155', '#ffff00']) for (const [th, si] of COMBOS) assert.deepEqual(copie.paletteBarre(a, th, si), paletteBarre(a, th, si));
});

test('les deux barres ne lisent plus l’accent de l’appli : palette chaude --abu-*, jamais de vert', () => {
  const css = readFileSync(path.join(racine, 'packages/shell/src/pop/barres.css'), 'utf8');
  assert.doesNotMatch(css, /var\(--app-bar-/, 'barres.css ne doit plus lire --app-bar-* (teinte de l’appli)');
  for (const v of ['--abu-eco-fond', '--abu-bar2', '--abu-bar2-accent', '--abu-big', '--abu-or']) assert.match(css, new RegExp(v + '\\b'), v);
  const sansCommentaires = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const vert = sansCommentaires.match(/#[0-9a-f]{6}\b/gi).filter((h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return g > r + 12 && g >= b - 4; });
  assert.deepEqual(vert, [], 'couleur verte / pétrole restante dans barres.css : ' + vert.join(', '));
  assert.match(readFileSync(path.join(racine, 'public/assets/alphabette-barre.js'), 'utf8'), /appliquerCouleursBarre\(app\.accent\)/);
  assert.match(readFileSync(path.join(racine, 'packages/shell/src/AppShell.tsx'), 'utf8'), /appliquerCouleursBarre\(/);
  assert.match(readFileSync(path.join(racine, 'packages/shell/src/ui/barreCouleur.ts'), 'utf8'), /meta\[name="theme-color"\]/);
});

test('palette chaude des barres : texte ≥ 7:1 sur chaque fond, jour comme nuit, .fr comme .eu', () => {
  const css = readFileSync(path.join(racine, 'packages/shell/src/pop/barres.css'), 'utf8');
  const lum = (h) => { const f = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }; const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const blocs = [...css.matchAll(/(html\[data-univers='(?:labo|vitrine)'\](?:\[data-ab-theme='nuit'\])?) \{([^}]*)\}/g)];
  assert.equal(blocs.length, 4, 'quatre jeux de jetons (.fr / .eu × jour / nuit)');
  for (const [, sel, corps] of blocs) {
    const t = Object.fromEntries([...corps.matchAll(/--abu-([a-z0-9-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
    for (const [fond, texte] of [['eco-fond', 'eco-encre'], ['eco-fond', 'eco-doux'], ['bar2', 'bar2-encre'], ['bar2', 'bar2-doux'], ['bar2-puce', 'bar2-encre'], ['bar2-puce-h', 'bar2-encre'],
      ['bar2-accent', 'bar2-sur-accent'], ['big', 'sur-accent'], ['fond', 'encre'], ['fond', 'doux'], ['puce', 'encre'], ['puce-h', 'encre'], ['or', 'or-encre'], ['don', null]]) {
      const c = cr(t[fond], texte ? t[texte] : '#ffffff'); assert.ok(c >= 7, `${sel} ${fond}/${texte || 'blanc'} = ${c.toFixed(2)} < 7`);
    }
    for (const [fond, trait] of [['bar2', 'bar2-trait'], ['fond', 'trait'], ['bar2', 'bar2-accent']]) assert.ok(cr(t[fond], t[trait]) >= 3, `${sel} ${fond}/${trait} < 3`);
  }
});

console.log(`${ok} vérifications passées`);
