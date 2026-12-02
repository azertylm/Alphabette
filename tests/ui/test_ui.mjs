// Tests d'Alphabette UI : contrastes WCAG AAA des chartes, zones tactiles, composants accessibles, chartes de créateurs, bundle.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { verifierJeu, contraste, niveauTexte } from '../../packages/shell/src/ui/contraste.ts';
import { validerCharte, appliquerCharte, ErreurCharte } from '../../packages/shell/src/ui/chartes.ts';
import { Bouton, ChampTexte, Modale, Carte, BoutonDicter, CaseACocher } from '../../packages/shell/src/ui/composants.tsx';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const h = React.createElement;
let ok = 0;
const test = (nom, fn) => { try { fn(); ok += 1; console.log(`  ✓ ${nom}`); } catch (e) { console.error(`  ✗ ${nom}\n    ${e.message}`); process.exitCode = 1; } };

const tokens = lire('packages/shell/src/ui/tokens.css');
const css = lire('packages/shell/src/ui/ui.css');
const JETONS = ['fond', 'surface', 'encre', 'doux', 'trait', 'accent', 'sur-accent', 'lien', 'focus', 'danger', 'succes'];
const camel = (s) => s.replace(/-(\w)/g, (_, c) => c.toUpperCase());

/** Palette complète d'un bloc de tokens.css, repéré par son sélecteur exact. */
function palette(selecteur) {
  const i = tokens.indexOf(`${selecteur} {`);
  assert.ok(i >= 0, `bloc introuvable : ${selecteur}`);
  const corps = tokens.slice(i, tokens.indexOf('}', i));
  const p = {};
  for (const j of JETONS) { const m = new RegExp(`--abui-${j}:\\s*(#[0-9a-fA-F]{3,6})`).exec(corps); assert.ok(m, `${selecteur} : --abui-${j} manquant`); p[camel(j)] = m[1]; }
  return p;
}
const BLOCS = {
  'neutre · clair': ':root',
  'neutre · Onyx': "html[data-ab-theme='nuit']",
  'fr · clair': "html[data-abui-charte='fr']",
  'fr · Onyx': "html[data-abui-charte='fr'][data-ab-theme='nuit']",
  'eu · clair': "html[data-abui-charte='eu']",
  'eu · Onyx': "html[data-abui-charte='eu'][data-ab-theme='nuit']",
};

for (const [nom, sel] of Object.entries(BLOCS)) {
  test(`WCAG AAA — ${nom} : textes ≥ 7:1, bordures et focus ≥ 3:1`, () => {
    assert.deepEqual(verifierJeu(palette(sel)), []);
  });
}

test('le calcul de contraste est exact (noir/blanc = 21, identiques = 1)', () => {
  assert.equal(Math.round(contraste('#000', '#fff')), 21);
  assert.equal(contraste('#123456', '#123456'), 1);
  assert.equal(niveauTexte(7.1), 'AAA'); assert.equal(niveauTexte(5), 'AA'); assert.equal(niveauTexte(3, true), 'AA');
});

test('zones tactiles généreuses : 48 px par défaut, 56 px en grand, 64 px en très grand, 60 px en Mode simple', () => {
  assert.match(tokens, /--abui-cible: 48px/);
  assert.match(tokens, /data-ab-density='large'\] \{ --abui-cible: 56px/);
  assert.match(tokens, /data-ab-density='xlarge'\] \{ --abui-cible: 64px/);
  assert.match(tokens, /data-ab-simple='1'[^{]*\{ --abui-cible: 60px/);
  for (const sel of ['.abui-btn', '.abui-saisie', '.abui-case']) assert.match(css, new RegExp(`${sel.replace('.', '\\.')} \\{[^}]*min-height: var\\(--abui-cible\\)`), sel);
});

test('focus visible épais sur tous les composants ; mouvement réduit et couleurs forcées respectés', () => {
  assert.match(css, /:focus-visible[^{]*\{[^}]*outline: var\(--abui-anneau\) solid var\(--abui-focus\)/);
  assert.match(tokens, /--abui-anneau: 3px/);
  assert.match(css, /prefers-reduced-motion: reduce/); assert.match(css, /forced-colors: active/); assert.match(css, /data-ab-calme/);
});

test('aucune couleur codée en dur dans les composants : tout passe par les jetons', () => {
  const sansRgba = css.replace(/rgba\(5, 5, 8, \.72\)/, '');
  assert.doesNotMatch(sansRgba, /#[0-9a-fA-F]{3,6}\b/);
});

test('boutons : vrai <button>, type="button" par défaut, variantes, état désactivé lisible', () => {
  const html = renderToStaticMarkup(h(Bouton, { variante: 'secondaire' }, 'Valider'));
  assert.match(html, /^<button type="button" class="abui abui-btn abui-btn--secondaire">Valider<\/button>$/);
  assert.match(renderToStaticMarkup(h(Bouton, { disabled: true }, 'x')), /disabled/);
  assert.match(css, /\.abui-btn\[disabled\][^}]*border-style: dashed/);
});

test('champ : étiquette liée, aide et erreur reliées par aria-describedby, erreur annoncée', () => {
  const html = renderToStaticMarkup(h(ChampTexte, { label: 'Prénom', aide: 'Comme sur votre porte', erreur: 'Champ obligatoire' }));
  const id = /<input id="([^"]+)"/.exec(html)?.[1];
  assert.ok(id); assert.match(html, new RegExp(`<label[^>]*for="${id.replace(/[:]/g, '\\:')}"`));
  assert.match(html, /aria-describedby="[^"]+ [^"]+"/); assert.match(html, /aria-invalid="true"/); assert.match(html, /role="alert"/);
  assert.doesNotMatch(renderToStaticMarkup(h(ChampTexte, { label: 'A' })), /aria-describedby|aria-invalid/);
});

test('modale : fermée = rien ; ouverte = role="dialog", aria-modal, titre relié, bouton Fermer', () => {
  assert.equal(renderToStaticMarkup(h(Modale, { titre: 'T', ouverte: false, onFermer() {} }, 'x')), '');
  const html = renderToStaticMarkup(h(Modale, { titre: 'Bonjour', ouverte: true, onFermer() {} }, h('p', null, 'Contenu')));
  assert.match(html, /role="dialog"/); assert.match(html, /aria-modal="true"/); assert.match(html, /aria-labelledby="/); assert.match(html, /tabindex="-1"/); assert.match(html, />Fermer</);
});

test('carte, case à cocher (jamais pré-cochée par le composant), dictée (bouton nommé, état annoncé)', () => {
  assert.match(renderToStaticMarkup(h(Carte, { titre: 'Titre' }, 'x')), /<section class="abui abui-carte"><h3/);
  assert.doesNotMatch(renderToStaticMarkup(h(CaseACocher, { label: 'Je veux' })), /checked/);
  const d = renderToStaticMarkup(h(BoutonDicter, { onTexte() {} }));
  assert.match(d, /aria-label="Dicter"/); assert.match(d, /aria-pressed="false"/); assert.match(d, /role="status"/);
});

const bon = { fond: '#ffffff', surface: '#f5f5f5', encre: '#000000', doux: '#333333', trait: '#595959', accent: '#0000aa', surAccent: '#ffffff', lien: '#0000aa', focus: '#aa0000', danger: '#aa0000', succes: '#006600', barreFond: '#000044', barreEncre: '#ffffff' };
const onyx = { fond: '#000000', surface: '#111111', encre: '#ffffff', doux: '#dddddd', trait: '#999999', accent: '#99aaff', surAccent: '#000000', lien: '#99aaff', focus: '#ffff66', danger: '#ff9999', succes: '#99ff99', barreFond: '#000000', barreEncre: '#ffffff' };

function fausseRacine() {
  const styles = [];
  return { dataset: {}, styles, ownerDocument: { getElementById: () => null, createElement: () => ({}), head: { appendChild: (s) => styles.push(s) } } };
}

test('charte de créateur : acceptée si AAA dans les deux modes, posée sur la page', () => {
  const c = { nom: 'mon-site', jour: bon, onyx };
  assert.deepEqual(validerCharte(c), []);
  const r = fausseRacine();
  assert.equal(appliquerCharte(c, r), 'mon-site');
  assert.equal(r.dataset.abuiCharte, 'perso'); assert.equal(r.dataset.univers, 'perso');
  assert.match(r.styles[0].textContent, /--abui-accent:#0000aa/); assert.match(r.styles[0].textContent, /--abu-eco-fond:#000044/);
});

test('charte de créateur : refusée si un contraste est insuffisant, avec la paire fautive', () => {
  const faible = { nom: 'faible', jour: { ...bon, doux: '#999999' }, onyx };
  assert.ok(validerCharte(faible).some((p) => /texte secondaire sur fond/.test(p.paire)));
  assert.throws(() => appliquerCharte(faible, fausseRacine()), ErreurCharte);
});

test('charte de créateur : couleur ou police piégée refusée (aucune injection CSS)', () => {
  assert.ok(validerCharte({ nom: 'x', jour: { ...bon, accent: 'red;}body{display:none' }, onyx }).length > 0);
  assert.throws(() => appliquerCharte({ nom: 'police', police: 'Arial;}body{display:none', jour: bon, onyx }, fausseRacine()), /Police refusée/);
  assert.throws(() => appliquerCharte({ nom: 'a b', jour: bon, onyx }, fausseRacine()), /nom d’une charte/);
});

test('chartes d’origine : fr = vitrine, eu = labo (double barre), neutre sans univers', () => {
  const r = fausseRacine();
  appliquerCharte('fr', r); assert.deepEqual([r.dataset.abuiCharte, r.dataset.univers], ['fr', 'vitrine']);
  appliquerCharte('eu', r); assert.deepEqual([r.dataset.abuiCharte, r.dataset.univers], ['eu', 'labo']);
  appliquerCharte('neutre', r); assert.equal(r.dataset.abuiCharte, undefined);
});

test('module de voix : une seule voix (alphabetteAudio), jamais speechSynthesis direct dans le socle', () => {
  for (const f of ['composants.tsx', 'navigateur.ts', 'theme.ts', 'chartes.ts']) assert.doesNotMatch(lire(`packages/shell/src/ui/${f}`), /speechSynthesis/, f);
  assert.match(lire('packages/shell/src/ui/composants.tsx'), /BoutonEcouter as BoutonLire/);
});

test('distribution : exports du paquet, scripts de build, bundle et feuille générés', () => {
  const pkg = JSON.parse(lire('packages/shell/package.json'));
  assert.equal(pkg.exports['./ui'], './src/ui/index.ts'); assert.equal(pkg.exports['./ui.css'], './src/ui/ui-complet.css');
  const racinePkg = JSON.parse(lire('package.json'));
  assert.match(racinePkg.scripts['build:ui'], /alphabette-ui\.js/); assert.match(racinePkg.scripts.build, /build:ui/);
  assert.ok(existsSync(path.join(racine, 'public/assets/alphabette-ui.js')) && existsSync(path.join(racine, 'public/assets/alphabette-ui.css')), 'lancer bun run build:ui');
  assert.match(lire('docs/ALPHABETTE-UI.md'), /alphabette-ui\.js/);
});

console.log(`${ok} vérifications passées`);
