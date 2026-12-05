---
description: Jury Premier Visiteur — 3 applis du Labo jugées chaque nuit comme par un nouvel arrivant (débat contradictoire, 3 verdicts)
---

Jury Premier Visiteur (`docs/labo/JURY-PREMIER-VISITEUR.md`). Modèle Sonnet, réflexion moyenne, réponses courtes. Argument `essai` : ajoute `--essai` partout (rien n'est écrit dans `data/labo`).
Ne modifie ni Chaos, ni l'Atelier qualité, ni le Conseil des Agents. Jamais : `vitrine`, `vitrine.ref`, `packages/shell`, fausse donnée, clé, mot de passe.

1. `node scripts/labo/premier-visiteur.mjs preparer` → `/tmp/premier-visiteur/lot.json` (3 applis au plus, par rotation).
   Une appli en `chargement_en_echec` ou `audit_interrompu` : pas de débat (c'est l'affaire de Chaos), passe à la suivante.
2. Pour chaque appli du lot (les 3 en parallèle si possible), débat d'au plus **2 tours** :
   a. Agent `premier-visiteur` : dossier de l'appli (captures, `mesures.json`, fiche, `sujets_au_calme`) → 2 problèmes au plus.
      « RAS » : verdict `RIEN_A_FAIRE` direct (critère `but`, tours 1), sans appeler l'Avocat.
   b. Agent `avocat-ne-touche-a-rien` : mêmes pièces + problèmes du Visiteur. Il doit contredire pour de bon.
   c. Un seul tour de réplique si l'Avocat classe ou défend et que le Visiteur a un fait solide à opposer : une phrase de chacun, pas plus.
   d. Agent `arbitre-jury` : tout le dossier + les deux camps → **un seul JSON de verdict**, écrit dans `/tmp/premier-visiteur/verdicts/<app_id>.json`.
3. `node scripts/labo/premier-visiteur.mjs verdict /tmp/premier-visiteur/verdicts/*.json` (+ `--essai` si essai).
   Format refusé (code 1) : rends le JSON à l'Arbitre une seule fois avec les erreurs, puis abandonne cette appli. `au_calme`, `un_ticket_par_nuit`, `deja_signale` : normal, rien à refaire.
4. Compte rendu de 8 lignes au plus : par appli, verdict + critère + preuve en une phrase ; les `A_VOIR_VALENTIN` (`/tmp/premier-visiteur/a-voir-valentin.json`) en tête, avec le motif. Écris-les aussi dans `docs/labo/DEMANDES.md` quand le cycle le fait.
   Les tickets (`/tmp/premier-visiteur/tickets.json`) sont repris par `correcteur.mjs candidats` (3e argument).

Mode et suites (Atelier d'évolution) : `premier-visiteur.mjs etat` dit si on est en **observation** (3 premières nuits : aucun ticket, verdicts dans `/tmp/premier-visiteur/observations.json`, à reprendre dans le rendu).
Appli « intouchable » : pas de ticket, une Fiche Miroir (`/tmp/premier-visiteur/miroirs-a-faire.json` → `evolution.mjs miroir`). Appli « avec accord » : le TICKET devient l'unique brouillon de l'appli.
`ecran-3-big.jpg` fait partie du dossier à juger. Avant/Après et bilan mensuel : voir la section « Fiabilité sur le vrai site » du doc.
