/**
 * scripts/labo/garde-fous.mjs — étape 3 du pipeline : rien n'est publié sans ces garde-fous (docs/labo/PIPELINE-RETOURS.md).
 *
 *   node scripts/labo/garde-fous.mjs securite [--base origin/main]      analyse les lignes AJOUTÉES (secrets, eval, speechSynthesis direct…)
 *   node scripts/labo/garde-fous.mjs verifier [--base origin/main] [--sortie f] [--ticket fb_…]
 *       → lance : non-régression (lint + tests), sécurité, WCAG AAA (check:a11y) ; écrit un verdict JSON ; code 1 si un garde-fou échoue.
 *   node scripts/labo/garde-fous.mjs portail <ticket|-> [--resultats f] [--triage f] [--autorisations f]
 *       → feu vert de publication : garde-fous OK ET, pour un Niveau 2 / changement structurel, accord écrit de Valentin.
 *
 * Les correctifs de l'agent arrivent par branche + Pull Request (aperçu isolé) ; la fusion sur main reste un acte humain (fusion-auto.mjs).
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const lireJson = (p, d) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return d; } };

/** Fichiers jamais analysés : jeux d'essai des tests et définition des règles elles-mêmes (ils contiennent volontairement des exemples dangereux). */
const IGNORES = [/^tests\//, /^scripts\/labo\/garde-fous\.mjs$/, /^docs\//, /\.md$/];

/** Fichiers où une règle ne s'applique pas (c'est là qu'elle est implémentée ou testée). */
const EXCEPTIONS = { speechSynthesis: [/^packages\/shell\/src\/audio\//, /^tests\//, /^docs\//, /\.md$/, /^scripts\/labo\/garde-fous\.mjs$/] };

export const REGLES = [
  { id: 'secret_cle_api', gravite: 'bloquant', re: /\b(sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{30,}|gh[pousr]_[A-Za-z0-9]{30,}|xox[abp]-[A-Za-z0-9-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/, texte: 'une clé ou un jeton semble écrit en clair' },
  { id: 'secret_affectation', gravite: 'bloquant', re: /\b(api[_-]?key|secret|token|password|mot_de_passe)\b["']?\s*[:=]\s*["'][A-Za-z0-9_\-./+=]{16,}["']/i, texte: 'un secret semble affecté en dur' },
  { id: 'eval_dynamique', gravite: 'bloquant', re: /\beval\s*\(|new\s+Function\s*\(/, texte: 'exécution de code dynamique (eval / new Function)' },
  { id: 'html_non_sur', gravite: 'important', re: /\.(innerHTML|outerHTML)\s*=(?!=)|document\.write\s*\(|dangerouslySetInnerHTML/, texte: 'insertion de HTML non filtré (risque XSS)' },
  { id: 'script_externe_http', gravite: 'bloquant', re: /<script[^>]+src=["']http:\/\//i, texte: 'script chargé en HTTP non chiffré' },
  { id: 'cle_ia_envoyee', gravite: 'bloquant', re: /(localStorage|sessionStorage)\.setItem\(\s*["'][^"']*(api[_-]?key|cle[_-]?ia)[^"']*["']\s*,[^)]*\)\s*;?\s*\n?.*fetch\(\s*["']\/api/i, texte: 'la clé d\'IA risque de partir vers le serveur' },
  { id: 'speech_direct', gravite: 'important', re: /\bspeechSynthesis\b/, texte: 'speechSynthesis en direct : utiliser alphabetteAudio', exceptions: 'speechSynthesis' },
];

/** Analyse un diff unifié : ne regarde que les lignes ajoutées (+), jamais le code existant. */
export function scannerDiff(diff) {
  const trouvailles = [];
  let fichier = '';
  let ligne = 0;
  for (const l of String(diff).split('\n')) {
    if (l.startsWith('+++ ')) { fichier = l.slice(4).replace(/^b\//, ''); continue; }
    if (l.startsWith('@@')) { ligne = Number((/\+(\d+)/.exec(l) ?? [])[1] ?? 0) - 1; continue; }
    if (l.startsWith('+') && !l.startsWith('+++')) {
      ligne++;
      if (IGNORES.some((x) => x.test(fichier))) continue;
      if (/^(data\/|package-lock|bun\.lock)/.test(fichier) && !/\.(mjs|js|ts|tsx|php|html)$/.test(fichier)) continue;
      for (const r of REGLES) {
        if (r.exceptions && EXCEPTIONS[r.exceptions]?.some((x) => x.test(fichier))) continue;
        if (r.re.test(l)) trouvailles.push({ regle: r.id, gravite: r.gravite, fichier, ligne, probleme: r.texte });
      }
    } else if (!l.startsWith('-')) ligne++;
  }
  return trouvailles;
}

function diffDepuis(base) {
  try { return execFileSync('git', ['diff', '--unified=0', `${base}...HEAD`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); }
  catch { return execFileSync('git', ['diff', '--unified=0', base], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); }
}

const lancer = (cmd, args) => { const r = spawnSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 }); return { ok: r.status === 0, sortie: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim().split('\n').slice(-8).join('\n') }; };

export function verdictPortail(resultats, fiche, autorisations = {}) {
  const raisons = [];
  for (const [nom, g] of Object.entries(resultats?.garde_fous ?? {})) if (!g.ok) raisons.push(`garde-fou « ${nom} » en échec`);
  if (!resultats?.garde_fous || !['non_regression', 'securite', 'wcag_aaa'].every((k) => resultats.garde_fous[k])) raisons.push('les 3 garde-fous (non-régression, sécurité, WCAG AAA) n\'ont pas tous été exécutés');
  const aut = fiche ? autorisations[fiche.id]?.decision : null;
  let humain = 'non_requise';
  if (fiche?.niveau === 2) {
    humain = aut === 'accepte' ? 'accordee' : aut === 'refuse' ? 'refusee' : 'requise';
    if (humain !== 'accordee') raisons.push(humain === 'refusee' ? 'Valentin a refusé ce changement' : 'changement majeur : l\'accord écrit de Valentin est obligatoire (data/labo/autorisations.json)');
  }
  return { autorise: raisons.length === 0, validation_humaine: humain, raisons };
}

const __fichier = fileURLToPath(import.meta.url);
if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === pathToFileURL(__fichier).href) {
  const [commande, ...args] = process.argv.slice(2);
  const opt = (nom, d) => { const i = args.indexOf(`--${nom}`); return i >= 0 ? args[i + 1] : d; };
  if (commande === 'securite') {
    const t = scannerDiff(diffDepuis(opt('base', 'origin/main')));
    for (const x of t) console.error(`${x.gravite === 'bloquant' ? '⛔' : '⚠️'} ${x.fichier}:${x.ligne} — ${x.probleme}`);
    console.log(t.length ? `${t.length} point(s) de sécurité` : 'Sécurité : rien à signaler dans les lignes ajoutées.');
    process.exit(t.some((x) => x.gravite === 'bloquant') ? 1 : 0);
  } else if (commande === 'verifier') {
    const base = opt('base', 'origin/main');
    const secu = scannerDiff(diffDepuis(base));
    const lint = lancer('bun', ['run', 'lint']);
    const tests = lint.ok ? lancer('bun', ['run', 'test']) : { ok: false, sortie: 'non lancé : le lint a échoué' };
    const a11y = lancer('node', ['scripts/check-a11y.mjs']);
    const resultats = {
      ticket: opt('ticket', null), base, date: new Date().toISOString(),
      garde_fous: {
        non_regression: { ok: lint.ok && tests.ok, detail: lint.ok ? tests.sortie : lint.sortie },
        securite: { ok: !secu.some((x) => x.gravite === 'bloquant'), trouvailles: secu },
        wcag_aaa: { ok: a11y.ok, detail: a11y.sortie },
      },
    };
    writeFileSync(opt('sortie', 'garde-fous.json'), JSON.stringify(resultats, null, 2) + '\n');
    for (const [k, g] of Object.entries(resultats.garde_fous)) {
      console.log(`${g.ok ? '✅' : '⛔'} ${k}`);
      if (!g.ok) console.log(g.trouvailles ? g.trouvailles.map((x) => `   ${x.fichier}:${x.ligne} — ${x.probleme}`).join('\n') : String(g.detail ?? '').split('\n').map((l) => `   ${l}`).join('\n'));
    }
    process.exit(Object.values(resultats.garde_fous).every((g) => g.ok) ? 0 : 1);
  } else if (commande === 'portail') {
    const ticket = args[0] && args[0] !== '-' ? args[0] : null;
    const triage = lireJson(opt('triage', 'data/labo/triage.json'), { retours: [] });
    const fiche = ticket ? triage.retours.find((f) => f.id === ticket) ?? null : null;
    if (ticket && !fiche) { console.error(`⛔ ${ticket} : absent du tri (data/labo/triage.json) — impossible de savoir s'il est majeur ; traité comme Niveau 2.`); }
    const v = verdictPortail(lireJson(opt('resultats', 'garde-fous.json'), {}), ticket ? fiche ?? { id: ticket, niveau: 2 } : null, lireJson(opt('autorisations', 'data/labo/autorisations.json'), {}).autorisations);
    console.log(v.autorise ? '✅ Feu vert : la correction peut être proposée à la fusion.' : `⛔ Bloqué : ${v.raisons.join(' ; ')}`);
    process.exit(v.autorise ? 0 : 1);
  } else {
    console.error('Usage : securite | verifier | portail <ticket|->');
    process.exit(2);
  }
}
