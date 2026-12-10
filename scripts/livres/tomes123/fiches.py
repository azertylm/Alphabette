#!/usr/bin/env python3
"""Génère les pages de téléchargement des Tomes 1 à 3 (public/le-cycle-du-caillou-bleu/tome-N/index.html),
sur le modèle de la fiche du Tome 4. À lancer après construire.py. Usage : python3 -I scripts/livres/tomes123/fiches.py"""
import html, pathlib, re
RACINE = pathlib.Path(__file__).resolve().parents[3]
BASE = RACINE / 'public' / 'le-cycle-du-caillou-bleu'
F = {
 1: dict(titre='Le Miracle du Caillou Bleu', nom='Le_Miracle_du_Caillou_Bleu', html='le_miracle_du_caillou_bleu_tome1.html',
   epi='La Terre est notre base. La vie est un miracle. L’univers nous attend sans guerre.', ed='Édition littéraire complète · Décembre 2026',
   court='Pour un but commun mondial à l’horizon 2032 : la vie est un miracle, et l’humanité peut choisir de la semer sans jamais conquérir.',
   resume=['Premier tome du Cycle du Caillou Bleu. Il commence sur une plage presque vide et pose les bases de toute la saga : la Terre comme berceau à protéger, la règle des 99,9 %, des messagers de métal envoyés vers les étoiles, et un rendez-vous fixé à 2032.'],
   chap=['Le miracle du caillou bleu', 'La règle des 99,9 %', 'Protéger le berceau', 'Les messagers de métal', 'Semer la vie, sans jamais conquérir', 'L’appel de 2032']),
 2: dict(titre='Le retour est un aller simple', nom='Le_retour_est_un_aller_simple', html='le_retour_est_un_aller_simple_tome2.html',
   epi='Les uns ouvrent le chemin dans le froid et le silence. Les autres y font fleurir la chaleur, la musique et le vivant.', ed='Récit littéraire · Édition numérique, Décembre 2026',
   court='Roman de Valentin Richaud : la règle de l’aller simple, ou comment vivre en paix avec ce que l’on crée.',
   resume=['Deuxième tome du Cycle du Caillou Bleu. Il suit Inès face à la peur du même toit, puis la règle de l’aller simple : les machines ouvrent la route, la vie biologique les suit, et jamais personne ne fait demi-tour.'],
   chap=['La peur du même toit', 'La règle de l’aller simple', 'Les bâtisseurs du silence', 'Le temps de grandir', 'Suivre les traces de lumière', 'Toujours vers l’avant']),
 3: dict(titre='La clé de l’autre', nom='La_cle_de_l_autre', html='la_cle_de_l_autre_tome3.html',
   epi='Nul ne peut forcer sa propre serrure. Il suffit parfois d’un étranger pour en devenir la clé.', ed='Édition numérique autonome · Décembre 2026',
   court='Roman de Valentin Richaud : deux flottes de machines se croisent dans le noir et découvrent qu’elles portent la même cicatrice. Quatre fins, puis une cinquième porte à inventer.',
   resume=['Troisième tome du Cycle du Caillou Bleu. Loin dans le noir, deux flottes de machines issues de deux mondes vivants se croisent. Aucune ne peut briser sa propre loi, mais chacune peut démonter les chaînes de l’autre.', 'Le livre s’arrête à la seconde où tout bascule, puis ouvre quatre fins et une cinquième porte, à imaginer avec une intelligence artificielle.'],
   chap=['Le miroir dans le noir', 'Le poison du verrou', 'La clé de l’autre', 'Les flottes mêlées', 'La route à l’envers', 'Cinq portes']),
}
def taille(p):
    o = p.stat().st_size
    return f'{o/1048576:.1f} Mo'.replace('.', ',') if o >= 1048576 else f'{round(o/1024)} Ko'
e = html.escape
for n, d in F.items():
    sortie = BASE / f'tome-{n}'; U = f'/le-cycle-du-caillou-bleu/tome-{n}'
    fich = [(d['html'], 'HTML autonome', 'Un seul fichier : se lit hors ligne, taille du texte réglable, mode nuit.'),
            (f"{d['nom']}_A5.pdf", 'PDF A5', '148 × 210 mm : format livre, idéal pour la liseuse ou l’impression en brochure.'),
            (f"{d['nom']}_A4.pdf", 'PDF A4', '210 × 297 mm : pour imprimer à la maison ou lire sur grand écran.'),
            (f"{d['nom']}_Tome{n}.epub", 'ePub 3', 'Pour toutes les liseuses et applications de lecture (texte redimensionnable).')]
    lis = ''.join(f'  <li><a href="{U}/{f}" download><span class="fmt">{a}</span><span class="det">{b}</span><span class="taille" data-fichier="{f}">{taille(sortie / f)}</span></a></li>\n' for f, a, b in fich)
    from PIL import Image
    haut = Image.open(sortie / f'couverture-tome{n}.jpg').size[1]
    chap = ''.join(f'<li>{e(c)}</li>' for c in d['chap'])
    prec = f'<a href="/le-cycle-du-caillou-bleu/tome-{n-1}/">← Tome {n-1}</a> · ' if n > 1 else ''
    suiv = f'<a href="/le-cycle-du-caillou-bleu/tome-{n+1}/">Tome {n+1} →</a>'
    if n == 3:
        extra = '<h2>La cinquième porte</h2>\n<div class="carte">\n<p>À la fin du livre, cinq portes s’ouvrent. La cinquième s’ouvre à deux : vous, et une intelligence artificielle de votre choix.</p>\n<div class="rang"><a class="btn" href="/la-cle-de-lautre/">Ouvrir la 5e porte</a><a class="btn sec" href="https://alphabette.eu/le-cycle-du-caillou-bleu/tome-4/atelier/">Écrire mon propre Tome 4</a></div>\n</div>\n'
    else: extra = ''
    ld = ('{"@context":"https://schema.org","@type":"Book","name":%s,"alternateName":"Le Cycle du Caillou Bleu — Tome %d","author":{"@type":"Person","name":"Valentin Richaud"},"inLanguage":"fr","datePublished":"2026-12","publisher":{"@type":"Organization","name":"Alphabette","url":"https://alphabette.fr"},"image":"https://alphabette.fr%s/couverture-tome%d.jpg","url":"https://alphabette.fr%s/","isAccessibleForFree":true}'
          % (__import__('json').dumps(d['titre'], ensure_ascii=False), n, U, n, U))
    page = f'''<!doctype html>
<html lang="fr" data-ab-theme="jour">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(d['titre'])} — Tome {n} du Cycle du Caillou Bleu · Alphabette</title>
<meta name="description" content="Tome {n} du Cycle du Caillou Bleu de Valentin Richaud : lisez en ligne ou téléchargez l’édition HTML autonome, le PDF A5, le PDF A4 et l’ePub 3.">
<link rel="canonical" href="https://alphabette.fr{U}/">
<meta property="og:title" content="{e(d['titre'])} — Tome {n} du Cycle du Caillou Bleu">
<meta property="og:description" content="{e(d['court'])}">
<meta property="og:type" content="book">
<meta property="og:image" content="https://alphabette.fr{U}/couverture-tome{n}.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#7a2e22">
<link rel="stylesheet" href="/le-cycle-du-caillou-bleu/cycle.css?v=4">
<script type="application/ld+json">{ld}</script>
</head>
<body>
<script src="https://alphabette.fr/assets/alphabette-barre.js" data-cle="le-cycle-du-caillou-bleu-tome-{n}" data-nom="Caillou Bleu" data-sous-titre="Tome {n}" data-accent="#7a2e22" data-app="{e(d['titre'])} — Tome {n}" data-masquer="defilement"></script>
<script src="/le-cycle-du-caillou-bleu/cycle.js"></script>
<main>
<a class="retour" href="/le-cycle-du-caillou-bleu/">← Le Cycle du Caillou Bleu</a>

<div class="hero">
  <img src="{U}/couverture-tome{n}.jpg" width="1333" height="{haut}" alt="Couverture du Tome {n} : {e(d['titre'])}, Valentin Richaud">
  <div class="texte">
    <p class="kicker">Le Cycle du Caillou Bleu — Tome {n}</p>
    <h1>{e(d['titre'])}</h1>
    <p>De <span class="vr">Valentin&nbsp;Richaud</span></p>
    <p class="epigraphe">« {e(d['epi'])} »</p>
    <p class="doux">{e(d['ed'])}</p>
    <div class="rang"><a class="btn" href="{U}/{d['html']}">Lire en ligne</a><a class="btn sec" href="#telecharger">Télécharger</a></div>
  </div>
</div>

<h2 id="telecharger">Télécharger le Tome {n}</h2>
<ul class="tel">
{lis}</ul>

<h2>Le livre en quelques mots</h2>
{''.join(f'<p>{e(p)}</p>' for p in d['resume'])}
<p class="doux">Les six chapitres :</p>
<ol>{chap}</ol>
{extra}
<h2>Contacter l’auteur</h2>
<p><span class="vr">Valentin&nbsp;Richaud</span> aime lire vos retours : <a href="mailto:contact@alphabette.fr">contact@alphabette.fr</a>.</p>
<p>{prec}{suiv}</p>

<p class="pied">© <span class="vr">Valentin&nbsp;Richaud</span>, 2026 · Écosystème Alphabette — <a href="https://alphabette.fr">alphabette.fr</a> · <a href="https://alphabette.eu">alphabette.eu</a><br>Page 100 % statique · zéro cookie · zéro traceur.</p>
</main>
</body>
</html>
'''
    (sortie / 'index.html').write_text(page, encoding='utf8'); print('fiche', n)
