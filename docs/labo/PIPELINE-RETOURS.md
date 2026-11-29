# Pipeline « Retour utilisateur → Agent IA → Mise à jour »

Étend le relais des agents de `RULES_AND_MEMORY.md` (triage-analyst → agent-correcteur / code-builder → qa-verifier → maturity-curator).
Rien n'est recodé : on ajoute un **tri déterministe**, des **garde-fous automatiques**, un **portail de validation humaine** et un **journal public**.

```
Avis (alphabette.eu, feedback.php)
  → 1. TRI        scripts/labo/retours.mjs trier        → data/labo/triage.json (catégorie, priorité, doublons, niveau)
  → 2. CORRECTIF  agent-correcteur / code-builder        → branche labo/<fb_id>-… + Pull Request = aperçu isolé (jamais main)
  → 3. GARDE-FOUS .github/workflows/labo-garde-fous.yml  → non-régression, sécurité, WCAG AAA
  → 4. PORTAIL    garde-fous.mjs portail                 → Niveau 2 / majeur : accord écrit de Valentin obligatoire
  → 5. JOURNAL    scripts/labo/evolutions.mjs generer    → data/labo/evolutions.json → alphabette.eu/evolutions/
```

## 1. Collecte et tri (`retours.mjs`)
- **Catégorie** : sécurité > accessibilité > bug > amélioration > autre (par mots-clés du commentaire, puis catégorie déclarée).
- **Priorité** : critique (sécurité ou erreur console jointe) · haute (> 5 « +1 », ou bug avec ≥ 3 « +1 » / note ≤ 2) · normale · basse.
- **Doublons** : même appli, vocabulaire proche (Jaccard ≥ 0,5) ; le plus soutenu est canonique et cumule les soutiens ; les autres ne sont pas traités.
- **Niveau** : 2 si sécurité, paiement / abonnement / compte / données / architecture / refonte, demande vaste (> 400 caractères) ou niveau 2 posé par l'agent ; sinon 1. Dans le doute : 2.
- **File** : au plus **3 corrections automatiques** par passage ; les Niveau 2 attendent Valentin.

## 2–3. Isolement et garde-fous
Un correctif n'existe que sur une branche `labo/<id de l'avis>-…` : la Pull Request est l'aperçu isolé. `labo-garde-fous.yml` exécute :
1. **Non-régression** : `bun run lint` puis `bun run test` (tous les tests du dépôt) ;
2. **Sécurité** (lignes ajoutées seulement) : clés / jetons en clair, `eval` / `new Function`, HTML non filtré, script en HTTP, clé d'IA vers le serveur, `speechSynthesis` direct (hors `alphabetteAudio`) ;
3. **WCAG AAA** : `node scripts/check-a11y.mjs` (contrastes AAA, pages, voix unique) ; l'Atelier qualité mesure ensuite chaque nuit sur l'appli en ligne.

## 4. Validation humaine
Un avis de Niveau 2 (ou refusé / sans fiche de tri) **ne peut pas** passer le portail sans `data/labo/autorisations.json` → `{ decision: "accepte" }` écrit par Valentin.
La fusion sur `main` reste un acte humain (`fusion-auto.mjs` n'est jamais appelé pour un Niveau 2).

## 5. Journal « Évolutions »
`evolutions.mjs generer` fusionne `changelog-labo.json` (changements réellement publiés) et les avis `implemented` : chaque ligne dit **ce qui gênait**, **ce qui a changé**,
**d'où ça vient** et **le nombre de retours liés**. On ajoute, on n'efface jamais ; les termes techniques sont signalés pour reformulation. Exécuté à chaque publication (`deploy-ovh.yml`).

## Procédure de test du cycle complet (mobile et PC)
**A. Passeport (2 appareils)**
1. PC : ouvrir `https://alphabette.eu/passeport/`, choisir thème **Nuit**, texte **Grand**, contraste **Élevé**, vitesse de lecture 1,2×. Coller une clé d'IA de test.
2. Cliquer **Activer sur cet appareil** → **Afficher mon code** → **Copier** (ou Enregistrer).
3. Téléphone (390 px) : ouvrir la même page → **J'ai déjà un code** → coller → **Retrouver mon Passeport**. Les réglages et la clé apparaissent.
4. Ouvrir une autre appli (ex. `alphabette.eu/orbit/`) : thème, taille et contraste sont appliqués sans rien refaire.
5. Mobile : retirer la clé → **Synchroniser** ; PC : **Synchroniser** → la clé a disparu aussi (pas de résurrection).
6. Contrôle de confidentialité : outils du navigateur → Réseau : seules des requêtes vers `/api/coffre.php` avec un corps chiffré (aucune clé lisible).
7. **Supprimer mon Passeport du serveur** : le code ne retrouve plus rien.

**B. Gouvernance**
1. `alphabette.eu` : ouvrir une carte → « Où en est cette application ? » : statut + 3 critères (✅/⬜) + « Pour progresser ».
2. Une appli de créateur affiche son auteur et « 🤝 Application de créateur » ; aucune fête « éligible .fr » pour elle.
3. PC : `node scripts/labo/gouvernance.mjs expliquer <id>` ; `bun run test:gouvernance`.

**C. Boucle retour → correctif → évolution**
1. Mobile : sur une carte, **Donner mon avis** (catégorie Bug, texte clair) ; ajouter un « +1 » depuis un autre appareil pour tester les soutiens.
2. PC : `node scripts/labo/retours.mjs trier /tmp/feedbacks.json` → l'avis apparaît avec sa priorité ; un second avis presque identique est marqué doublon.
3. Poster un avis « ajouter un paiement par abonnement » → `niveau 2`, `validation_humaine: requise`, absent de « à traiter ».
4. Créer une branche `labo/<fb_id>-test`, ouvrir une Pull Request : `labo-garde-fous.yml` s'exécute ; pour le Niveau 2, le portail affiche « accord écrit de Valentin obligatoire ».
5. Après fusion et publication, `alphabette.eu/evolutions/` affiche la ligne en français clair, reliée à l'avis ; l'ancienne ligne n'a pas disparu.
6. Tests : `bun run test:pipeline` (11) et `bun run test` (tout).
