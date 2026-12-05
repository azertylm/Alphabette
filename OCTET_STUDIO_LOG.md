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
