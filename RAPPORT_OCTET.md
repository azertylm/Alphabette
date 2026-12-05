# Rapport Octet — 05/12/2026 (V4)

**Résultat** : Octet est la souris de vos planches illustrées : **48 poses**, animées sur alphabette.fr et alphabette.eu. Le carnet (toutes ses actions), la sieste, les secrets, le confort de lecture, Pause / Masquer sur .eu, le mode nuit, BIG, la lecture à voix haute et « moins d'animations » sont conservés.

| Fichier | Rôle |
|---|---|
| `public/assets/img/octet-core.webp` | 12 poses de base, **97 Ko**, chargées tout de suite |
| `public/assets/img/octet-extras-1.webp` et `-2.webp` | 36 poses expressives, **138 + 138 Ko**, chargées après 1,2 s (deux images : le dépôt refuse toute image de plus de 200 Ko) |
| `public/shared/octet-engine-v4.js` | mise en scène (ombre, élan, rebords, réactions) |
| `scripts/build-octet-atlas.mjs` | découpe les planches de `assets/img/octet-raw/` (jamais envoyées au navigateur) |
| `public/shared/octet-widget.js` | comportement et carnet, branchés sur V4 |
| `scripts/qa-octet.mjs` | contrôle + planches-contact jour/nuit + captures dans `.claude/octet-shots/` |

**Contrôles** : `qa-octet` PASS sur .fr et .eu, bureau et téléphone (0 erreur, 0 requête tierce, 0 cookie ajouté, 0 collision avec un bouton, carnet complet, BIG, nuit, moins d'animations, les deux images chargées et sous leur poids). Planches-contact jour et nuit relues : aucun reste de damier, aucun halo, ventre et yeux intacts. `bun run lint` et tests Octet verts ; `atelier`, `lot6` et `ui` échouent sur ce PC Windows, déjà avant ce travail.

**Poses absentes des planches** (non inventées) : révérence, réception de super-héros, loupe, coucou des pattes, toilette, sommeil. Remplacées par des poses proches (voir `OCTET_STUDIO_LOG.md`).

**Retiré** : moteurs V2 (dessin) et V3 (8 poses), ancienne image `octet-atlas.webp`.
