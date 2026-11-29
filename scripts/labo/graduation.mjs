/**
 * scripts/labo/graduation.mjs — Agent de Graduation : du Laboratoire (alphabette.eu) à la Vitrine (alphabette.fr).
 *
 *   node scripts/labo/graduation.mjs eligibles /tmp/feedbacks.json [/tmp/chaos.json]
 *       → JSON : pour chaque appli du Laboratoire, les 3 conditions et le verdict, + le message pour Valentin.
 *   node scripts/labo/graduation.mjs preparer <app_id> /tmp/feedbacks.json
 *       → prépare le paquet de déploiement (sur la branche courante, jamais sur main) :
 *         registre « vitrine » + « certifie », version figée (vitrine.ref = commit testé sur .eu) ou copie
 *         de la page dans vitrine/, entrée data/labo/graduation.json. La publication sur .fr n'a lieu
 *         qu'après la fusion, sur ordre explicite de Valentin.
 *         Avant tout, l'Agent Gardien (gardien.mjs) audite l'appli : une régression bloque le transfert.
 *
 * Conditions (gouvernance : data/labo/gouvernance.json, calculées par scripts/labo/gouvernance.mjs) :
 *   0. l'application est AU PROPRIÉTAIRE : jamais une application de créateur tiers (elles restent sur alphabette.eu) ;
 *   1. statut « validée » = stabilité (0 bug critique ouvert ni récent, 0 erreur JavaScript, contrôles de l'Atelier réussis)
 *      + accessibilité WCAG AAA mesurée + 10 avis positifs vérifiés avec 75 % d'avis positifs ;
 *   2. plus strict, conservé de l'Agent de Graduation : note moyenne ≥ 4,5/5 et au moins 20 avis vérifiés (« transfert_fr »).
 * Au pré-rendu (scripts/labo/seo.mjs), la note et le nombre d'avis enregistrés ici alimentent le JSON-LD.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { applicationsDuLabo, chargerConfig, chargerContexte, conditionsTransfert, evaluer, peutAllerSurFr } from './gouvernance.mjs';

const lireJson = (p, d) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return d; } };
const ecrireJson = (p, d) => writeFileSync(p, JSON.stringify(d, null, 2) + '\n');
const [commande, ...args] = process.argv.slice(2);

const CONFIG = chargerConfig();
if (!CONFIG) { console.error('Configuration de gouvernance introuvable : data/labo/gouvernance.json'); process.exit(2); }
const JOURS_CALME = CONFIG.criteres.stabilite.jours_sans_bug_critique;

/** Bilan d'une appli : les conditions de transfert, toutes issues de la gouvernance (aucun seuil écrit en dur ici). */
function bilan(app, ctx) {
  const ev = evaluer(app, ctx, CONFIG);
  const t = conditionsTransfert(ev, CONFIG);
  const m = ev.criteres.communaute.mesure;
  const conditions = {
    proprietaire: { ok: ev.proprietaire, auteur: ev.auteur },
    statut: t.statut,
    note: t.note,
    avis: t.avis,
    stabilite: ev.criteres.stabilite,
    accessibilite: ev.criteres.accessibilite,
    communaute: ev.criteres.communaute,
  };
  const verrou = peutAllerSurFr(ev, CONFIG);
  return { moyenne: m.moyenne, avis: m.avis, positifs: m.positifs, conditions, raisons: verrou.raisons, evaluation: ev, eligible: verrou.ok && t.note.ok && t.avis.ok };
}

if (commande === 'eligibles') {
  const ctx = chargerContexte({ feedbacks: args[0] ?? '/tmp/feedbacks.json', chaos: args[1] ?? '/tmp/chaos.json' });
  const resultats = applicationsDuLabo()
    .filter((a) => a.status === 'actif' && !a.vitrine)
    .map((a) => { const b = bilan(a, ctx); return { app_id: a.id, nom: a.name, statut: b.evaluation.statut, proprietaire: b.evaluation.proprietaire, ...b }; });
  const prets = resultats.filter((r) => r.eligible);
  console.log(JSON.stringify({
    genere_le: new Date().toISOString(),
    criteres: { note_min: CONFIG.transfert_fr.note_moyenne_min, avis_min: CONFIG.transfert_fr.avis_verifies_min, avis_positifs_min: CONFIG.criteres.communaute.avis_positifs_min, jours_sans_bug_critique: JOURS_CALME, wcag: 'AAA' },
    eligibles: prets.map((r) => r.app_id),
    messages: prets.map((r) => `🚀 ${r.nom} est « validée » : stable, accessible (WCAG AAA) et approuvée par la communauté — ${String(r.moyenne).replace('.', ',')}/5 sur ${r.avis} avis vérifiés, 0 bug critique depuis ${JOURS_CALME} jours sur alphabette.eu. Veux-tu que je la transfère sur alphabette.fr ?`),
    apps: resultats.map(({ evaluation, ...r }) => r),
  }, null, 2));
} else if (commande === 'preparer') {
  const [appId, fichier = '/tmp/feedbacks.json'] = args;
  const ctx = chargerContexte({ feedbacks: fichier, chaos: '/tmp/chaos.json' });
  const registre = lireJson('data/apps-registry.json', { apps: [] });
  const sources = lireJson('data/apps-sources.json', { apps: {} });
  const app = registre.apps.find((a) => a.id === appId);
  if (!app) throw new Error(`Appli inconnue : ${appId}`);
  const b = bilan(app, ctx);
  // Verrou d'architecture : une application de créateur tiers ne va JAMAIS sur alphabette.fr, même sur ordre pressant.
  if (!b.evaluation.proprietaire) {
    console.error(`⛔ ${app.name} est une application de créateur (${b.evaluation.auteur}) : elle reste sur alphabette.eu. ${CONFIG.regle_architecture.texte}`);
    process.exit(6);
  }
  if (!b.eligible && !process.argv.includes('--forcer-sur-ordre-de-valentin')) {
    console.error(`${app.name} ne remplit pas les conditions :`, JSON.stringify(Object.fromEntries(Object.entries(b.conditions).filter(([, c]) => !c.ok))));
    process.exit(2);
  }
  // Agent Gardien Ergonomie & Sobriété : passe obligatoire, sans contournement possible.
  // Il compare la version de .eu à la précédente (dernier transfert, sinon la version en ligne sur .fr).
  const gardien = spawnSync(process.execPath, ['scripts/labo/gardien.mjs', 'audit', appId, '--enregistrer', '--sortie', `/tmp/eco-score-${appId}.json`],
    { stdio: ['ignore', 'ignore', 'inherit'], env: { NODE_PATH: '/tmp/pw/node_modules', ...process.env } });
  if (gardien.status !== 0) {
    console.error(gardien.status === 1
      ? `⛔ Transfert de ${app.name} bloqué par l'Agent Gardien (régression d'accessibilité ou de sobriété) : à corriger sur .eu d'abord.`
      : `⛔ L'Agent Gardien n'a pas pu auditer ${app.name} (Playwright installé ? npm i playwright dans /tmp/pw). Transfert bloqué.`);
    process.exit(3);
  }
  // Conseil des Agents : un GO récent (7 jours) sur la version candidate exacte est obligatoire.
  const conseil = lireJson(`data/labo/conseil/${appId}.json`, null);
  if (!conseil || conseil.verdict !== 'GO' || Date.now() - Date.parse(conseil.evalue_le) > 7 * 86400e3) {
    console.error(`⛔ Transfert de ${app.name} bloqué : pas de GO récent du Conseil des Agents (bun scripts/labo/conseil/conseil.ts …).` +
      (conseil ? ` Dernier verdict : ${conseil.verdict}, ${conseil.evalue_le.slice(0, 10)}.` : ''));
    process.exit(5);
  }
  const ecos = lireJson('data/labo/eco_scores.json', { apps: {} });
  if (ecos.apps[appId]) { ecos.apps[appId].vitrine = true; ecrireJson('data/labo/eco_scores.json', ecos); }
  const date = new Date().toISOString();
  let hote = '';
  try { hote = new URL(app.url).hostname.replace(/^www\./, ''); } catch {}
  const cle = Object.entries(sources.apps).find(([c, s]) => hote === `${c}.alphabette.fr` || (s.domains ?? []).includes(hote))?.[0];
  let version;
  if (cle) {
    // Le commit testé sur .eu (branche principale) devient la version figée de la vitrine.
    const src = sources.apps[cle];
    version = execFileSync('git', ['ls-remote', `https://github.com/${src.repo}.git`, `refs/heads/${src.branch || 'main'}`], { encoding: 'utf8' }).split('\t')[0];
    if (conseil.version_candidate && conseil.version_candidate !== version) {
      console.error(`⛔ Le Conseil a jugé la version ${conseil.version_candidate.slice(0, 7)}, mais .eu est maintenant en ${version.slice(0, 7)} : nouveau Conseil nécessaire.`);
      process.exit(5);
    }
    // Historique des versions de .fr : l'actuelle devient N-1, cible d'un retour arrière de la Sentinelle.
    const rel = lireJson('data/labo/releases.json', { apps: {} });
    const histo = (rel.apps[cle] ??= []);
    if (histo.some((r) => r.ref === version && r.statut === 'retiree')) {
      console.error(`⛔ La version ${version.slice(0, 7)} a été retirée de .fr par la Sentinelle : elle doit être corrigée avant une nouvelle graduation.`);
      process.exit(4);
    }
    for (const r of histo) if (r.statut === 'en_ligne') r.statut = 'stable';
    histo.push({ ref: version, depuis: date.slice(0, 10), statut: 'en_ligne' });
    ecrireJson('data/labo/releases.json', rel);
    src.vitrine = { ref: version, depuis: date.slice(0, 10) };
    ecrireJson('data/apps-sources.json', sources);
  } else {
    // Page du hub : la version du Laboratoire est copiée telle quelle dans vitrine/<page>/.
    const page = new URL(app.url).pathname.replace(/^\/|\/$/g, '').split('/')[0];
    if (!page || !existsSync(`public/${page}`)) throw new Error(`Page du hub introuvable pour ${appId}`);
    cpSync(`public/${page}`, `vitrine/${page}`, { recursive: true });
    version = `vitrine/${page}`;
  }
  app.vitrine = true;
  app.certifie = { date: date.slice(0, 10), moyenne: b.moyenne, avis: b.avis };
  ecrireJson('data/apps-registry.json', registre);
  const grad = lireJson('data/labo/graduation.json', { apps: {} });
  grad.apps[appId] = { date, moyenne: b.moyenne, avis: b.avis, positifs: b.positifs, version, statut: b.evaluation.statut, conditions: b.conditions };
  ecrireJson('data/labo/graduation.json', grad);
  console.log(JSON.stringify({ app_id: appId, nom: app.name, version, moyenne: b.moyenne, avis: b.avis, prochaine_etape: 'Pull Request du hub « Graduation : <appli> » — fusion seulement sur ordre explicite de Valentin.' }, null, 2));
} else {
  console.error('Usage : eligibles <feedbacks.json> [chaos.json] | preparer <app_id> <feedbacks.json>');
  process.exit(1);
}
