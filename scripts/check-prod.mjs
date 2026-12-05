#!/usr/bin/env node
/** Sentinelle de production (lecture seule) : en-têtes, vrai 404, redirections 301, temps de réponse. Sortie JSON ; code 1 si FAIL. */
const SITES = ['https://alphabette.fr', 'https://alphabette.eu'];
const ENTETES = ['strict-transport-security', 'content-security-policy', 'x-frame-options', 'x-content-type-options'];
const ANCIENNES = ['/mentions-legales.html', '/confidentialite.html', '/cgv.html'];
const appeler = (url) => fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'sentinelle' } });
const sortie = { status: 'PASS', sites: {} };
for (const base of SITES) {
  const r = { echecs: [] };
  try {
    const t0 = performance.now();
    const accueil = await appeler(base + '/');
    r.ttfbMs = Math.round(performance.now() - t0);
    r.accueil = accueil.status;
    if (accueil.status !== 200) r.echecs.push(`accueil ${accueil.status}`);
    for (const e of ENTETES) if (!accueil.headers.get(e)) r.echecs.push(`en-tête ${e} absent`);
    const inconnu = (await appeler(base + '/page-inexistante-test-qa-404')).status;
    if (inconnu !== 404) r.echecs.push(`page inexistante : ${inconnu} au lieu de 404`);
    for (const p of ANCIENNES) { const s = (await appeler(base + p)).status; if (s !== 301) r.echecs.push(`${p} : ${s} au lieu de 301`); }
  } catch (e) { r.echecs.push('injoignable : ' + e.message.slice(0, 80)); }
  if (r.echecs.length) sortie.status = 'FAIL';
  sortie.sites[base.slice(8)] = r;
}
console.log(JSON.stringify(sortie));
process.exitCode = sortie.status === 'PASS' ? 0 : 1;
