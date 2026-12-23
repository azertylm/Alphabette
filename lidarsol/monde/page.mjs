import { ACCENTS } from './plan.mjs';
const e = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const PRELUDE = `<script>(function(){var r=document.documentElement;r.classList.add('ls');try{var p=JSON.parse(localStorage.getItem('alphabette.prefs')||'{}');if(p.theme!=='jour'&&p.theme!=='nuit'){p.theme='nuit';localStorage.setItem('alphabette.prefs',JSON.stringify(p))}r.setAttribute('data-ab-theme',p.theme)}catch(e){r.setAttribute('data-ab-theme','nuit')}})()</script>`;
const barre = (sous) => `<script src="/assets/alphabette-barre.js" data-cle="lidarsol" data-nom="LIDARSOL" data-sous-titre="${sous}" data-accent="#ffb11a" data-masquer="defilement"></script>`;
const tete = ({ titre, desc, hote, chemin = '/', v }) => `<!doctype html>
<html lang="fr" class="ls">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(titre)}</title>
<meta name="description" content="${e(desc)}">
<link rel="canonical" href="https://${hote}${chemin}">
<meta name="theme-color" content="#080618">
<meta property="og:type" content="website"><meta property="og:site_name" content="LIDARSOL"><meta property="og:title" content="${e(titre)}"><meta property="og:description" content="${e(desc)}"><meta property="og:url" content="https://${hote}${chemin}"><meta property="og:image" content="https://${hote}/r/partage.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/r/lidarsol.webp" type="image/webp">
<link rel="manifest" href="/l/app.webmanifest"><link rel="apple-touch-icon" href="/r/icone.png">
<link rel="preload" href="/l/unbounded.woff2" as="font" type="font/woff2" crossorigin>
${PRELUDE}
<link rel="stylesheet" href="/l/habit.css?v=${v}"><link rel="stylesheet" href="/l/monde.css?v=${v}">
</head>`;
const pied = `<footer><a href="/">LIDARSOL</a><a href="https://alphabette.fr">alphabette.fr</a><a href="https://alphabette.eu">alphabette.eu</a><a href="/mentions/">Mentions légales</a><a href="https://alphabette.fr/confidentialite">Confidentialité</a><a href="mailto:contact@alphabette.fr">Nous écrire</a></footer>`;

const NOMBRES = ['zéro', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
export function pageMonde({ quartiers, hote, v }) {
  const nb = quartiers.reduce((s, q) => s + q.applis.filter((a) => a.brut).length, 0), desc = `${nb} applications gratuites à explorer dans une ville en 3D posée sur l’eau : quotidien, droits, intelligence artificielle, infos, jeux, création.`;
  return `${tete({ titre: 'LIDARSOL — le monde 3D des outils utiles', desc, hote, v })}
<body>
${barre('Le monde 3D des outils')}
<canvas id="monde" aria-hidden="true"></canvas>
<nav class="rail" aria-label="Quartiers">${quartiers.map((q, i) => `<a href="#q-${q.cle}" data-rail="${i}"><span>${e(q.nom)}</span></a>`).join('')}</nav>
<main>
<section class="arrivee" data-etape="-1">
<h1>Vos outils ont pris du relief.</h1>
<p>${nb} applications gratuites, réparties sur ${NOMBRES[quartiers.length] ?? quartiers.length} îles. Faites défiler pour embarquer.</p>
<div class="actions"><a class="btn btn--soleil" href="#q-${quartiers[0].cle}">Embarquer</a><a class="btn btn--verre" href="#tous">Trouver un outil</a></div>
</section>
${quartiers.map((q, i) => `<section class="quartier" id="q-${q.cle}" data-etape="${i}" aria-label="${e(q.nom)}"><div class="vue"><div class="scene"></div>
<div class="fiche"><h2>${e(q.nom)}</h2><h3 data-nom aria-live="polite">${e(q.applis[0].nom)}</h3><p data-desc>${e(q.applis[0].desc)}</p><a class="btn btn--soleil" data-ouvrir href="${e(q.applis[0].url)}">Ouvrir</a></div>
<div class="bas"><button class="fleche" type="button" data-prec aria-label="Outil précédent"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div class="quai" role="group" aria-label="Outils du quartier">${q.applis.map((a) => `<button type="button" data-choix aria-pressed="false" aria-label="${e(a.nom)}" title="${e(a.nom)}"><img src="/r/${a.image}.webp?v=${v}" alt="" width="64" height="64" loading="lazy"></button>`).join('')}</div><button class="fleche" type="button" data-suiv aria-label="Outil suivant"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>
</div></section>`).join('\n')}
<section class="tous" id="tous" data-etape="${quartiers.length}">
<div class="tete"><h2>Tous les outils</h2>
<label class="recherche"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg><input type="search" id="chercher" placeholder="Que voulez-vous faire ?" aria-label="Chercher un outil" autocomplete="off"></label></div>
<p class="rien" id="rien" hidden>Aucun outil ne correspond. Essayez un mot plus court, comme « quiz » ou « facture ».</p>
${quartiers.map((q, i) => `<div class="bloc" style="--a:${ACCENTS[i] ?? ACCENTS[0]}"><div class="intitule"><h3>${e(q.nom)}</h3><p>${e(q.phrase)}</p></div><ul class="grille">${q.applis.map((a) => `<li data-mots="${e(`${a.nom} ${a.desc} ${q.nom} ${a.slug} ${a.brut?.name ?? ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase())}"><a class="carte" href="${e(a.url)}"><span class="vitrine"><img src="/r/${a.image}.webp?v=${v}" alt="" width="260" height="260" loading="lazy">${a.nouveau ? '<em>Nouveau</em>' : ''}</span><strong>${e(a.nom)}</strong><span class="mots">${e(a.desc)}</span></a></li>`).join('')}</ul></div>`).join('\n')}
</section>
<section class="apropos"><img src="/r/lidarsol.webp?v=${v}" alt="Un satellite relève des panneaux solaires sous le soleil" width="260" height="260" loading="lazy"><div><h2>Une ville du futur, née à La Grande-Motte</h2><p>Les pyramides de La Grande-Motte, imaginées par l’architecte Jean Balladur dans les années 1960, ont servi de point de départ à ces îles. Les outils, eux, sont ceux d’Alphabette : gratuits jusqu’au 7 mai 2027, sans publicité.</p><p>Le mouvement vous gêne ? Le menu « ⋯ » propose un mode simple, sans animation.</p></div></section>
</main>
${pied}
<script>window.LIDARSOL=${JSON.stringify({ v, quartiers: quartiers.map((q) => ({ cle: q.cle, r: q.r, applis: q.applis.map((a) => ({ cle: a.image, nom: a.nom, desc: a.desc, url: a.url })) })) }).replace(/</g, '\\u003c')};
(function(){var c=document.getElementById('chercher'),l=[].slice.call(document.querySelectorAll('.grille li')),b=[].slice.call(document.querySelectorAll('.bloc')),r=document.getElementById('rien');c.addEventListener('input',function(){var m=c.value.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().split(/\\s+/).filter(function(x){return x.length>1}),n=0;l.forEach(function(i){var ok=m.every(function(x){return i.dataset.mots.indexOf(x)>=0});i.hidden=!ok;if(ok)n++});b.forEach(function(x){x.hidden=!x.querySelector('li:not([hidden])')});r.hidden=n>0});document.addEventListener('pointermove',function(e){var k=e.target.closest&&e.target.closest('.carte');if(!k)return;var q=k.getBoundingClientRect();k.style.setProperty('--x',(e.clientX-q.left)/q.width-.5);k.style.setProperty('--y',(e.clientY-q.top)/q.height-.5)},{passive:true})})();</script>
<script type="module" src="/l/monde.js?v=${v}"></script>
</body></html>
`;
}
export const pageMentions = ({ hote, v }) => `${tete({ titre: 'Mentions légales — LIDARSOL', desc: 'Éditeur et hébergeur de lidarsol.fr et lidarsol.eu.', hote, chemin: '/mentions/', v })}
<body>${barre('Mentions légales')}<main class="texte"><h1>Mentions légales</h1>
<h2>Éditeur</h2><p>Les sites lidarsol.fr et lidarsol.eu sont édités par Alphabette SASU (en cours d’immatriculation), La Grande-Motte (34280), France. Directeur de la publication : Valentin Richaud. Contact : <a href="mailto:contact@alphabette.fr">contact@alphabette.fr</a>.</p>
<h2>Hébergeur</h2><p>OVH SAS, 2 rue Kellermann, 59100 Roubaix, France. Téléphone : 1007.</p>
<h2>Applications</h2><p>LIDARSOL présente en 3D les applications de l’écosystème Alphabette. Les conditions, les tarifs et la politique de confidentialité sont ceux d’<a href="https://alphabette.fr/confidentialite">alphabette.fr</a>. Les réponses produites par une intelligence artificielle sont données à titre indicatif.</p></main>${pied}</body></html>
`;
