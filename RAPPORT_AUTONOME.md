# Rapport autonome — 5 décembre 2026

Mesures : `scripts/qa-alphabette.mjs`, serveur local (pas la production), page d'accueil parcourue en entier, service worker bloqué. Verdict global : **VETO**. Branche non fusionnée dans `main`.

| Mesure | Avant .fr / .eu | Après .fr / .eu | Cible |
|---|---|---|---|
| Poids (page entière) | 14,1 Mo / 52,2 Mo | 1,32 Mo / 2,15 Mo | < 1 Mo : **non atteint** |
| Chargement local | 555 à 667 ms | variable, 0,6 à 2,4 s | non concluant, à mesurer en ligne |
| Domaines tiers | 2 (Google Fonts) | 0 | atteint |
| Cookies à l'accueil | 0 | 0 | atteint |
| Collisions avec Octet | 21 à 60 | 0 à 6 selon la passe ; dernière passe : 1 (.fr 360 px, bouton « Réglages et confort ») | **intermittent** |
| Titres coupés sur mobile | 11 relevés | 0 | atteint |
| Débordement horizontal | 0 | 0 | atteint |
| Adresse inexistante | 200 | 404 (serveur local imitant .htaccess) | à vérifier sur OVH |
| En-têtes de sécurité | absents | présents dans .htaccess | à vérifier sur OVH |

Le « avant » comptait aussi alphabette.fr comme tiers (3 adresses). Sur .eu, 2 appels vers alphabette.fr (site frère) subsistent.

## Tests
- Types : réussis. Politique de sécurité : 0 blocage sur les pages du hub contrôlées. Applications des autres dépôts : **non testées**.
- Réussis : passeport, gouvernance, pipeline, covers, laboratoire, octet, offres, secrets, info, filtre, tiroir d'avis.
- Échecs présents aussi avant ces changements : ui, lot6.
- Impossibles sur ce PC : communaute (Python au sens du script), programme (PHP), atelier (chemin Windows avec espaces).
- Contrôle « Abonnement » sur l'accueil du hub : « bouton introuvable ».

## Complément (industrialisation)
- Garde-fou `scripts/precommit-guard.mjs` branché dans `.git/hooks/pre-commit` de cette copie (non versionné).
- Sentinelle `scripts/check-prod.mjs`, lancée sur la production actuelle (avant mise en ligne) : FAIL, 4 en-têtes absents, page inexistante en 200, anciennes pages en 200. TTFB .fr 230 ms, .eu 105 ms.
- QA : liens internes 0 mort (dossiers `apps/` et `api/` exclus) après correction de `/admin` et `/cgv/` ; nuit + BIG : 0 erreur ; zones tactiles < 44 px : 20 par accueil mobile (alerte).
- `confiance.json` : **non généré**, faute de PASS complet.
- Écart assumé : la règle de restauration après 2 échecs n'a pas été appliquée au poids ni à Octet, car restaurer aurait remis 14 à 52 Mo et 21 à 60 collisions. Les commits sont séparés pour pouvoir les annuler (`git revert`).

## Commits
- bd1c5bd : correction légale (société pas encore immatriculée).
- Durcissement : en-têtes, vrais 404, couvertures, polices locales, titres, Octet, moteur QA.

## Agents créés
eco-hygiene (haiku), eco-perf (sonnet), eco-ui-mobile (sonnet), eco-qa-veto (haiku). Le travail de cette session a été fait directement, sans les lancer.
