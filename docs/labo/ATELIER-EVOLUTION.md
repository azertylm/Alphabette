# L'Atelier d'évolution collective

Décidé par Valentin le 5 décembre 2026. But : faire évoluer les applis du Laboratoire (alphabette.eu) grâce aux vrais avis, sans jamais trahir leurs créateurs.
Hébergement : statique + PHP léger, zéro Node en production, aucun compte, aucun mot de passe, aucun cookie, aucune requête tierce, aucune publicité.
**Un créateur ne peut jamais supprimer un avis de visiteur** : il choisit seulement si les agents peuvent modifier son code. Un avis n'est jamais effacé : le filtre le marque « évalué ».

## 1. Le Jury fiable
Voir `docs/labo/JURY-PREMIER-VISITEUR.md` (observation 3 nuits, attente de chargement, capture BIG, Avant/Après, bilan mensuel).

## 2. La copie d'origine
- `data/labo/origines.json` : par appli du collectif, le créateur, la date de dépôt, le dépôt et le **commit exact** (40 caractères). On peut en ajouter (`evolution.mjs origine-enregistrer <id>`),
  jamais en modifier ni retirer : `evolution.mjs origine-verifier` échoue sinon. Les agents n'ont aucun droit d'écriture sur cette copie.
- Le visiteur arrive **directement sur la version évoluée**. En bas de page, un lien discret : « Voir la version d'origine de <créateur> » (44 px, lisible à 280–390 px et en BIG).
  La page d'origine (`/apps/<id>/origine/`, `noindex`) affiche un bandeau honnête et un lien pour revenir à la version évoluée.
- Si l'origine et l'évolution sont identiques, aucun lien n'est affiché.

## 3. Les trois modes (`mode_evolution`, dans la fiche du collectif ou `data/labo/evolution.json`)
| Mode | Ce que font les agents | Défaut |
|---|---|---|
| `intouchable` | Aucun ticket, aucune modification. **Fiche Miroir** de 3 à 5 lignes (« En 5 secondes… », « Ce qui peut faire hésiter… », « Ce que disent les visiteurs… ») + captures, dans `data/labo/miroirs.json`. | Applis du collectif **sans choix** du créateur ; applis en pause ; vitrine |
| `avec_accord` | **Un seul brouillon actif par appli** (mis à jour, jamais de v2). Fiche lisible (`data/labo/brouillons/<id>.md`) : lien d'aperçu, 3 lignes d'avis, captures Avant/Après, réponse OUI / NON. Un refus est mémorisé : le sujet n'est plus reproposé. | — |
| `communautaire` | Évolution validée → Agent Correcteur → Atelier qualité → version évoluée → contrôle Avant/Après → ligne dans l'**Historique des améliorations** (`/ameliorations/`, lien en pied de page). | Applis d'Alphabette |
Champ optionnel `limites_createur` (1 à 2 phrases) : transmis aux agents, jamais contourné. Vérification : `evolution.mjs registre-verifier`.
Réponse du créateur sans compte ni mot de passe : par le message d'Alphabette qui l'a prévenu (ou « Signaler » → « Autre », en commençant par OUI ou NON) ; Valentin ou le cycle applique `evolution.mjs brouillon-repondre <id> accepter|refuser`. Sans réponse, rien ne change.

## 4. Le filtre anti-caprice (`/filtre-evolution`)
Les demandes de fond (Idée, Design, Autre) sont instruites (`evolution.mjs instruire`) ; les **bugs** gardent le relais rapide du Correcteur. Avocat puis Arbitre jugent **4 critères** :
vrai besoin (pas un goût isolé), esprit d'origine et `limites_createur`, poids sur petit écran et en BIG, faisabilité sans fausse donnée.
Garde-fous écrits dans le code (`evolution.mjs decider`), valables même si l'Arbitre se trompe : au moins **3 visiteurs** derrière la demande, les 4 critères à vrai, aucune régression du Jury ouverte,
sujet non refusé, ni modale, ni pop-up, ni visite guidée, ni publicité ajoutés. Un thème par appli et par nuit.

## 5. Candidature à alphabette.fr (chantier 4)
- Règles objectives dans `data/labo/regles-candidature.json` : avis réels (10 au moins, dont un récent), aucune anomalie Chaos dans le dernier rapport, « Testé au Labo » de l'Atelier, Jury propre
  et aucun PIRE_QU_AVANT ouvert, 14 jours de stabilité, copie d'origine valide, 30 jours entre deux candidatures. Donnée absente = règle non satisfaite.
- `node scripts/labo/maturite-vitrine.mjs evaluer /tmp/feedbacks.json /tmp/chaos.json` ; pour une appli mûre seulement, le cycle lance le **Conseil des Agents** existant
  (`bun scripts/labo/conseil/conseil.ts preparer <id>` puis `poursuivre`, règles inchangées) et `maturite-vitrine.mjs dossier <id> <conseil.json>` écrit le **Dossier de candidature vitrine**
  (`data/labo/candidatures/<id>.md` : GO / NO_GO, synthèse des avis, Avant/Après, captures). Il ouvre le rapport du matin (`maturite-vitrine.mjs rapport`).
- **Verrou absolu** : le transfert vers alphabette.fr n'a lieu que sur ordre manuel de Valentin (`/promouvoir <appli>`). À réévaluer le **7 mai 2027**. Aucune tâche planifiée n'écrit dans `vitrine`,
  `vitrine.ref` ni `packages/shell` (`maturite-vitrine.mjs verrou <chemins>` le vérifie). Aucun bouton « Publier » pour les visiteurs.

## Tests
`node tests/labo/test_jury_chantier1.mjs`, `test_evolution_ch2.mjs`, `test_evolution_ch3.mjs`, `test_candidature_ch4.mjs` (+ `test_premier_visiteur.mjs`, `tests/atelier/test_atelier.mjs`).
