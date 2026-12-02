/**
 * scripts/labo/evolutions.mjs — étape 5 du pipeline : le journal « Évolutions », en français clair (docs/labo/PIPELINE-RETOURS.md).
 *
 *   node scripts/labo/evolutions.mjs generer [--feedbacks /tmp/feedbacks.json] [--sortie data/labo/evolutions.json]
 *       → fusionne, SANS jamais rien effacer, les changements réellement publiés (data/labo/changelog-labo.json) et les avis passés
 *         « implemented » (data/labo/decisions.json) dans le journal public data/labo/evolutions.json (alphabette.eu/evolutions/).
 *
 * Honnêteté : une ligne n'existe que pour un changement DÉJÀ en ligne ; chaque ligne dit d'où elle vient (avis de visiteurs, contrôle
 * automatique, Atelier, Agent Chaos) ; le nombre de retours est celui des avis réellement liés. Aucun texte technique : les jargons sont refusés.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const lireJson = (p, d) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return d; } };
const ORIGINES = {
  avis: 'Grâce aux retours des visiteurs',
  controle: 'Détecté par un contrôle automatique',
  atelier: 'Détecté par l\'Atelier qualité',
  chaos: 'Détecté par l\'Agent Chaos (essais en conditions difficiles)',
};
/** Mots que le grand public ne comprend pas : une ligne qui en contient est signalée (jamais publiée telle quelle sans reformulation). */
const JARGON = /\b(regex|stacktrace|stack trace|commit|merge|pull request|\bPR\b|refactor|dépendance|npm|bun\b|tsc|webpack|vite\b|null|undefined|NaN|typeerror|api rest|cors|dom\b|css\b|bundle|polyfill|hash)\b/i;

export const jargonDans = (t) => (JARGON.exec(String(t ?? '')) ?? [])[0] ?? null;
const empreinte = (...p) => createHash('sha256').update(p.join('|')).digest('hex').slice(0, 12);
const jour = (iso) => String(iso ?? '').slice(0, 10);

export function fusionner(journal, { changelog = {}, decisions = {}, feedbacks = [], noms = {} }) {
  const entrees = [...(journal.entrees ?? [])];
  const connus = new Set(entrees.map((e) => e.id));
  const dejaAvis = new Set(entrees.flatMap((e) => e.avis ?? []));
  const ajouts = [];
  const ajouter = (e) => { if (!connus.has(e.id)) { connus.add(e.id); entrees.push(e); ajouts.push(e); } };

  for (const [app, p] of Object.entries(changelog.apps ?? {})) {
    for (const c of p.changements ?? []) {
      if (!c.probleme || !c.amelioration) continue;
      const avis = [...new Set(c.avis ?? [])];
      ajouter({
        id: `ev_${empreinte(app, jour(p.passage), c.amelioration)}`, date: p.passage, app_id: app, app: noms[app] ?? app,
        avant: c.probleme, apres: c.amelioration, origine: c.origine ?? 'controle', origine_libelle: ORIGINES[c.origine ?? 'controle'] ?? ORIGINES.controle,
        avis, retours: avis.length,
      });
      avis.forEach((a) => dejaAvis.add(a));
    }
  }
  // Avis « implemented » qui n'ont pas (encore) de ligne dans le changelog : on les relie à leur appli si l'avis est connu.
  for (const [id, d] of Object.entries(decisions.decisions ?? decisions)) {
    if (d?.status !== 'implemented' || !d.changelog_public_message || dejaAvis.has(id)) continue;
    const fb = feedbacks.find((f) => f.id === id);
    ajouter({
      id: `ev_${empreinte(id)}`, date: d.decided_at ?? null, app_id: fb?.app_id ?? null, app: fb ? noms[fb.app_id] ?? fb.app_id : 'Alphabette',
      avant: null, apres: d.changelog_public_message, origine: 'avis', origine_libelle: ORIGINES.avis, avis: [id], retours: 1,
    });
  }
  entrees.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return { entrees, ajouts };
}

const __fichier = fileURLToPath(import.meta.url);
if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === pathToFileURL(__fichier).href) {
  const [commande, ...args] = process.argv.slice(2);
  const opt = (nom, d) => { const i = args.indexOf(`--${nom}`); return i >= 0 ? args[i + 1] : d; };
  if (commande === 'generer') {
    const dest = opt('sortie', 'data/labo/evolutions.json');
    const registre = lireJson('data/apps-registry.json', { apps: [] }).apps ?? [];
    const communaute = lireJson('data/apps-communaute.json', { apps: [] }).apps ?? [];
    const noms = Object.fromEntries([...registre, ...communaute].map((a) => [a.id, String(a.name ?? a.id).replace(/\s*\(.*\)$/, '')]));
    const avant = lireJson(dest, { entrees: [] });
    const { entrees, ajouts } = fusionner(avant, {
      changelog: lireJson('data/labo/changelog-labo.json', { apps: {} }), decisions: lireJson('data/labo/decisions.json', { decisions: {} }),
      feedbacks: opt('feedbacks') ? lireJson(opt('feedbacks'), { feedbacks: [] }).feedbacks : [], noms,
    });
    const jargon = ajouts.filter((e) => jargonDans(e.avant) || jargonDans(e.apres));
    for (const e of jargon) console.warn(`⚠️ ${e.id} (${e.app}) contient un terme technique (« ${jargonDans(e.avant) ?? jargonDans(e.apres)} ») : à reformuler dans changelog-labo.json.`);
    const sortie = {
      _aide: 'Journal public « Évolutions » (alphabette.eu/evolutions/). Généré par scripts/labo/evolutions.mjs : on ajoute, on n\'efface jamais. Une ligne = un changement réellement en ligne, relié aux avis qui l\'ont provoqué.',
      genere_le: new Date().toISOString(), total: entrees.length, entrees,
    };
    mkdirSync(path.dirname(dest), { recursive: true });
    writeFileSync(dest, JSON.stringify(sortie, null, 2) + '\n');
    console.log(`Évolutions : ${ajouts.length} nouvelle(s) ligne(s), ${entrees.length} au total.`);
  } else {
    console.error('Usage : generer [--feedbacks f] [--sortie f]');
    process.exit(2);
  }
}
