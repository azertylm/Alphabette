/**
 * Étapes Architect, Design, Build, Backend et Launch : fabrique un site neuf à partir de la carte.
 * Tout le code et toutes les phrases ci-dessous sont écrits pour Alphabette ; rien ne vient du site d'origine.
 */
import { PALETTES } from './couleurs';
import type { ACompleter, Carte, Projet, Recreation, TypeSection } from './types';

const ECHAP: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const e = (t: string) => t.replace(/[&<>"']/g, (c) => ECHAP[c]);
const maj = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export const PAGES: Record<string, { fichier: string; titre: string }> = {
  accueil: { fichier: 'index.html', titre: 'Accueil' },
  produits: { fichier: 'produits.html', titre: 'Produits' },
  services: { fichier: 'services.html', titre: 'Services' },
  tarifs: { fichier: 'tarifs.html', titre: 'Tarifs' },
  galerie: { fichier: 'galerie.html', titre: 'Galerie' },
  histoire: { fichier: 'a-propos.html', titre: 'À propos' },
  actualites: { fichier: 'actualites.html', titre: 'Actualités' },
  faq: { fichier: 'questions.html', titre: 'Questions' },
  contact: { fichier: 'contact.html', titre: 'Contact' },
};
export const SECTIONS: Record<TypeSection, string> = {
  accueil: 'Grand accueil', services: 'Services', produits: 'Produits', tarifs: 'Tarifs', temoignages: 'Avis clients', faq: 'Questions fréquentes',
  galerie: 'Galerie d’images', equipe: 'Équipe', horaires: 'Horaires', chiffres: 'Chiffres clés', etapes: 'Étapes', actualites: 'Actualités',
  contact: 'Formulaire de contact', inscription: 'Inscription par e-mail', histoire: 'Présentation', texte: 'Texte libre',
};

/** Étape 2 : le plan. Une page par fonction reconnue, jamais deux fois la même section dans une page. */
export function planifier(carte: Carte, ameliorations: string[]) {
  const pages = carte.pages.filter((p) => PAGES[p.type]).map((p) => {
    const vus = new Set<string>();
    const sections = p.sections.filter((s) => s.type !== 'accueil' && !vus.has(s.type) && vus.add(s.type));
    // Une page dont rien n'a été reconnu reçoit au moins la section de son sujet.
    if (!sections.length && p.type !== 'accueil') sections.push({ type: p.type as TypeSection, elements: 3 });
    return { type: p.type, sections };
  });
  const accueil = pages[0];
  const ajouter = (type: TypeSection) => { if (!accueil.sections.some((s) => s.type === type)) accueil.sections.push({ type, elements: 3 }); };
  if (ameliorations.includes('horaires')) ajouter('horaires');
  if (ameliorations.includes('faq')) ajouter('faq');
  if (carte.fonctions.formulaire && !pages.some((p) => p.sections.some((s) => s.type === 'contact'))) ajouter('contact');
  return pages;
}

/** Illustration abstraite dessinée à partir du nom : jamais une image reprise. */
function dessin(graine: string, n: number, libelle: string): string {
  let h = 7;
  for (const c of graine + n) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const r = () => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return (h >>> 8) / 0xffffff; };
  const x = 60 + r() * 200, y = 50 + r() * 60, t = 34 + r() * 34;
  const colline = (base: number) => `M0 ${base}Q80 ${base - 60 * r()} 160 ${base - 14}T320 ${base - 30 * r()}V200H0z`;
  return `<svg class="dessin" viewBox="0 0 320 200" role="img" aria-label="${e(libelle)}" preserveAspectRatio="xMidYMid slice"><rect width="320" height="200" fill="var(--doux)"/><circle cx="${x.toFixed()}" cy="${y.toFixed()}" r="${t.toFixed()}" fill="var(--accent)" opacity=".28"/><path d="${colline(150)}" fill="var(--accent)" opacity=".45"/><path d="${colline(180)}" fill="var(--accent)"/></svg>`;
}
export function logo(nom: string, taille = 40): string {
  const l = e((nom.trim()[0] ?? 'M').toUpperCase());
  return `<svg width="${taille}" height="${taille}" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2l19 11v22L24 46 5 35V13z" fill="var(--accent)"/><text x="24" y="32" text-anchor="middle" font-size="22" font-weight="700" fill="var(--fond)" font-family="inherit">${l}</text></svg>`;
}

const CSS = (p: (typeof PALETTES)[number], serif: boolean, grand: boolean) => `/* Feuille de style neuve, écrite pour ce site. Changez les couleurs ici. */
:root{--accent:${p.accent};--encre:${p.encre};--fond:${p.fond};--doux:${p.doux};--espace:clamp(2.5rem,7vw,5rem)}
*{box-sizing:border-box}
html{font-size:${grand ? '20px' : '17px'};scroll-behavior:smooth}
body{margin:0;background:var(--fond);color:var(--encre);font-family:${serif ? 'Georgia,"Times New Roman",serif' : 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'};line-height:1.6;overflow-wrap:break-word}
a{color:var(--accent)}
:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.aller{position:absolute;left:-99rem}.aller:focus{left:1rem;top:1rem;background:var(--fond);padding:.8rem;z-index:9}
.haut{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem 1.6rem;max-width:68rem;margin:auto;padding:.8rem 1.1rem}
.marque{display:flex;align-items:center;gap:.6rem;font-weight:700;font-size:1.2rem;color:var(--encre);text-decoration:none;margin-right:auto;min-width:0}
.marque svg{flex:none}
.haut nav{display:flex;flex-wrap:wrap;gap:0 1.2rem}
.haut nav a{display:flex;align-items:center;min-height:48px;color:var(--encre);text-decoration:none;border-bottom:3px solid transparent}
.haut nav a[aria-current],.haut nav a:hover{border-color:var(--accent)}
.recherche{flex-basis:100%;position:relative}
main>section{max-width:68rem;margin:auto;padding:var(--espace) 1.1rem 0}
.accueil{display:grid;gap:1.8rem;align-items:center}
@media(min-width:800px){.accueil{grid-template-columns:1.1fr 1fr}}
h1,h2,h3{line-height:1.2;text-wrap:balance}
h1{font-size:clamp(2rem,7vw,3.3rem);margin:0 0 .8rem}h2{font-size:clamp(1.5rem,4.5vw,2.1rem);margin:0 0 1.2rem}h3{font-size:1.15rem;margin:0 0 .3rem}
p{margin:0 0 1rem;max-width:62ch}
.dessin{display:block;width:100%;height:auto;border-radius:1rem}
.actions{display:flex;flex-wrap:wrap;gap:.8rem;margin:1.4rem 0 0}
.bouton{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:.6rem 1.4rem;border-radius:.7rem;border:2px solid var(--accent);background:var(--accent);color:var(--fond);font:inherit;font-weight:700;text-decoration:none;cursor:pointer}
.bouton.leger{background:transparent;color:var(--accent)}
.liste{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));gap:1.6rem 2rem;margin:0;padding:0;list-style:none}
.liste>li{border-top:3px solid var(--accent);padding-top:.9rem;min-width:0}
.liste .dessin{margin-bottom:.8rem}
.prix{font-size:1.3rem;font-weight:700}
.etapes{counter-reset:n}.etapes>li::before{counter-increment:n;content:counter(n);display:block;font-size:2rem;font-weight:700;color:var(--accent)}
.horaires{border-collapse:collapse;width:100%;max-width:34rem}.horaires th,.horaires td{text-align:left;padding:.7rem .3rem;border-bottom:1px solid var(--accent)}
details{border-bottom:1px solid var(--accent)}summary{min-height:52px;display:flex;align-items:center;font-weight:700;cursor:pointer}
form{display:grid;gap:1rem;max-width:34rem}label{display:grid;gap:.3rem;font-weight:700}
input,textarea{width:100%;min-height:50px;padding:.6rem .8rem;border:2px solid var(--encre);border-radius:.6rem;background:var(--fond);color:var(--encre);font:inherit}
textarea{min-height:8rem}
.etat{font-weight:700;min-height:1.6rem}
.resultats{list-style:none;margin:.4rem 0 0;padding:0}.resultats a{display:flex;align-items:center;min-height:48px}
.pied{margin-top:var(--espace);background:var(--encre);color:var(--fond)}.pied>div{max-width:68rem;margin:auto;padding:2rem 1.1rem;display:flex;flex-wrap:wrap;gap:.4rem 1.6rem;align-items:center}
.pied p{margin:0 auto 0 0}.pied a{color:var(--fond);display:inline-flex;align-items:center;min-height:48px}
@media print{.haut nav,.recherche,form,.actions{display:none}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
`;

const JS = (email: string, index: { page: string; titre: string; texte: string }[]) => `// Script neuf, sans bibliothèque ni traceur.
(function () {
  var EMAIL = ${JSON.stringify(email).replace(/</g, '\\u003c')};
  var INDEX = ${JSON.stringify(index).replace(/</g, '\\u003c')};
  document.querySelectorAll('form[data-envoi]').forEach(function (f) {
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var etat = f.querySelector('.etat'), lignes = [];
      new FormData(f).forEach(function (v, k) { lignes.push(k + ' : ' + v); });
      if (!EMAIL) { etat.textContent = "Formulaire d'essai : rien n'a été envoyé. Ajoutez votre adresse e-mail au site pour recevoir les messages."; return; }
      etat.textContent = 'Votre messagerie va s\\'ouvrir : il reste à appuyer sur Envoyer.';
      location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(f.dataset.envoi) + '&body=' + encodeURIComponent(lignes.join('\\n'));
    });
  });
  var simple = function (t) { return t.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, ''); };
  var champ = document.querySelector('.recherche input'), sortie = document.querySelector('.resultats');
  if (champ) champ.addEventListener('input', function () {
    var q = simple(champ.value.trim());
    sortie.textContent = '';
    if (q.length < 2) return;
    var r = INDEX.filter(function (i) { return simple(i.titre + ' ' + i.texte).indexOf(q) >= 0; }).slice(0, 6);
    if (!r.length) { var v = document.createElement('li'); v.textContent = 'Aucun résultat.'; sortie.appendChild(v); }
    r.forEach(function (i) { var li = document.createElement('li'), a = document.createElement('a'); a.href = i.page; a.textContent = i.titre; li.appendChild(a); sortie.appendChild(li); });
  });
})();
`;

export function generer(projet: Projet): Recreation {
  const { carte, marque: m, textes, ameliorations: am } = projet;
  const nom = m.nom.trim() || 'Votre Marque';
  const activite = m.activite.trim();
  const palette = PALETTES.find((p) => p.cle === m.palette) ?? PALETTES[0];
  const plan = planifier(carte, am);
  const aCompleter = new Map<string, string>();
  const faites: Recreation['faites'] = {};
  const fait = (cle: string, etat: 'oui' | 'partiel' = 'oui') => { if (faites[cle] !== 'oui') faites[cle] = etat; };

  /** Texte que seul l'utilisateur connaît : sa réponse, ou une invitation bien visible. Jamais une invention. */
  const ac = (cle: string, invite: string) => {
    aCompleter.set(cle, invite);
    return e(textes[cle]?.trim() || `[À compléter : ${invite}]`);
  };
  const lien = (type: string) => (plan.some((p) => p.type === type) ? PAGES[type].fichier : plan.find((p) => p.sections.some((s) => s.type === type)) ? `${PAGES[plan.find((p) => p.sections.some((s) => s.type === type))!.type].fichier}#${type}` : null);
  const contact = lien('contact') ?? (m.email.trim() ? `mailto:${e(m.email.trim())}` : null);
  const tel = m.telephone.trim();
  const telHref = tel.replace(/[^\d+]/g, '');
  const rang = (n: number, max = 6) => Array.from({ length: Math.min(Math.max(n, 2), max) }, (_, i) => i + 1);

  const section = (type: TypeSection, elements: number): string => {
    const tete = (titre: string) => `<section id="${type}" data-fonction="${type}"><h2>${titre}</h2>`;
    switch (type) {
      case 'services':
        return `${tete('Ce que nous proposons')}<ul class="liste">${rang(elements).map((i) => `<li><h3>${ac(`service${i}`, `nom du service ${i}`)}</h3><p>${ac(`service${i}d`, `une phrase sur le service ${i}`)}</p></li>`).join('')}</ul></section>`;
      case 'produits':
        return `${tete('Notre sélection')}<ul class="liste">${rang(elements).map((i) => `<li>${dessin(nom, i, `Illustration du produit ${i}`)}<h3>${ac(`produit${i}`, `nom du produit ${i}`)}</h3><p class="prix">${ac(`produit${i}p`, `prix du produit ${i}`)}</p></li>`).join('')}</ul></section>`;
      case 'tarifs':
        return `${tete('Nos tarifs, clairement')}<ul class="liste">${rang(elements, 3).map((i) => `<li><h3>${ac(`tarif${i}`, `nom de la formule ${i}`)}</h3><p class="prix">${ac(`tarif${i}p`, `prix de la formule ${i}`)}</p><p>${ac(`tarif${i}d`, `ce que comprend la formule ${i}`)}</p></li>`).join('')}</ul></section>`;
      case 'temoignages':
        fait('temoignages', textes.avis?.trim() ? 'oui' : 'partiel');
        return `${tete('Ils racontent leur expérience')}${textes.avis?.trim() ? `<blockquote><p>${ac('avis', 'un vrai avis, avec l’accord de son auteur')}</p></blockquote>` : `<p>Nous publierons ici de vrais avis, avec l’accord de leurs auteurs. Il n’y en a pas encore.</p>${(aCompleter.set('avis', 'un vrai avis, avec l’accord de son auteur'), '')}`}</section>`;
      case 'faq':
        return `${tete('Vos questions, nos réponses')}${rang(elements, 5).map((i) => `<details><summary>${ac(`question${i}`, `question ${i}`)}</summary><p>${ac(`reponse${i}`, `réponse ${i}`)}</p></details>`).join('')}</section>`;
      case 'galerie':
        fait('galerie', 'partiel');
        return `${tete('En images')}<p>Ces dessins tiennent la place de vos propres photos.</p><ul class="liste">${rang(elements).map((i) => `<li>${dessin(nom, 20 + i, `Dessin décoratif ${i}`)}</li>`).join('')}</ul></section>`;
      case 'equipe':
        return `${tete('Les personnes derrière le projet')}<ul class="liste">${rang(elements, 6).map((i) => `<li><h3>${ac(`equipe${i}`, `prénom de la personne ${i}`)}</h3><p>${ac(`equipe${i}d`, `rôle de la personne ${i}`)}</p></li>`).join('')}</ul></section>`;
      case 'horaires':
        return `${tete('Quand nous trouver')}<table class="horaires"><tbody>${['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'].map((j) => `<tr><th scope="row">${j}</th><td>${ac(`horaire${j}`, `horaires du ${j.toLowerCase()}`)}</td></tr>`).join('')}</tbody></table></section>`;
      case 'chiffres':
        return `${tete('Quelques repères')}<ul class="liste">${rang(elements, 4).map((i) => `<li><p class="prix">${ac(`chiffre${i}`, `un chiffre exact et vérifiable`)}</p><p>${ac(`chiffre${i}d`, `ce que mesure le chiffre ${i}`)}</p></li>`).join('')}</ul></section>`;
      case 'etapes':
        return `${tete('Le déroulé, pas à pas')}<ol class="liste etapes">${rang(elements, 5).map((i) => `<li><h3>${ac(`etape${i}`, `titre de l’étape ${i}`)}</h3><p>${ac(`etape${i}d`, `ce qui se passe à l’étape ${i}`)}</p></li>`).join('')}</ol></section>`;
      case 'actualites':
        return `${tete('Dernières nouvelles')}<ul class="liste">${rang(elements, 3).map((i) => `<li><h3>${ac(`actu${i}`, `titre de la nouvelle ${i}`)}</h3><p>${ac(`actu${i}d`, `résumé de la nouvelle ${i}`)}</p></li>`).join('')}</ul></section>`;
      case 'contact':
        fait('contact', m.email.trim() ? 'oui' : 'partiel');
        return `${tete('Parlons-en')}<p>${tel ? `Par téléphone : <a href="tel:${e(telHref)}">${e(tel)}</a>. Ou` : 'Laissez-nous un mot'} avec ce formulaire${m.email.trim() ? ', qui ouvre votre messagerie' : ''}.</p><form data-envoi="Message pour ${e(nom)}"><label>Votre prénom et nom<input name="Nom" autocomplete="name" required></label><label>Votre e-mail<input name="E-mail" type="email" autocomplete="email" required></label><label>Ce que vous voulez nous dire<textarea name="Message" required></textarea></label><button class="bouton">Préparer mon message</button><p class="etat" role="status"></p></form></section>`;
      case 'inscription':
        fait('inscription', 'partiel');
        return `${tete('Recevoir de nos nouvelles')}<form data-envoi="Demande d’inscription"><label>Votre e-mail<input name="E-mail" type="email" autocomplete="email" required></label><button class="bouton">Demander mon inscription</button><p class="etat" role="status"></p></form></section>`;
      case 'histoire':
        return `${tete(`L’esprit de ${e(nom)}`)}<p>${ac('histoire1', 'comment votre projet est né')}</p><p>${ac('histoire2', 'ce qui compte le plus pour vous')}</p></section>`;
      default:
        return `${tete('En quelques mots')}<p>${ac('texte1', 'ce que vos visiteurs doivent retenir')}</p></section>`;
    }
  };

  const sousTitre = [activite ? maj(activite) : '', m.ville.trim()].filter(Boolean).join(' · ');
  const phrase = m.phrase.trim() ? e(m.phrase.trim()) : ac('phrase', 'une phrase qui dit ce que vous faites et pour qui');
  const actions = () => [
    contact ? `<a class="bouton" href="${contact}">Nous contacter</a>` : '',
    tel && (am.includes('appel') || carte.fonctions.telephone) ? `<a class="bouton leger" href="tel:${e(telHref)}">Appeler le ${e(tel)}</a>` : '',
  ].join('');
  const recherche = carte.fonctions.recherche ? '<div class="recherche"><label>Chercher dans le site<input type="search" autocomplete="off"></label><ul class="resultats" aria-live="polite"></ul></div>' : '';

  const habiller = (fichier: string, titre: string, corps: string) => `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titre === 'Accueil' ? e(nom) : `${e(titre)} — ${e(nom)}`}</title>
<meta name="description" content="${e([nom, sousTitre].filter(Boolean).join(' · '))}">
<link rel="stylesheet" href="style.css">
</head>
<body id="haut">
<a class="aller" href="#contenu">Aller au contenu</a>
<header class="haut"><a class="marque" href="index.html">${logo(nom)}<span>${e(nom)}</span></a>
<nav aria-label="Menu principal">${plan.map((p) => `<a href="${PAGES[p.type].fichier}"${PAGES[p.type].fichier === fichier ? ' aria-current="page"' : ''}>${PAGES[p.type].titre}</a>`).join('')}</nav>${recherche}</header>
<main id="contenu">
${corps}
</main>
<footer class="pied"><div><p>${e(nom)}</p>${am.includes('haut') ? '<a href="#haut">Remonter en haut</a>' : ''}<a href="mentions-legales.html">Mentions légales</a></div></footer>
<script src="script.js"></script>
</body>
</html>
`;

  const fichiers: Record<string, string> = {};
  for (const p of plan) {
    const { fichier, titre } = PAGES[p.type];
    const accueil = p.type === 'accueil';
    let corps = `<section class="accueil" data-fonction="accueil"><div><h1>${accueil ? e(nom) : titre}</h1>${sousTitre && accueil ? `<p><strong>${e(sousTitre)}</strong></p>` : ''}<p>${accueil ? phrase : ac(`intro-${p.type}`, `une phrase pour la page ${titre}`)}</p>${accueil && actions() ? `<div class="actions">${actions()}</div>` : ''}</div>${accueil ? dessin(nom, 0, `Paysage abstrait aux couleurs de ${nom}`) : ''}</section>\n`;
    corps += p.sections.map((s) => section(s.type, s.elements)).join('\n');
    if (accueil && carte.fonctions.carte) {
      const v = m.ville.trim();
      fait('carte', v ? 'oui' : 'partiel');
      corps += `\n<section id="plan" data-fonction="carte"><h2>Venir nous voir</h2>${v ? `<p>Nous sommes à cette adresse : ${ac('adresse', 'votre adresse')}</p><p><a class="bouton leger" href="https://www.openstreetmap.org/search?query=${encodeURIComponent(v)}" rel="noopener">Ouvrir le plan de ${e(v)}</a></p>` : `<p>${ac('adresse', 'votre adresse')}</p>`}</section>`;
    }
    if (accueil && carte.fonctions.video) {
      fait('video', 'partiel');
      corps += `\n<section id="video" data-fonction="video"><h2>En vidéo</h2>${dessin(nom, 9, 'Emplacement réservé à votre vidéo')}<p>Cet emplacement attend votre propre vidéo.</p></section>`;
    }
    fichiers[fichier] = habiller(fichier, titre, corps);
  }
  fichiers['mentions-legales.html'] = habiller('mentions-legales.html', 'Mentions légales', `<section><h1>Mentions légales</h1><h2>Éditeur du site</h2><p>${ac('editeur', 'nom de la personne ou de l’entreprise, adresse, numéro SIRET s’il existe')}</p><h2>Hébergeur</h2><p>${ac('hebergeur', 'nom, adresse et téléphone de votre hébergeur')}</p><h2>Vos données</h2><p>Ce site ne dépose aucun cookie et n’utilise aucun traceur. Les formulaires n’enregistrent rien : ils préparent un message dans votre propre messagerie.</p></section>`);

  // Étape 10 : la page de présentation, sans chiffre ni avis inventé.
  const liste = plan.flatMap((p) => p.sections.map((s) => s.type)).filter((t, i, a) => a.indexOf(t) === i && t !== 'texte');
  fichiers['presentation.html'] = habiller('presentation.html', 'Présentation', `<section class="accueil"><div><h1>${e(nom)} ouvre son site</h1><p>${phrase}</p><div class="actions"><a class="bouton" href="index.html">Visiter le site</a></div></div>${dessin(nom, 3, `Illustration de lancement de ${nom}`)}</section><section><h2>Ce que vous y trouverez</h2><ul class="liste">${liste.map((t) => `<li><h3>${SECTIONS[t]}</h3></li>`).join('')}</ul></section><section><h2>Un site respectueux</h2><p>Pas de publicité, pas de cookie, pas de traceur. Il se lit aussi bien sur un téléphone que sur un ordinateur.</p></section>`);

  // Fonctions réellement présentes dans le résultat : on les relève dans les pages produites, pas dans le plan.
  for (const html of Object.values(fichiers)) for (const f of html.matchAll(/data-fonction="([a-z]+)"/g)) if (!faites[f[1]]) fait(f[1]);
  fait('menu');
  if (recherche) fait('recherche');
  if (faites.contact) fait('formulaire', faites.contact);
  if (tel) fait('telephone');
  if (carte.fonctions.images) fait('images', 'partiel');

  const index = plan.flatMap((p) => p.sections.map((s) => ({
    page: `${PAGES[p.type].fichier}#${s.type}`, titre: `${SECTIONS[s.type]} (${PAGES[p.type].titre})`,
    texte: Object.entries(textes).filter(([k]) => k.startsWith(s.type.replace(/s$/, ''))).map(([, v]) => v).join(' '),
  })));
  fichiers['style.css'] = CSS(palette, carte.style.police.startsWith('classique'), am.includes('grandTexte'));
  fichiers['script.js'] = JS(m.email.trim(), recherche ? index : []);
  fichiers['LISEZ-MOI.txt'] = `${nom}\r\n\r\n1. Ouvrez index.html pour voir le site.\r\n2. Pour le mettre en ligne, envoyez tous ces fichiers dans le dossier « www » de votre hébergeur.\r\n3. Remplacez chaque « [À compléter : …] » et les dessins par vos textes et vos photos.\r\n4. Remplissez mentions-legales.html : c'est obligatoire en France.\r\n5. Avant tout usage commercial, vérifiez que le nom « ${nom} » est libre :\r\n   https://data.inpi.fr (France) et https://www.tmdn.org/tmview/ (Europe).\r\n\r\nVous êtes responsable de l'usage de ce site.\r\n`;

  return { fichiers, aCompleter: [...aCompleter].map(([cle, invite]) => ({ cle, invite })) as ACompleter[], faites };
}
