/**
 * locomotives.mjs — pages « Problème → Solution » (/outils/<slug>/), fiches imprimables (/partager/<slug>/) et
 * redirections mesurées sans traceur (/ouvrir/<slug>/) pour les applis locomotives (config/locomotives.config.json)
 * et pour toutes les applis actives du registre (partager + go seulement).
 * Aucune donnée n'est échangée entre les applis : ce sont des pages statiques du hub. Zéro script bloquant.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const VARIANTES = {
  famille: { titre: 'Pour un proche', accroche: 'Un petit outil que j\'utilise et que je voulais vous faire découvrir.' },
  mediatheque: { titre: 'Médiathèque & Espace numérique', accroche: 'Outil gratuit à présenter lors des ateliers et accueils du public.' },
  mairie: { titre: 'Mairie & CCAS', accroche: 'Outil gratuit à proposer aux habitants lors de l\'accueil ou des permanences.' },
  commerce: { titre: 'Association & Commerce local', accroche: 'Un outil gratuit, indépendant et sans publicité, à partager avec vos adhérents et clients.' }
};

function pageOutil(l, o, jour) {
  const url = `${o}/outils/${l.slug}/`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: l.name, url: l.domain_url, description: l.tagline, applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'All', isAccessibleForFree: true, inLanguage: 'fr', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
      publisher: { '@type': 'Organization', name: 'Alphabette SASU', url: 'https://alphabette.fr/' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: l.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }
  ];
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(l.name)} — ${esc(l.tagline)} | Alphabette</title>
<meta name="description" content="${esc(l.tagline)}. ${esc(l.benefits_3_bullets[0])}. Gratuit, sans publicité.">
<link rel="canonical" href="${esc(url)}">
<meta property="og:title" content="${esc(l.name)} — ${esc(l.tagline)}"><meta property="og:description" content="${esc(l.benefits_3_bullets[0])}">
<meta property="og:image" content="${esc(o + l.og_image_path)}"><meta property="og:url" content="${esc(url)}"><meta property="og:locale" content="fr_FR"><meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(l.name)}"><meta name="twitter:description" content="${esc(l.tagline)}">
<script type="application/ld+json">${json(ld)}</script>
<style>
 body{margin:0;background:#fffaf0;color:#1c1917;font:19px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
 main{max-width:44rem;margin:0 auto;padding:1.2rem 1rem 3rem}
 h1{font-size:1.9rem;line-height:1.2;margin:.4rem 0}h2{font-size:1.3rem;margin-top:2rem}
 .cta{display:inline-block;min-height:56px;line-height:56px;padding:0 1.6rem;background:#0f766e;color:#fff;font-weight:800;border-radius:.9rem;text-decoration:none}
 .cta:focus-visible,a:focus-visible{outline:3px solid #6d28d9;outline-offset:3px}
 a{color:#0f5f58}li{margin:.4rem 0}details{border:1px solid #d6cdb8;border-radius:.8rem;padding:.6rem 1rem;margin:.5rem 0;background:#fff}summary{min-height:48px;cursor:pointer;font-weight:700}
 @media (prefers-color-scheme:dark){body{background:#0b1220;color:#f1f5f9}a{color:#5eead4}details{background:#111a2e;border-color:#2a3a58}}
</style>
</head>
<body>
<main>
  <p><a href="${esc(o)}/">← Alphabette</a></p>
  <h1>${esc(l.name)} : ${esc(l.tagline)}</h1>
  <p><a class="cta" href="${esc(l.domain_url)}" rel="noopener">Ouvrir ${esc(l.name)}</a></p>
  <h2>Ce que vous pouvez faire</h2>
  <ul>${l.benefits_3_bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
  <h2>Vous cherchez peut-être…</h2>
  <ul>${l.target_problems.map((b) => `<li>${esc(b[0].toUpperCase() + b.slice(1))}</li>`).join('')}</ul>
  <h2>Questions fréquentes</h2>
  ${l.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('\n  ')}
  <p><a href="${esc(o)}/partager/${esc(l.slug)}/">Imprimer une fiche à afficher ou à donner (A4 / A5)</a></p>
  <p><small>Alphabette SASU — atelier indépendant : sans publicité, sans revente de données. Mis à jour le ${jour}.</small></p>
</main>
</body>
</html>
`;
}

function pageGo(a, o) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>Ouverture de ${esc(a.name)}…</title>
<style>body{font:20px/1.6 system-ui,sans-serif;max-width:32rem;margin:3rem auto;padding:0 1rem}a{display:inline-block;min-height:56px;line-height:56px;padding:0 1.4rem;background:#0f766e;color:#fff;border-radius:.9rem;font-weight:800;text-decoration:none}</style></head>
<body><p>Ouverture de <strong>${esc(a.name)}</strong>…</p><p><a id="lien" href="${esc(a.domain_url)}">Ouvrir ${esc(a.name)}</a></p>
<script>(function(){var s=(new URLSearchParams(location.search).get('src')||'direct').toLowerCase();if(!/^[a-z0-9][a-z0-9-]{0,39}$/.test(s))s='direct';
var u=${json(a.domain_url)};try{fetch('/api/communaute.php?mesure=1&app='+${json(a.slug)}+'&src='+encodeURIComponent(s),{keepalive:true,credentials:'omit'});}catch(e){}
setTimeout(function(){location.replace(u);},350);})();</script></body></html>
`;
}

function pagePartager(a, o) {
  const data = { slug: a.slug, name: a.name, benefits: a.benefits_3_bullets, tagline: a.tagline, origine: o, variantes: VARIANTES };
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Fiche à imprimer — ${esc(a.name)} | Alphabette</title>
<style>
 body{margin:0;background:#fffaf0;color:#1c1917;font:18px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
 .ecran{max-width:46rem;margin:0 auto;padding:1rem}
 label{display:block;font-weight:700;margin:.8rem 0 .2rem}select,button{min-height:48px;font:inherit;padding:.4rem .8rem;border:2px solid #7a5a2c;border-radius:.7rem;background:#fff;color:#1c1917}
 button{background:#0f766e;color:#fff;border-color:#0f766e;font-weight:800;min-width:48px}
 :focus-visible{outline:3px solid #6d28d9;outline-offset:2px}
 #fiche{background:#fff;color:#000;border:2px solid #000;margin:1rem auto;padding:8mm;max-width:190mm;box-sizing:border-box}
 #fiche h1{font-size:2.2em;margin:0 0 .2em;color:#000}#fiche .sobre{font-size:.9em;margin:0 0 .8em}
 #fiche ul{font-size:1.35em;font-weight:700;padding-left:1.2em}#fiche li{margin:.3em 0}
 #qr{width:55mm;height:55mm}#qr svg{width:100%;height:100%}.url{font:700 1.3em monospace;word-break:break-all}
 ol.etapes{font-size:1.1em;font-weight:600;padding-left:1.3em}.a5 #fiche{max-width:135mm;font-size:15px}
 @media print{
  body{background:#fff}.ecran>.regl,.ecran>p.aide{display:none!important}
  .ecran{max-width:none;padding:0}#fiche{border:0;margin:0;max-width:none;padding:0}
  *{-webkit-print-color-adjust:economy;print-color-adjust:economy}
 }
</style>
<style id="page-taille">@page{size:A4;margin:12mm}</style>
</head>
<body>
<div class="ecran" id="racine">
 <p class="aide"><a href="${esc(o)}/outils/${esc(a.slug)}/">← ${esc(a.name)}</a></p>
 <div class="regl">
  <label for="variante">Pour qui est cette fiche ?</label><select id="variante"></select>
  <label for="format">Format</label><select id="format"><option value="A4">A4</option><option value="A5">A5</option></select>
  <p><button id="imprimer" type="button">Imprimer la fiche</button></p>
 </div>
 <section id="fiche" aria-label="Fiche à imprimer">
  <h1>${esc(a.name)}</h1>
  <p class="sobre">Outil gratuit, sans pub et respectueux de votre vie privée — Alphabette</p>
  <p id="accroche"></p>
  <ul id="points"></ul>
  <div style="display:flex;gap:6mm;align-items:center;flex-wrap:wrap"><div id="qr" role="img" aria-label="QR code vers ${esc(a.name)}"></div><div><p><strong>Ou tapez cette adresse :</strong></p><p class="url" id="courte"></p></div></div>
  <h2>Comment faire ? 3 gestes</h2>
  <ol class="etapes"><li>📷 Ouvrez l'appareil photo de votre téléphone.</li><li>🎯 Pointez-le vers le carré noir et blanc.</li><li>👆 Touchez le lien qui apparaît (puis ajoutez-le à l'écran d'accueil).</li></ol>
 </section>
</div>
<script src="/assets/qrcode.js"></script>
<script>
(function(){var D=${json(data)};var $=function(i){return document.getElementById(i);};
function qr(t){qrcode.stringToBytes=function(s){return Array.prototype.slice.call(new TextEncoder().encode(s));};var q=qrcode(0,'H');q.addData(t,'Byte');q.make();var n=q.getModuleCount(),m=4,d='';
 for(var y=0;y<n;y++)for(var x=0;x<n;x++)if(q.isDark(y,x))d+='M'+(x+m)+' '+(y+m)+'h1v1h-1z';var T=n+2*m;
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+T+' '+T+'" shape-rendering="crispEdges"><rect width="'+T+'" height="'+T+'" fill="#fff"/><path d="'+d+'" fill="#000"/></svg>';}
var v=$('variante');Object.keys(D.variantes).forEach(function(k){var o=document.createElement('option');o.value=k;o.textContent=D.variantes[k].titre;v.appendChild(o);});
function rendre(){var k=v.value,src='qr-'+k;var court=D.origine.replace('https://','')+'/ouvrir/'+D.slug;var lien=D.origine+'/ouvrir/'+D.slug+'/?src='+encodeURIComponent(src);
 $('accroche').textContent=D.variantes[k].accroche;$('points').innerHTML=D.benefits.map(function(b){return '<li></li>';}).join('');
 $('points').querySelectorAll('li').forEach(function(li,i){li.textContent=D.benefits[i];});
 $('qr').innerHTML=qr(lien);$('courte').textContent=court;
 var f=$('format').value;$('page-taille').textContent='@page{size:'+f+';margin:'+(f==='A5'?'8mm':'12mm')+'}';$('racine').className='ecran '+(f==='A5'?'a5':'');}
v.onchange=$('format').onchange=rendre;$('imprimer').onclick=function(){window.print();};rendre();})();
</script>
</body>
</html>
`;
}

export async function genererLocomotives({ racine, hotes, registre, jour = new Date().toISOString().slice(0, 10) }) {
  const cfg = JSON.parse(await readFile(path.join(racine, 'config', 'locomotives.config.json'), 'utf8'));
  const locos = cfg.locomotives;
  const slugs = new Set(locos.map((l) => l.slug));
  const generiques = (registre || []).filter((a) => a.status === 'actif' && a.url && /^https:\/\//.test(a.url) && !slugs.has(a.slug)).map((a) => ({
    slug: a.slug, name: a.name, domain_url: a.url, tagline: a.description || 'Un outil gratuit de l\'atelier Alphabette',
    benefits_3_bullets: [a.description || 'Un outil utile au quotidien', 'Gratuit, sans publicité', 'Fonctionne sur téléphone, tablette et ordinateur']
  }));
  for (const { dossier, origine } of hotes) {
    for (const l of locos) {
      for (const [rep, html] of [['outils', pageOutil(l, origine, jour)], ['ouvrir', pageGo(l, origine)], ['partager', pagePartager(l, origine)]]) {
        await mkdir(path.join(dossier, rep, l.slug), { recursive: true });
        await writeFile(path.join(dossier, rep, l.slug, 'index.html'), html);
      }
    }
    for (const a of generiques) {
      for (const [rep, html] of [['ouvrir', pageGo(a, origine)], ['partager', pagePartager(a, origine)]]) {
        await mkdir(path.join(dossier, rep, a.slug), { recursive: true });
        await writeFile(path.join(dossier, rep, a.slug, 'index.html'), html);
      }
    }
    // robots.txt : /ouvrir/ et /partager/ ne sont pas à indexer ; sitemap : pages /outils/ seulement.
    const rob = path.join(dossier, 'robots.txt');
    try { let r = await readFile(rob, 'utf8'); if (!r.includes('Disallow: /ouvrir/')) await writeFile(rob, r.replace(/(User-agent: \*\n)/, '$1Disallow: /ouvrir/\nDisallow: /partager/\n')); } catch {}
    const sm = path.join(dossier, 'sitemap.xml');
    try {
      let s = await readFile(sm, 'utf8');
      const ajout = locos.filter((l) => !s.includes(`${origine}/outils/${l.slug}/`)).map((l) => `  <url><loc>${origine}/outils/${l.slug}/</loc><lastmod>${jour}</lastmod></url>\n`).join('');
      await writeFile(sm, s.replace('</urlset>', `${ajout}</urlset>`));
    } catch {}
  }
  console.log(`locomotives : ${locos.length} pages /outils/, ${locos.length + generiques.length} fiches /partager/ et /ouvrir/ (${hotes.length} hôtes)`);
}
