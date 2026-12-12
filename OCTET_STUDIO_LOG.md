# OCTET STUDIO LOG

## Passe 1 : proportions, charme et trait de plume (05/12/2026)

Sources : les 7 PNG de `.claude/octet-shots/` et `public/shared/octet-engine-v2.js`. Captures fixes : le mouvement n'est pas jugé. Code non modifié.

### Observations image par image

- `01-closeup-idle.png` : silhouette lisible et attachante, mais museau court, nez et moustaches tassés, oreille arrière, touffe et sourcil emmêlés ; contour uniforme, plus « autocollant » que plume à côté des souris gravées de la bannière.
- `02-closeup-sit-edge.png` : les pattes pendantes se lisent bien, mais aucune corniche n'est visible et l'ombre passe derrière elles : l'assise n'est pas ancrée.
- `03-closeup-groom.png` : yeux clos chaleureux ; la patte se confond avec le museau et la bulle de dialogue masque tout le bas du corps, la pose n'est donc jugeable qu'à moitié.
- `04-closeup-jump.png` : étirement et ombre détachée réussis ; le sourcil « concentré » barre le haut de l'oeil et charge la zone des oreilles, la queue garde presque la forme du repos, le haut de l'oreille touche le bord de la capture.
- `05-night-mode.png` : le contour crème, les moustaches et le museau se dissolvent sur le fond clair ; la page est restée claire sur cette capture, la lisibilité sur un vrai fond nuit reste à vérifier.
- `06-mobile-context.png` : Octet reste reconnaissable en petit, mais les hachures disparaissent et son cercle recouvre le texte d'introduction (placement ou anneau hors du moteur lu, à contrôler dans `octet-widget.js`).
- `07-mobile-menu.png` : menu clair et aéré ; Octet est presque entièrement caché derrière, seul le haut des oreilles dépasse.

### Vérification stricte

- **Une seule queue : conforme.** Une seule queue rose part d'Octet sur les captures 01 à 05 ; en 06 et 07 elle n'est pas distinguable (petite taille, menu). `_queue()` est appelée une fois et dessine l'unique chaîne `o.tail` (10 noeuds). Les autres queues et la petite corde visibles appartiennent à l'illustration de la bannière.
- **Aucun crayon derrière ou près de l'oreille : conforme.** Aucun crayon visible sur Octet ni dans `OBJETS` / `_objet()`. Les traits près de l'oreille sont le sourcil, la touffe et le contour de l'oreille arrière. Le pinceau près du nez en 04 est celui d'une souris de la bannière.

### Exactement 3 améliorations

Coordonnées proposées dans le repère local actuel, à valider sur de nouvelles captures.

#### 1. Museau effilé et regard plus fin

Résultat visé : un profil de souris (et moins d'ourson), un regard doux, un sourcil qui ne barre plus l'oeil.

- `_tete()`, contour : après `(8.5,-15)`, `bezierCurveTo(15,-11.5, 21,-8, 25.5,-4.6)` puis `bezierCurveTo(25,-1.6, 18,3, 8,5.6)` ; conserver l'encoche de la joue.
- Nez : ellipse `(25,-4.4)`, rayons `2.5 x 2`, reflet `(25.6,-5.1)` rayon `0.7`. Plage crème : `(11,0.6)`, rayons `8.2 x 4`, angle `-0.2`.
- Yeux : arrière `_oeil(13,-8.6, 2.7,3.8)`, avant `_oeil(6.4,-7.8, 3.8,4.9)` ; dans `_oeil()`, `k` de jour `0.57` vers `0.64`, nuit `0.68`.
- Sourcils : épaisseur `1.15` ; heureux `(2.5,-15.2) q(6,-16.8) (9.5,-15.4)` ; concentré `(2.5,-15.2)` vers `(10,-14)`.
- Moustaches : départ `(19.5,-1.8)`, contrôle `(26,-3+m*3.4)`, fin `(34,-1+m*4.6)`, épaisseur `0.8`. Bouche : `(13.5,0.8) q(16.5,2.8) (19.5,0)`.

#### 2. Oreilles dégagées et queue tracée d'un seul coup de plume

Résultat visé : deux oreilles distinctes et expressives, une queue souple en S, sans coudes ni aspect de tube.

- `_tete()` : oreille arrière `_oreille(7,-12.5, 0.38+o.earLag*0.78, 0.82, pal.furDark)` ; touffe déplacée en `(-0.5,-18)` et réduite à 75 %.
- `_oreille()` : pavillon `10.2 x 11.6`, intérieur en dégradé de `pal.innerEar` vers transparent à la base, un pli courbe `(-6,-4) q(-6.5,-10) (-1.5,-12)` en épaisseur `0.9`.
- `_queue()` : remplacer les segments droits par une forme remplie effilée, courbes quadratiques passant par les milieux des noeuds, largeur `5.2*sc` vers `0.7*sc`, contour `1.1`, 4 petits anneaux hachurés sur la première moitié. Toujours une seule chaîne.
- `_resetTail()` : `y = o.y - (13 - Math.sin(i*0.45)*9 + Math.max(0,i-6)*5)*o.scale` pour une pointe relevée ; vérifier aussi la forme animée dans `_animate()`.

#### 3. Lavis, hachures de plume et contour lisible la nuit

Résultat visé : un dessin de carnet, en volume, qui reste net sur fond clair comme sombre.

- `_corps()` : après le remplissage, deux taches de lavis découpées dans le corps (`ctx.clip()`) : ombre `pal.furDark` alpha `0.22`, ellipse `(-9,-11) 8 x 6` ; lumière `pal.furLight` alpha `0.35`, ellipse `(-3,-27) 8 x 4`.
- `_hachures()` : traits courbes d'épaisseur `0.75` ; 7 sur le dos, de `(-13,-12)` à `(-8,-27)`, espacés d'environ 2,5, longueur 4 à 5 ; 3 sur la nuque autour de `(-9,-1)`. Alpha jour `0.36`, nuit `0.44`.
- Plein et délié : second trait fin sous le dos et le ventre, de `(-12.5,-7)` à `(11.5,-6.5)`, épaisseur `1`, décalé de `0.8` vers le bas.
- Nuit (`NUIT`, `_corps()`, `_tete()`, `_oreille()`) : sous le trait crème du corps, de la tête, des oreilles et des moustaches, un liseré sombre `rgba(25,14,7,.75)` plus large de `1.6`.

### Contrôle pour la passe suivante

Refaire les captures avec un vrai fond nuit, une pose de toilettage sans bulle, une assise sur une corniche visible et un saut entièrement cadré.

## Passe 2 : vie « Space Jam » et interactions avec la page (05/12/2026)

Sources : les 8 PNG de `.claude/octet-shots/`, ce journal, `public/shared/octet-engine-v2.js` et le comportement dans `public/shared/octet-widget.js`. La passe 1 est appliquée. Captures fixes : freinage, atterrissage et clic sont jugés sur le code. Code non modifié.

### Observations image par image

- `01-closeup-idle.png` : museau effilé, oreilles distinctes et lavis réussis ; l'ombre, disque uniforme au-dessus du titre, ne donne pas encore de contact sous les pattes, et la pointe de queue, très sombre et droite, ressemble à une baguette.
- `02-closeup-sit-edge.png` : les pattes pendent sur le titre (bel effet de profondeur), mais l'ombre ovale passe derrière elles comme au repos : l'arête sous les fesses ne se lit pas.
- `03-closeup-groom.png` : toilettage chaleureux, yeux clos et patte lisibles sans bulle ; le corps et l'ombre restent identiques au repos.
- `04-closeup-jump.png` : saut entièrement cadré ; l'ombre rétrécit mais garde la même densité, la queue garde presque sa forme de repos.
- `05-night-mode.png` : le liseré sombre détache bien le contour crème ; sur ce fond resté clair, l'ombre nuit devient un palet gris trop lourd.
- `06-mobile-context.png` : Octet reste reconnaissable ; en l'air, son ombre pleine traverse le texte d'introduction, loin de lui, et ressemble à une tache.
- `07-mobile-menu.png` : à l'ouverture, le carnet cache Octet sauf le haut des oreilles : le salut et le sourire sont perdus.
- `08-night-page.png` : silhouette lisible en petit et bulle claire ; le héros reste crème en mode nuit, l'ombre y paraît grise et posée entre bannière et titre plus que sur une lettre.

### Vérification stricte

- **Une seule queue : conforme.** Une seule queue sur Octet en 01 à 05 ; en 06 à 08 elle ne se distingue pas assez (petite taille, fond chargé, carnet). `_queue()` est appelée une seule fois et dessine l'unique chaîne `o.tail`.
- **Aucun crayon derrière ou près de l'oreille : conforme.** Aucun crayon sur les 8 captures ni dans `OBJETS` / `_objet()` ; le `pinceau` se tient devant la patte. La pointe sombre de la queue (01 à 04) est loin des oreilles.

### Exactement 3 dernières finitions de mise en scène

Chacune tient en moins de 40 lignes. Rien en Mode Calme. Valeurs à valider en mouvement.

#### 1. La page cède sous ses pattes : freinage continu et atterrissage qui pèse

Résultat visé : plus de petit saut de position au début du dérapage ; le titre ou la carte s'enfonce à peine puis remonte.

- `octet-widget.js`, `WALKING_ON_TEXT` : si `course`, déclencher quand `Math.abs(dx) <= walkSpeed * 2.4 * 0.28 / 2` (environ 25 px). Mémoriser `this.frein = { x0: this.x, d: dx }`, sans recaler `this.x`. Pendant `freinage` : `u = clamp(1 - freinage / 0.28, 0, 1)`, `this.x = x0 + d * (1 - (1 - u) ** 2)`, puis `arriver()`.
- Nouvelle méthode `_peser(p, px)`, appelée à l'arrivée de `JUMPING` (`px` : 3, ou 5 après une chute) : sortir si `_calme()` ou sans `p.el` ; cible `p.el.closest("[data-octet-card], h1, h2, h3") || p.el` ; `cible.animate([{ translate: "0 0" }, { translate: "0 " + px + "px", offset: .3 }, { translate: "0 -1px", offset: .7 }, { translate: "0 0" }], { duration: 340, easing: "ease-out" })`. `translate` ne déplace pas la mise en page.
- `octet-engine-v2.js`, `_entrer()` / `LAND` : `const k = clamp(o.vy / 900, 0, 1)`, `squash(1.12 + .16 * k, .88 - .14 * k)`, poussière `4 + Math.round(5 * k)`. `_animate()` : ajouter la cible `LAND` `tsx = 1.1`, `tsy = .9`.

#### 2. Ombre portée qui respire avec la hauteur et la pose

Résultat visé : un contact net au sol, un voile léger en l'air, une arête lisible en position assise.

- `_draw()` : `h = clamp(altitude / 180, 0, 1)` ; halo ellipse `(1,0) 23 x 5.4` avec `globalAlpha = lerp(.8, .25, h)`.
- Si `altitude < 4` : second noyau ellipse `(0,-.3) 13 x 2.5`, même couleur, `globalAlpha = .9`.
- `SIT_EDGE` : à la place, un trait de contact sous les fesses, de `(-17,0)` à `(7,0)`, épaisseur `2.4`, bouts ronds, couleur `pal.shadow` ; rien sous les pattes pendantes. `SLEEP` : halo élargi à `28`.
- `NUIT.shadow` : `rgba(25,14,7,.40)` au lieu de `rgba(0,0,0,.56)`.

#### 3. Un clic qui répond, et Octet perchée sur son carnet

Résultat visé : elle s'écrase sous le doigt, bondit à l'ouverture et reste visible au-dessus du carnet sur téléphone.

- `_onActorPointerDown()` : après les gardes, `if (!this._calme() && this.corps) this.corps.squash(1.14, .86)`.
- Moteur : `o.hop = 0` à l'état initial et dans `debugSetPose()` ; dans `_entrer()` / `MENU_OPEN` : `o.hop = 1`, `squash(1.22, .78)`, `o.earVel += 3.5`. `_animate()` : `o.hop = Math.max(0, o.hop - reel * 2.8)`, tête `.14` en `MENU_OPEN`. `_corps()`, après `rotate` : `ctx.translate(0, -Math.sin((1 - o.hop) * Math.PI) * 9 * (o.hop > 0 ? 1 : 0))`.
- `_positionBubble()`, branche `isBottomSheet` : si `!this.avantCarnet`, mémoriser `{ x, y }` ; `y = innerHeight - parseFloat(getComputedStyle(bubbleEl).bottom) - bubbleEl.offsetHeight + 4` ; seulement si `y >= 90`, poser `this.x = innerWidth * .68`, `this.y = y`, puis `_applyTransform()`. Le bouton de fermeture, sous l'arête, reste libre.
- `closeMenu()` : si `avantCarnet` et pas `forceJump`, restaurer la position (avec `currentPlatform.top` pour `y` s'il existe) ; toujours remettre `avantCarnet = null`.

### Contrôle final

Filmer (ou capturer en rafale) une course avec dérapage, un atterrissage sur un titre et sur une carte, l'ouverture du carnet à 360 et 390 px, une assise sur corniche, de jour et de nuit.

## V3 hybride : la vraie planche illustrée (05/12/2026)

Le dessin géométrique des passes 1 et 2 ne ressemblait pas à Octet : il est retiré. Octet est maintenant la planche illustrée fournie par Valentin (8 poses), animée par le moteur.

- Source : `assets/img/octet-sheet-source.jpg` (2000 × 1116, damier incrusté). Découpage : `node scripts/build-octet-atlas.mjs` → `public/assets/img/octet-atlas.webp` (1024 × 512, 70 Ko) + `.json`.
- Détourage : fond relié aux bords + zones de fond enfermées (entre les pattes) ; traits d'ombre au sol retirés (Octet a sa propre ombre) ; bords adoucis sans halo, vérifiés sur fond clair et sombre ; reflets des yeux intacts.
- Alignement : même échelle pour les 8 poses (0,401) ; pieds à y = 242, saut centré à y = 135, assise : bassin à y = 192 (et non 205 : à 205 les pattes et la queue n'auraient pas tenu dans la case sans réduire toute la souris de moitié).
- Rendu (`public/shared/octet-engine-v3.js`) : marche 10 images/s, course 13, rebond, respiration ±1,8 %, accroupie avant et après le saut, saut penché selon la trajectoire, assise pattes pendantes devant le bord des cartes, demi-tour rapide, halo parchemin la nuit, ombre posée sur la carte même en vol.
- Vérifié sur captures : pieds posés sur le bord de la carte (moins d'1 px d'écart), aucun reste de damier, aucune pose voisine coupée.

## V4 : 48 poses illustrées et chorégraphie sur la page (05/12/2026)

- Planches : 11 planches différentes reçues (sur 17 envois, 6 doublons), rangées dans `assets/img/octet-raw/` (jamais chargées par le navigateur). 48 poses nommées une à une ; 4 poses tournées à gauche retournées (pancarte, pouce, clin d'œil, accroupie).
- Atlas : `octet-core.webp` 97 Ko (12 poses chargées tout de suite) et `octet-extras-1.webp` + `octet-extras-2.webp` (36 poses chargées après 1,2 s, coupées en deux : le dépôt refuse les images de plus de 200 Ko). Cases de 224 px, pieds à y = 210, même taille de souris d'une planche à l'autre.
- Détourage vérifié sur planches-contact jour et nuit : aucun reste de damier ; ventre crème et yeux intacts (une zone n'est retirée que si elle a des cases blanches ET grises) ; halo peint de la lanterne remplacé par une lueur transparente.
- Absentes des planches (non inventées) : `bow`, `hero_land`, `inspect_loupe`, `peek_paws`, `groom`, `sleep`. Remplacées par : salut de la main, accroupie, réflexion ou longue-vue, coucou derrière le rebord, café / lecture / détente, assise détendue avec les « z ».
- Comportements : agrippée puis hissée sur un rebord plus haut, coucou derrière le haut d'une carte, funambule sur le bord, salto sur les grands sauts et les chutes, dérapage puis essoufflement, esquive quand le curseur fonce sur elle, lanterne et halo doré la nuit, écoute pendant la lecture à voix haute, applaudissements ou pouce levé après un avis sur .eu, salut ou clin d'œil à l'ouverture du carnet, poses d'accueil sur .fr et de recherche sur .eu.

## 12/12/2026 — Octet médiateur (Vigie Publique, Index)
Mode séparé dans octet-widget.js (data-app="vigie-publique" | "index-argent-magique"), événements window « octet:event », 8 poses dans public/shared/octet-mediateur/ tirées de assets/octet/raw. Le compagnon joueur du reste du site est inchangé.
