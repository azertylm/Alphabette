---
description: Fait monter UNE de MES applications du Laboratoire alphabette.eu vers la Vitrine alphabette.fr (garde-fous, audit, build, contrôle en ligne, retour arrière)
argument-hint: [nom de l'application]
---

# /promouvoir — du Laboratoire (.eu) à la Vitrine (.fr)

Cible : **$ARGUMENTS** (nom, id, slug ou sous-domaine de l'application ; vide = Valentin choisit dans une liste).

Lis d'abord `RULES_AND_MEMORY.md` (§ 1 et 2), `CLAUDE.md` et `docs/labo/GOUVERNANCE-EU-FR.md`. Cette commande réutilise les mécanismes EXISTANTS (Agent de Graduation, gouvernance, Gardien, CI `gardien-transfert.yml`) : ne recode rien.

## Autorité
Quand Valentin tape `/promouvoir <appli>` lui-même, c'est son **ordre explicite** de transfert (« oui, transfère <appli> ») : la vitrine `.fr` est sinon sanctuarisée. Si cette commande est lancée par une vague automatique ou un agent, ARRÊTE-TOI : ne transfère jamais sans Valentin.

## 1. Sélection
- Nom donné : retrouve l'application dans `data/apps-registry.json` (insensible à la casse et aux accents).
- Rien donné : affiche une **liste numérotée** de mes applications du registre (`status: actif`) pas encore présentes sur `.fr` (ni `vitrine` dans le registre, ni `vitrine.ref` dans `data/apps-sources.json`), avec leur statut de gouvernance (`node scripts/labo/gouvernance.mjs statuts` et `node scripts/labo/graduation.mjs eligibles /tmp/feedbacks.json`, avis récupérés comme `/cycle-labo` : branche `labo-donnees`). Demande à Valentin le numéro, puis continue.

## 2. Verrou propriétaire (absolu)
L'application doit être dans le registre ET dans `data/apps-sources.json` avec un dépôt `azertylm/…`, et **absente** de `data/apps-communaute.json` (identifiants `c-…`). Sinon, **refuse immédiatement** : « alphabette.fr est réservé à mes propres applications Alphabette. » (Cette règle de Valentin est plus stricte que la gouvernance générale : elle prime.) Applis en pause sanctuarisées (Lidarsol, Osolar, ProxiLien, Info Perso) : refuse aussi.

## 3. Éligibilité (jamais contournée)
`node scripts/labo/gouvernance.mjs expliquer <id>` : il faut le statut **Validée** (stabilité, WCAG AAA mesuré, 10 avis positifs vérifiés avec 75 % positifs). Sinon : explique en français simple ce qu'il manque, propose la suite (ex. `/ameliorer`), et STOPPE. Jamais d'avis inventé, jamais de seuil assoupli.

## 4. Audit qualité avant la vitrine
Sur la version `.eu` de l'application (dépôt de l'appli, branche de travail), passe les contrôles : épuration, tiroirs, clarté, cohérence, mobile à une main, légal (zéro traceur, mentions légales Alphabette SASU, `localStorage` expliqué, BYOK propre : utilisable sans clé ou clé libre), mascotte Octet, accessibilité WCAG AAA, puis une note de jugement.
- Si les commandes personnelles de Valentin existent (`/epurer`, `/tiroirs`, `/clarte`, `/coherence`, `/mobile-doigt`, `/legal`, `/octet`, `/juge`), lance-les.
- Sinon, utilise les agents du dépôt : `gardien-ergonomie-sobriete`, `accessibilite`, `juriste-rgpd`, `testeur-mobile`, `qa-verifier` (le Gardien est de toute façon lancé par `graduation.mjs preparer`).
Toute régression bloque le transfert : corrige d'abord (2 tentatives max par problème).

## 5. Visibilité
`node scripts/generer-visibilite.mjs` (carte de partage 1200x630, textes prêts à publier dans `data/labo/visibilite.json`).

## 6. Paquet de transfert
1. Branche du hub `graduation/<id>` partie de `main`.
2. `node scripts/labo/graduation.mjs preparer <id> /tmp/feedbacks.json` (registre `vitrine` + `certifie`, version figée = commit testé sur `.eu`, `data/labo/graduation.json`).
3. Badge sobre **« Promue sur alphabette.fr »** avec lien direct sur la fiche `.eu` (réutilise le composant de badge existant : cherche `certifie` / « Certifié par la communauté » dans `src/` et `packages/shell/`, lien = `url_fr` de `data/labo/visibilite.json`). Si l'application vient d'une création du jeudi et que `data/labo/idees-jeudi.json` existe, mets-le à jour ; sinon ignore.
4. Build : `bun run lint`, `bun run test`, `bun run build`, `node scripts/build-static.mjs`, `node scripts/collect-apps.mjs`. Vérifie la ligne « V pré-rendu SEO », puis `dist-static/apps/<clé>/index.html` (title, Open Graph avec `/og/<id>.png`, JSON-LD).
5. Playwright headless sur le site construit, mobile 390 px et ordinateur 1440 px : **0 erreur console, 0 requête 4xx/5xx**, page principale et bouton « Partager » fonctionnels.

## 7. Publication, contrôle en ligne, retour arrière
1. Pull Request « Graduation : <appli> » (paquet, captures, notes de version via `redacteur-notes`), puis fusion dans `main` (jamais de `--force`) : **la fusion = la mise en ligne**, ordre de Valentin donné par cette commande. Le déploiement OVH suit (`deploy-ovh.yml`).
2. Attends la propagation (1 à 2 min), puis contrôle la **vraie URL** `.fr` : HTTP 200 + Playwright (mobile et ordinateur), 0 erreur console/réseau.
3. **Au moindre échec** : `git revert -m 1 <commit-de-fusion>`, push sans force, attends le redéploiement, revérifie la version précédente, et dis-le clairement à Valentin (la Sentinelle `.fr` peut aussi revenir seule à N-1).

## 8. Livrable
Termine par : le **lien direct** de l'application sur `alphabette.fr`, puis le **texte prêt à publier** (WhatsApp/Facebook et LinkedIn, repris de `data/labo/visibilite.json`, avec la vraie URL). Français simple, 15 lignes maximum.

## Jamais
Transférer une application de créateur tiers, modifier `vitrine/` ou un statut `vitrine` d'une AUTRE application, lire ou écrire `.env` / secrets / DNS / OVH, `git push --force`.

## Contrôle « Abonnement » (BLOQUANT, ordre de Valentin du 04/12/2026)
Avant toute publication ou tout import d'une appli (surtout générée par Google AI Studio) : lance `node scripts/labo/controle-abonnement.mjs source <dossier>` puis `… page <dossier-construit|url>` (mobile 390 px et bureau, clic sur « Abonnement »). **Jamais** de mention de l'offre « 40 € / an pour toutes les applis » ni de « bouquet » ; barre et modale codées en dur par AI Studio → remplacées par la version officielle (`public/assets/alphabette-barre.js` ou `@alphabette/shell`). Offre officielle : gratuit jusqu'au 7 mai 2027, puis 15 €/an par application. Rien ne part tant que ce contrôle n'est pas vert. Détail : `CLAUDE.md`.
