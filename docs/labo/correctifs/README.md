# ⏳ En attente de l'ordre de Valentin

| Date | Correctif | Ce qu'il fait |
|---|---|---|
| 11/12/2026 | `atelierlivre-barres-280px-1112.patch` (dépôt `azertylm/Atelier-livre`, `src/index.css` seulement, 12 lignes de CSS) | **En attente d'accès, pas d'un choix** : le dépôt d'Atelier Livre n'est pas ouvert en écriture à la tâche planifiée. Anomalie de l'Agent Chaos du 11/12 : « S'abonner » sortait de l'écran (6 px à 320 px, 31 px à 280 px) et le titre « Atelier Livre » était coupé à 280 px, car la CSS de l'appli (commit e102afe) empêchait les barres de passer à la ligne. Remède : la barre du haut retrouve le passage à la ligne officiel ; sous 320 px, la 2e barre met le titre sur sa ligne et les boutons dessous. Mesuré : 0 débordement de 280 à 390 px dans les 3 tailles BIG, 320/360/390 px inchangés, `tsc` et `build:static` verts. « OK pour publier » de qa-verifier ; `git apply --check` OK sur 1406bc4. Appliquer (session avec accès au dépôt) : cloner `azertylm/Atelier-livre`, `git am <hub>/docs/labo/correctifs/atelierlivre-barres-280px-1112.patch`, `bun install && bunx tsc --noEmit && bun run build:static`, push sur `main`, puis relancer `labo-chaos.yml`. Ne touche pas alphabette.fr. |

# ✅ Appliqué le 04/12/2026 sur ordre de Valentin — ne pas réappliquer

| Date | Correctif | Ce qu'il fait |
|---|---|---|
| 03/12/2026 | `barre2-react-280px-big-0312.patch` (hub : `packages/shell/src/shell.css`, 24 lignes de CSS ajoutées en fin de feuille) | Barre 2 **React** (celle de l'accueil d'alphabette.fr / .eu et des applis à dépôt après `sync:shell`), distincte de la barre des pages HTML corrigée le 02/12. Ses 6 boutons à 44 px font 287 px de large : l'accueil déborde de 13 px à 280 px, et en BIG Très grande de 53 px (280 px), 19 px (320 px), 25 px (360 px). Remède : requêtes de conteneur sur `.ab-barres` (`abeco`), boutons resserrés sous 340 et 300 px de barre (34 px de large au moins, 44 px de haut), tailles en px en Très grande. Résultat mesuré : la barre tient de 280 à 390 px dans les 3 tailles BIG, menu ⋯ dans l'écran ; aucun changement au-dessus de 400 px. Appliquer : `git apply docs/labo/correctifs/barre2-react-280px-big-0312.patch`, `bun run lint`, `bun run test`, `bun run build`, commit, push sur `main`. « OK correctif prêt » de qa-verifier ; `git apply --check` OK sur c4c81ab. |

# ✅ Appliqué le 02/12/2026 sur ordre de Valentin — ne pas réappliquer

| Date | Correctif | Ce qu'il fait |
|---|---|---|
| 02/12/2026 | `barre-commune-280px-big-octet-0212.patch` (hub : `public/assets/alphabette-barre.js`, `public/assets/alphabette-octet.js`, `packages/shell/src/octet/style.ts`) | **Remplace le correctif du 30/11** (devenu inapplicable après les changements de la barre du 02/12). Même remède, refait sur la barre « palette chaude » : les 6 boutons de la barre 2 tiennent dans l'écran à toutes les largeurs et dans les 3 tailles BIG (requête de conteneur sur `#ab-barres` au lieu de `@media`, qui ne voit pas le zoom) ; bulle et panneau d'Octet divisés par le zoom BIG. Fin des 17 débordements de l'Agent Chaos du 02/12 (+3 px à 280 px) et des gros débordements en BIG (jusqu'à 75 px en Grande à 280 px). Touche aussi alphabette.fr (barre chargée depuis `alphabette.fr/assets/alphabette-barre.js`). Appliquer : `git apply docs/labo/correctifs/barre-commune-280px-big-octet-0212.patch`, `bun run lint`, `bun run test`, commit, push sur `main`, puis relancer `labo-chaos.yml`. « OK correctif prêt » de qa-verifier (0 débordement de la barre sur 36 combinaisons, menu ⋯ dans l'écran, masquage au défilement intact, `git apply --check` OK sur 4dcf9b5). |

# ⛔ Périmé — ne plus appliquer (remplacé le 02/12/2026)

| Date | Correctif | Ce qu'il fait |
|---|---|---|
| 30/11/2026 | `barre-commune-6-boutons-big-et-octet.patch` (hub : `public/assets/alphabette-barre.js`, `public/assets/alphabette-octet.js`, `packages/shell/src/octet/style.ts`) | Barre commune : les 6 boutons (don, partager, BIG, nuit, voix, ⋯) tiennent dans l'écran à toutes les largeurs et dans les 3 tailles BIG (requête de conteneur au lieu de `@media`, qui ne voit pas le zoom). Fin des 16 débordements de l'Agent Chaos du 30/11 (+3 px à 280 px) et des gros débordements en BIG (jusqu'à 71 px). Bulle d'Octet dans l'écran en BIG. Touche aussi alphabette.fr (barre de Wikicom, de l'accueil et des applis qui chargent `alphabette.fr/assets/alphabette-barre.js`). Appliquer : `git apply docs/labo/correctifs/barre-commune-6-boutons-big-et-octet.patch`, `bun run lint`, commit, push sur `main`, puis relancer `labo-chaos.yml`. « OK correctif prêt » de qa-verifier. |

# ✅ Appliqué le 26/11/2026 sur ordre de Valentin — ne pas réappliquer

| Date | Correctif | Ce qu'il fait |
|---|---|---|
| 26/11/2026 | `orbit-service-worker-et-barre-etroite.patch` (hub : `public/orbit/index.html`) | Orbit : service worker en `./sw.js` (fin de l'erreur « unsupported MIME type ») et rangée du haut qui passe à la ligne (fin du débordement à 320 et 280 px). Appliqué avec deux compléments (voir `docs/labo/DEMANDES.md`, 26/11) : manifeste en `./` (l'appli installée ouvre Orbit, icônes trouvées) et purge des caches limitée à ceux d'Orbit (veto de qa-verifier). |

# ✅ Appliqué le 25/11/2026 sur ordre de Valentin — ne pas réappliquer

| Date | Correctif | Ce qu'il fait |
|---|---|---|
| 25/11/2026 | `sentinelle-faux-positif-resizeobserver.patch` (hub : `labo/serveur/sentinelle.js`, `sentinelle.php`, `scripts/labo/sentinelle.mjs`, `data/labo/releases.json`, `incidents.json`) | la Sentinelle de alphabette.fr ne compte plus l'avertissement « ResizeObserver loop… » comme une erreur fatale, ne répète plus un incident déjà signalé, et remet Info Perso « en ligne » (faux retrait du 25/11). Appliquer : `git apply docs/labo/correctifs/sentinelle-faux-positif-resizeobserver.patch`, commit, push sur `main`. |

# ✅ Correctifs appliqués et poussés le 19/11/2026 (sur ordre de Valentin)

| Dépôt | Commit sur `main` |
|---|---|
| hub `azertylm/alphabette` (base commune 0.4.2) | [5588689](https://github.com/azertylm/alphabette/commit/5588689) |
| `azertylm/frigoplacard-alphabette.fr` | [03f3e5f](https://github.com/azertylm/frigoplacard-alphabette.fr/commit/03f3e5f) |
| `azertylm/goatchevretheking.alphabette.fr` | [065189e](https://github.com/azertylm/goatchevretheking.alphabette.fr/commit/065189e) |
| `azertylm/revolution.alphabette.fr` | [6d280ed](https://github.com/azertylm/revolution.alphabette.fr/commit/6d280ed) |
| `azertylm/promptmagic.alphabette.fr` | [fe84be5](https://github.com/azertylm/promptmagic.alphabette.fr/commit/fe84be5) |
| `azertylm/bonplan-alphabette.fr` | [04f614a](https://github.com/azertylm/bonplan-alphabette.fr/commit/04f614a) + [10afa0c](https://github.com/azertylm/bonplan-alphabette.fr/commit/10afa0c) (hors ligne : « Unexpected token '<' », trouvé au contrôle) |

Vérifié avant envoi : `tsc` et `build` sans erreur ; aucun défilement de côté à 280, 320 et 390 px ; Frigo-Placard,
Goat Chèvre the King et Révolution restent utilisables hors ligne (service worker prêt, page rechargée sans réseau).
Les fichiers `.patch` ci-dessous sont gardés pour l'historique : **ne pas les réappliquer**.

---

# (Historique) Correctifs prêts, en attente d'accès aux dépôts (19/11/2026)

Trouvés par l'Agent Chaos (nuit du 18/11), corrigés et testés à 320 et 280 px, mais pas encore poussés :
la session qui les a préparés n'avait le droit d'écrire que dans `azertylm/alphabette`.

| Appli | Dépôt | Ce qui est corrigé |
|---|---|---|
| Frigo-Placard | `azertylm/frigoplacard-alphabette.fr` | erreur « unsupported MIME type » (service worker en `/…` au lieu de `./…`) ; page blanche hors ligne ; barres qui débordent à 280 px |
| Goat Chèvre the King | `azertylm/goatchevretheking.alphabette.fr` | même erreur de service worker ; page blanche hors ligne |
| Révolution | `azertylm/revolution.alphabette.fr` | même erreur de service worker ; hors ligne ; « Comment ça marche ? » qui dépasse à 280 px |
| PromptMagic | `azertylm/promptmagic.alphabette.fr` | cartes d'idées de 250 px minimum qui dépassent à 280 px |
| Bon Plan | `azertylm/bonplan-alphabette.fr` | grille des catégories qui dépasse à 320 px (3 pastilles par ligne sous 360 px) |
| Base commune | hub, `packages/shell` (0.4.2) | barres 1 et 2 qui tiennent à 320 et 280 px (règle `max-width: 340px`) |

## Appliquer (session avec accès en écriture aux 5 dépôts)
1. Hub : `git apply docs/labo/correctifs/hub-base-commune-barres-etroites.patch` (change aussi les barres de la page
   d'accueil d'alphabette.fr, sous 340 px de large seulement), commit, push.
2. Pour chaque appli : cloner le dépôt, `bun run sync:shell <dossier>` depuis le hub (sauf Bon Plan), puis
   `git apply <hub>/docs/labo/correctifs/<dépôt>.patch`, `bun install && bunx tsc --noEmit && bun run build`, commit, push sur `main`.
3. Relancer l'Agent Chaos (`labo-chaos.yml`) et vérifier 0 anomalie avant d'annoncer l'évolution sur le badge.
