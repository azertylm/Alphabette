/**
 * Versions audio du Cycle du Caillou Bleu : bloc « Écouter ce tome » ajouté aux fiches des tomes, sur alphabette.eu SEULEMENT.
 * Les MP3 ne sont pas dans `main` : ils vivent sur la branche `audio-caillou-bleu` (dossier audio/cycle-du-caillou-bleu/),
 * récupérée par deploy-ovh.yml avant la construction. Un tome n'affiche son bloc que si TOUS ses fichiers sont là, au bon
 * poids : jamais de lecteur mort. Titres, durées et poids : data/audio-caillou-bleu.json (durées lues dans les fichiers).
 */
import { cp, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = '/le-cycle-du-caillou-bleu';
const AUDIO = '/audio/cycle-du-caillou-bleu';
const VERSION = '1';
const e = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 1 160 s → « 19 min » ; 10 570 s → « 2 h 56 ». */
export function dureeLisible(s) {
  const m = Math.round(s / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
}
/** 1 160 s → « 19 min 20 s » (durée exacte d'un chapitre). */
export function dureeExacte(s) {
  const t = Math.round(s);
  return `${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')} s`;
}
const poids = (o) => `${(o / 1e6).toFixed(1).replace('.', ',')} Mo`;

export function blocTome(n, tome) {
  const total = tome.chapitres.reduce((a, c) => a + c.duree, 0);
  const lignes = tome.chapitres.map((c, i) => {
    const k = i + 1;
    const src = `${AUDIO}/tome-${n}/chapitre-${k}.mp3`;
    return `  <li class="ec-chap" data-chapitre="${k}" data-src="${src}" data-duree="${c.duree}" data-titre="${e(c.titre)}">
    <button type="button" class="ec-jouer" hidden aria-label="${e(`Écouter le chapitre ${k} du tome ${n} : ${c.titre}`)}"><span class="ec-ico" aria-hidden="true"></span></button>
    <div class="ec-info"><span class="ec-num">Chapitre ${k}</span><strong>${e(c.titre)}</strong><span class="ec-duree">${dureeExacte(c.duree)}</span></div>
    <a class="ec-tel" href="${src}" download="${e(`Caillou Bleu - Tome ${n} - Chapitre ${k}.mp3`)}" aria-label="${e(`Télécharger le MP3 du chapitre ${k} : ${c.titre} (${poids(c.octets)})`)}">Télécharger le MP3 <span>(${poids(c.octets)})</span></a>
  </li>`;
  }).join('\n');
  return `<section class="ecoute" id="ecouter" data-tome="${n}" data-titre="${e(tome.titre)}" aria-labelledby="ecouter-titre">
<h2 id="ecouter-titre">Écouter ce tome</h2>
<p class="ec-total"><strong>${dureeLisible(total)}</strong> d’écoute · ${tome.chapitres.length} chapitres</p>
${tome.note ? `<p class="ec-note">${e(tome.note)}</p>\n` : ''}<button type="button" class="btn ec-reprendre" hidden></button>
<div class="ec-lecteur" hidden role="group" aria-label="Lecteur audio"></div>
<ol class="ec-liste">
${lignes}
</ol>
<p class="ec-mention">Lecture audio générée par intelligence artificielle, dans une voix de synthèse choisie par l’auteur.</p>
</section>
`;
}

/** Insère le bloc juste après la présentation du livre (et sa liste de chapitres), et un bouton « Écouter » en tête de fiche. */
export function insererTome(html, n, tome) {
  const presentation = html.indexOf('<h2>Le livre en quelques mots</h2>');
  const suite = presentation < 0 ? -1 : html.indexOf('<h2', presentation + 5);
  if (suite < 0) throw new Error(`fiche du tome ${n} : repère « Le livre en quelques mots » introuvable`);
  let h = `${html.slice(0, suite)}${blocTome(n, tome)}\n${html.slice(suite)}`;
  h = h.replace(/(<a class="btn sec" href="#telecharger">)/, '<a class="btn sec" href="#ecouter">Écouter</a>$1');
  return h.replace('</head>', `<link rel="stylesheet" href="${BASE}/ecoute.css?v=${VERSION}">\n</head>`)
    .replace('</body>', `<script src="${BASE}/ecoute.js?v=${VERSION}" defer></script>\n</body>`);
}

export async function ajouterEcoute(eu, racine) {
  const { tomes } = JSON.parse(await readFile(path.join(racine, 'data', 'audio-caillou-bleu.json'), 'utf8'));
  const source = path.join(racine, 'audio', 'cycle-du-caillou-bleu');
  const prets = [];
  for (const [n, tome] of Object.entries(tomes)) {
    // « en_attente » : audio pas encore validé par Valentin (tome 4 : la lecture ne suit pas le texte publié).
    if (tome.en_attente) { console.log(`écoute : tome ${n} en attente, bloc non affiché`); continue; }
    const tailles = await Promise.all(tome.chapitres.map((_, i) => stat(path.join(source, `tome-${n}`, `chapitre-${i + 1}.mp3`)).then((s) => s.size, () => -1)));
    if (tailles.some((t, i) => t !== tome.chapitres[i].octets)) { console.log(`écoute : tome ${n} sans audio (fichiers absents ou différents), bloc non affiché`); continue; }
    const fiche = path.join(eu, 'le-cycle-du-caillou-bleu', `tome-${n}`, 'index.html');
    await writeFile(fiche, insererTome(await readFile(fiche, 'utf8'), n, tome));
    const cible = path.join(eu, 'audio', 'cycle-du-caillou-bleu', `tome-${n}`);
    await mkdir(cible, { recursive: true });
    await cp(path.join(source, `tome-${n}`), cible, { recursive: true });
    prets.push(n);
  }
  if (!prets.length) return prets;
  for (const f of ['ecoute.css', 'ecoute.js']) await cp(path.join(racine, 'labo', 'ecoute', f), path.join(eu, 'le-cycle-du-caillou-bleu', f));
  // Page du Cycle : un lien « Écouter » par tome disponible.
  const index = path.join(eu, 'le-cycle-du-caillou-bleu', 'index.html');
  let h = await readFile(index, 'utf8');
  for (const n of prets) {
    const total = tomes[n].chapitres.reduce((a, c) => a + c.duree, 0);
    h = h.replace(new RegExp(`(<li><span class="n">Tome ${n}</span>.*?)(</li>)`), `$1<a class="ec-lien" href="${BASE}/tome-${n}/#ecouter">Écouter le tome ${n} (${dureeLisible(total)})</a>$2`);
  }
  await writeFile(index, h);
  console.log(`écoute : tomes ${prets.join(', ')} en audio sur alphabette.eu`);
  return prets;
}
