---
description: Entretien hebdomadaire du hub Alphabette — un seul chantier par passage, mesuré avant et après
argument-hint: [code-mort | poids | tests | docs]
---

# /entretien — garder le hub propre

Chantier demandé : **$ARGUMENTS**. Vide : prendre celui dont le dernier commit « Entretien (<chantier>) » est le plus ancien (`git log --grep="Entretien ("`).
But : le hub est plus simple, plus léger ou plus fiable qu'avant, sans rien changer pour le visiteur.

| Chantier | Résultat attendu | Mesure |
|---|---|---|
| `poids` | Accueil sous 1 024 Ko (`.fr` et `.eu`), même après l'arrivée de nouvelles applis | `poidsKo` de `scripts/qa-alphabette.mjs` ; variantes d'images : `scripts/images-avif.mjs` |
| `code-mort` | Fichiers et fonctions que plus rien n'utilise retirés | lignes retirées ; chaque nom cherché dans tout le dépôt, workflows, PHP et `.claude/` compris |
| `tests` | Tests instables fiabilisés à la cause | 5 passages verts de suite |
| `docs` | Documents d'accord avec le code | liste des écarts corrigés |

## Limites
- Un seul chantier et une petite Pull Request. Rien de sûr à gagner : le dire et s'arrêter.
- Aucune fonction, aucun test et aucun agent supprimé pour atteindre le but.
- Ne pas toucher : `vitrine/`, `vitrine.ref`, `.github/`, `serveur/php/`, applis en pause, applis de créateurs, images déposées par Valentin.
- Pas de sous-agent : l'entretien doit rester bon marché.

## Fin
Skill `verify`, commit « Entretien (<chantier>) : … », fusion, publication. Compte rendu en 5 lignes : avant, après, non vérifié.
