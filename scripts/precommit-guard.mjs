#!/usr/bin/env node
/** Garde-fou avant commit (fichiers indexés) : pas de Google Fonts, pas d'image publique > 200 Ko, JS et JSON valides. */
import { execFileSync, spawnSync } from 'node:child_process';
import vm from 'node:vm';

const git = (...a) => execFileSync('git', a, { maxBuffer: 64 * 1024 * 1024 });
const fichiers = git('diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z').toString().split('\0').filter(Boolean);
const refus = [];
for (const f of fichiers) {
  const site = /^(public|src|vitrine|pages-fr|labo|packages\/shell\/src)\/|^index\.html$/.test(f);
  if (site && /\.(png|jpe?g|webp|avif|gif)$/i.test(f)) {
    const octets = Number(git('cat-file', '-s', `:${f}`).toString());
    if (octets > 200 * 1024) refus.push(`${f} : image de ${Math.round(octets / 1024)} Ko (> 200 Ko) ; lancer scripts/optimiser-medias.mjs`);
    continue;
  }
  if (!/\.(html|css|js|mjs|cjs|ts|tsx|json|php)$/i.test(f)) continue;
  const texte = git('show', `:${f}`).toString();
  if (site && /fonts\.(googleapis|gstatic)\.com/.test(texte)) refus.push(`${f} : Google Fonts interdit (polices dans public/assets/fonts/)`);
  if (/\.json$/i.test(f) && !/tsconfig|fixtures/.test(f)) {
    try { JSON.parse(texte.replace(/^﻿/, '')); } catch (e) { refus.push(`${f} : JSON invalide (${e.message.slice(0, 80)})`); }
  }
  if (/\.(js|mjs|cjs)$/i.test(f) && !/fixtures/.test(f)) {
    let valide = false;
    try { new vm.Script(texte.replace(/^#!.*/, '')); valide = true; } catch { /* peut-être un module */ }
    if (!valide) {
      const r = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: texte.replace(/^#!.*/, '') });
      if (r.status !== 0) refus.push(`${f} : erreur de syntaxe JavaScript`);
    }
  }
}
if (refus.length) { console.error('Commit refusé :\n - ' + refus.slice(0, 20).join('\n - ')); process.exit(1); }
