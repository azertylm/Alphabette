---
name: verify
description: Contrôle le hub Alphabette avant toute fusion ou publication (secrets, types, tests, construction, téléphone, BIG, nuit, liens, poids) et dit ce qui n'a pas pu être vérifié. À utiliser après chaque modification du dépôt et avant d'annoncer qu'un travail est terminé.
---

# Vérifier son propre travail

## 1. Lancer
`bun run verify` choisit les contrôles d'après les fichiers modifiés.
- Pendant le travail : `bun run verify --rapide` (sans navigateur).
- Avant une fusion importante : `bun run verify --complet` (environ 5 minutes ; prévoir un délai de 10 minutes).
- Après la publication : `bun run verify --rapide --en-ligne`.

## 2. Regarder ce qui a changé
Les contrôles automatiques ne jugent pas le résultat. Pour tout changement visible : ouvrir la page concernée à 360 px, faire le geste
d'un visiteur (toucher, remplir, revenir en arrière), en jour, en nuit et en BIG très grand, puis regarder une capture.
Barre, Octet et textes : règles dans `docs/DESIGN.md`. Contrôle propre à Octet : `node scripts/qa-octet.mjs`.

## 3. Applications et imports
Une appli importée ou publiée passe aussi le contrôle « Abonnement » bloquant de `CLAUDE.md` (`source` puis `page`).

## 4. Corriger, puis relancer
Un échec se corrige à la cause. Jamais de test retiré, de seuil relevé ou de fonction supprimée pour obtenir du vert.
`POIDS_CONNU` (`scripts/verifier.mjs`) reste vide : un accueil trop lourd s'allège (`scripts/images-avif.mjs`).

## 5. Rendre compte
Trois lignes : ce qui a été contrôlé, les réserves, **ce qui n'a pas été contrôlé** (liste donnée par la commande).
Ne jamais écrire « tout est vérifié » si cette liste contient un point lié au changement.
