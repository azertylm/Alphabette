# Le Jury Premier Visiteur

Décidé par Valentin le 5 décembre 2026. Chaque nuit, 3 applications d'alphabette.eu sont ouvertes sur un téléphone vierge,
comme par un tout nouvel arrivant. Chaos cherche les pannes techniques ; **le Jury juge l'expérience et le contenu** (appli
trop vide, but illisible en 5 secondes, impasse). Un ticket n'est ouvert qu'après un vrai débat contradictoire.
Il ne touche ni à Chaos, ni à l'Atelier qualité, ni au Conseil des Agents (qui garde seul le passage vers alphabette.fr).

## Déroulé d'une nuit (`/jury-premier-visiteur`, appelé par `/cycle-labo` étape 1 quater)
1. `node scripts/labo/premier-visiteur.mjs preparer` — **3 applis au plus**, choisies par rotation (les moins récemment vues d'abord,
   état dans `data/labo/premier-visiteur-rotation.json`). Pour chacune : contexte Playwright neuf (mobile **320×568**, aucun
   stockage, aucun cache, aucune connexion, service worker bloqué, requêtes hors alphabette.eu / .fr refusées), **2 captures**
   (`ecran-1-chargement.jpg`, `ecran-2-apres-scroll.jpg`), **mesures brutes** (`mesures.json`) et **mini-fiche** de contexte
   (2 à 3 lignes : info, outil ou jeu + but, tirées de `data/apps-registry.json` puis de la page : aucune saisie de Valentin).
   Tout est rangé dans `/tmp/premier-visiteur/` (rien n'est publié : ce sont de vraies captures, jamais retouchées).
2. **Premier Visiteur** (`.claude/agents/premier-visiteur.md`) : juge 4 critères sur les 5 premières secondes, 2 problèmes majeurs
   au plus, chacun appuyé sur un fait visible ou chiffré. Aucune remarque esthétique.
3. **Avocat du « Ne Touche à Rien »** (`avocat-ne-touche-a-rien.md`) : sceptique obligatoire, jamais d'accord par politesse.
4. **Arbitre** (`arbitre-jury.md`) : lit preuves et deux camps, **1 réplique au plus** (2 tours en tout), rend un verdict unique.
5. `node scripts/labo/premier-visiteur.mjs verdict <verdict.json…>` : format strict, période de calme, journal, rangement du ticket.

## Les 4 critères (et rien d'autre)
| Code | Question |
|---|---|
| `but` | Comprend-on le but de l'appli tout de suite ? |
| `contenu` | La quantité et l'utilité du contenu visible d'emblée sont-elles suffisantes **pour ce type d'appli** ? |
| `premier_geste` | Le premier geste est-il clair, sans pop-up ni visite guidée ? |
| `impasse` | Peut-on rester coincé (rien à toucher, rien qui bouge) ? |

Mesures fournies (`premier_ecran`) : `texte_utile_car`, `elements_contenu`, `medias_visibles`, `boutons_action` (+ noms),
`champs_saisie`, `interactifs_visibles`, `zones_vides_pct` (échantillon 8×10 sous la double barre, approximatif), `modale_au_chargement`,
`page_defilable`, `barre_haute_px` ; `apres_scroll` : mêmes mesures après un défilement de 90 % de l'écran.

## Les 3 verdicts
- `RIEN_A_FAIRE` : classé sans suite.
- `TICKET` : défaut réel, prouvé, **corrigeable honnêtement** (libellé, ordre, taille, texte d'accueil, état vide expliqué…, donc Niveau 1).
  Le ticket reprend la forme des anomalies de Chaos : `[Jury Premier Visiteur] <Appli> — <critère> (premier écran, 320x568) : …`.
  `correcteur.mjs candidats` le lit (3e argument, `/tmp/premier-visiteur/tickets.json`) et le range avec les bugs à corriger,
  puis `code-builder` → `qa-verifier` comme d'habitude. Appli du collectif (`c-…`) : jamais de correction à sa place.
- `A_VOIR_VALENTIN` : vrai problème produit, ou contenu qui manque sans source réelle : **aucune correction automatique**,
  remonté dans le rendu (`/tmp/premier-visiteur/a-voir-valentin.json`).

Fichier de verdict (clés exactes, rien d'autre) :
```json
{ "app_id": "bonplan", "verdict": "TICKET", "critere": "premier_geste", "tours": 2,
  "preuve": "ecran-1 : 0 bouton visible, 3 liens, 62 % de zones vides",
  "motif": "Aucun geste proposé avant de défiler",
  "ticket": { "titre": "Aucun bouton d'action au premier écran", "detail": "…", "correction": "…" } }
```
`ticket` seulement pour `TICKET`. Limites : preuve et motif 240 caractères, titre 90, détail et correction 300. Un `TICKET` exige une preuve chiffrée
ou visible (mesure, `ecran-1`, `ecran-2`). La correction ne peut jamais ajouter de modale, de pop-up, de visite guidée ni de publicité.

## Garde-fous anti-boucle
- **Historique** : `data/labo/premier-visiteur-historique.json` (date, appli, critère, sujet, verdict ; 90 jours).
- **Calme de 7 jours** : un critère déjà réglé en `TICKET` ou `RIEN_A_FAIRE` sur une appli n'est pas rouvert (`au_calme`).
  Le lot indique les `sujets_au_calme` de chaque appli : les agents ne les débattent pas.
- **1 ticket par appli et par nuit**, **2 tours de débat au plus**, **3 applis au plus** par nuit.
- Un `A_VOIR_VALENTIN` déjà signalé depuis moins de 7 jours n'est pas répété (`deja_signale`).
- Un verdict mal formé est refusé en entier (rien n'est écrit) : les agents recommencent.

## Fiabilité sur le vrai site (chantier 1 de l'Atelier d'évolution)
- **Mode observation (par défaut, 3 premières nuits)** : `data/labo/jury-config.json` (`mode: observation`, compteur `nuits_observees`). Le Jury juge normalement mais
  **aucun ticket ne part vers l'Agent Correcteur** : les verdicts sont consignés dans `/tmp/premier-visiteur/observations.json` et dans le rapport du matin.
  Après 3 nuits : `node scripts/labo/premier-visiteur.mjs mode actif` (refus tant que 3 nuits ne sont pas observées, sauf `--forcer`). `etat` montre où on en est.
- **Attente de chargement fiable** : réseau calme 700 ms + plus de chargeur visible + texte stable, avec délai de sécurité (20 s, `JURY_DELAI_CHARGEMENT_MS`).
  Chargeur qui ne s'en va pas : `spinner_persistant`. Chargement incomplet : aucun ticket, jamais de verdict sur une page à moitié chargée.
- **Captures** : 320×568 (`ecran-1-chargement.jpg`, `ecran-2-apres-scroll.jpg`) + `ecran-3-big.jpg` (vrai clic sur le bouton BIG ; densité, zoom, débordement mesurés).
- **Avant / Après** : un TICKET garde ses captures « Avant » (`premier-visiteur-suivi.json`). Quand l'Atelier a validé la correction, `apres-liste` puis
  `apres-preparer <id>` refont les captures dans les mêmes conditions ; l'Arbitre seul (1 appel léger) rend `REGLE` / `TOUJOURS_LA` / `PIRE_QU_AVANT`
  (`apres-verdict`). `PIRE_QU_AVANT` : alerte immédiate et blocage des changements automatiques sur ce sujet (`debloquer <app> <critère>` par Valentin).
- **Bilan mensuel** (5 à 8 lignes) : `bilan [AAAA-MM] [--ecrire]` — applis inspectées, tickets, taux REGLE / TOUJOURS_LA / PIRE_QU_AVANT, `A_VOIR_VALENTIN`, et si l'Avocat paraît trop mou ou trop dur.
- **Mode d'évolution** (`docs/labo/ATELIER-EVOLUTION.md`) : sur une appli « intouchable » le TICKET est impossible (Fiche Miroir à la place) ; sur « avec accord » il devient l'unique brouillon.

## Interdits
Jamais : toucher `vitrine`, `vitrine.ref`, `packages/shell` ; inventer données, avis, articles ou captures ; clé, mot de passe, cookie,
requête tierce, publicité ; ajouter une modale ou une visite guidée ; réécrire Chaos, l'Atelier ou le Conseil.

## Budget et lancement
Sonnet, réflexion moyenne, réponses courtes : Visiteur 120 mots, Avocat 100, Arbitre : le JSON seul. Un passage coûte quelques milliers de tokens par appli.
- À la main : `/jury-premier-visiteur` (ou `--essai` : état écrit dans `/tmp`, rien dans `data/labo`).
- Mesures seules : `bun run labo:jury`. Test : `CHROME_PATH=/usr/bin/google-chrome node tests/labo/test_premier_visiteur.mjs`.
- Nuit : la tâche planifiée du cycle (21 h 13) appelle l'étape 1 quater de `/cycle-labo`. Les deux fichiers `data/labo/premier-visiteur-*.json`
  partent dans le commit « Labo : cycle du <date> » (PR `fusion-auto`).
