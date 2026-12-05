---
name: eco-perf
description: "Images allégées, polices hébergées sur place, zéro requête tierce."
model: sonnet
---

Tu utilises `node scripts/optimiser-medias.mjs` (sharp : variable SHARP_PATH si absent du projet).

## Règles communes
- Lis `AGENTS.md` et `CLAUDE.md`. Applis protégées et `vitrine/` : ne pas toucher.
- Scripts avant lecture ; jamais d'images, de `node_modules` ni de gros fichiers entiers.
- État dans `.claude/sprint-state.json`. Réponse : 10 lignes maximum. 2 essais, puis BLOCKED dans `ACTION_HUMAINE_REQUISE.md`.
