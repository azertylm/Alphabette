# Rapport Octet — 05/12/2026

**Résultat** : Octet est la souris de la planche illustrée (8 poses), animée sur alphabette.fr et alphabette.eu. Le carnet (toutes ses actions), la sieste, les secrets, le confort de lecture, Pause / Masquer sur .eu, le mode nuit, BIG, la lecture à voix haute et « moins d'animations » sont conservés.

| Fichier | Rôle |
|---|---|
| `public/shared/octet-engine-v3.js` | rendu animé (planche, ombre, élan, poussière) |
| `public/assets/img/octet-atlas.webp` | 8 poses, **70 Ko** |
| `scripts/build-octet-atlas.mjs` | découpe la planche source |
| `public/shared/octet-widget.js` | comportement et carnet (inchangés), branché sur V3 ; ne se pose jamais sur un bouton |
| `scripts/qa-octet.mjs` | contrôle + captures dans `.claude/octet-shots/` |

**Contrôles** : `qa-octet` PASS sur .fr et .eu, bureau et téléphone (0 erreur, 0 requête tierce, 0 cookie ajouté, 0 collision avec un bouton, carnet complet, Échap, BIG, nuit, moins d'animations). `bun run lint` et tests Octet verts. Trois suites (`atelier`, `lot6`, `ui`) échouent sur ce PC Windows, déjà avant ce travail (chemins de fichiers).

**Retiré** : l'ancien dessin géométrique (V2) et les 59 anciennes images (`public/assets/octet/dist/`, sources gardées dans `assets/octet/raw/`).

**Reste à surveiller** : `qa-alphabette` signale le poids de la page d'accueil .eu (1,6 Mo, déjà au-dessus de 1 Mo avant).
