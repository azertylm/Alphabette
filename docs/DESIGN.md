# Alphabette — principes de design

Complète les règles d'or de `RULES_AND_MEMORY.md` (section 7). Les valeurs vivent dans le code cité, pas ici.

## Ambiance
Carnet « Codex de Vinci » : parchemin, encre brune, sanguine, touches de laiton. Tout ajout au hub suit cette ambiance.
Couleurs : jetons `--codex-*` de `src/codex.css`, jour et nuit. Sanguine pour les textes forts et les liens ;
`--codex-ornement` et `--codex-laiton` pour le décor, jamais pour du texte.
Dans une application, les couleurs viennent de son accent (`app.accent`, variables `--ab-*`) et la page entière suit le mode nuit.

## Lisible par tous
- Téléphone d'abord : contrôle à 360 et 390 px ; rien ne déborde à 280 px.
- Texte à 7:1 de contraste au moins. Tailles en `rem`, jamais en pixels, pour que BIG les agrandisse.
- Zones à toucher de 48 × 48 px pour toute nouveauté.
- Contrôler les trois tailles BIG, menus et accordéons ouverts.
- Grilles : colonnes en `minmax(0, 1fr)`.

## Éléments communs, à ne jamais recoder
- La double barre (`@alphabette/shell` ou `alphabette-barre.js`) : elle se masque quand on descend.
- La voix unique `alphabetteAudio`, avec son bouton « Écouter ».
- Octet, la mascotte : il ne recouvre jamais un bouton et respecte le Mode Calme.
- Les couvertures d'applis : une image déposée par Valentin n'est jamais remplacée.

## Mots
Français simple, phrases courtes, vouvoiement. Un bouton dit ce qu'il fait. Une erreur dit quoi faire ensuite.

## Légèreté
Objectif : 1 024 Ko au plus pour l'accueil, défilement compris. Aucune image publique de plus de 200 Ko. Aucune police ni script venus d'un autre site.
