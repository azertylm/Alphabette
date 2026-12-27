# Publier une application sur alphabette.fr (hébergement OVH Perso)

> **Depuis le 18 novembre 2026** : une application déclarée ici part d'abord sur le
> **Laboratoire alphabette.eu** (`https://alphabette.eu/apps/<clé>/`, avis des visiteurs).
> Elle n'apparaît sur alphabette.fr que sur ordre de Valentin (`"vitrine"`, voir `docs/LABO-EU.md`).

L'hébergement n'autorise qu'un site relié à GitHub : c'est le hub qui publie tout.
À chaque push sur `main`, GitHub construit le hub **et** les applications, puis
OVH récupère la branche `ovh-deploy`.

## Ajouter une application en 4 étapes

1. **Déclarer la source** dans `data/apps-sources.json` :
   `"monapp": { "repo": "azertylm/monapp-alphabette.fr" }`
   → l'application est publiée sur `https://alphabette.fr/apps/monapp/`.
2. **Créer le sous-domaine chez OVH** (une seule fois) : enregistrements DNS
   `A`/`AAAA` `monapp` vers l'hébergement, puis multisite
   `monapp.alphabette.fr` → dossier `alphabette/apps/monapp`, SSL activé.
3. **Passer l'application en `actif`** dans `data/apps-registry.json`
   (avec son `url` et une `description` d'une phrase : elle s'affiche sur la
   page d'accueil), seulement quand l'adresse répond.

4. **La mettre aussi sur lidarsol.fr** (règle de Valentin du 27/12/2026, à chaque installation) : quartier, objet 3D et portrait, voir « Nouvelle application » dans `docs/LIDARSOL-3D.md`.

Notes : une appli Vite/React est construite automatiquement (`vite build --base=./`) ;
une appli HTML simple est copiée telle quelle. Dépôt privé : ajouter le secret
GitHub `APPS_TOKEN` (jeton en lecture) au dépôt du hub.

## Contrôle « Abonnement » (bloquant)
`scripts/collect-apps.mjs` exécute `scripts/labo/controle-abonnement.mjs source` sur chaque appli du Laboratoire : une appli qui affiche l'ancienne offre « 40 € / an pour toutes les applis », un « bouquet » ou un texte de lancement périmé **n'est pas publiée** (les autres le sont). Corriger l'appli : remplacer la barre et la modale codées en dur par `alphabette-barre.js` (ou `@alphabette/shell`). Le workflow `gardien-transfert.yml` vérifie aussi, en navigateur (mobile et bureau), que le clic sur « Abonnement » affiche le texte à jour. Exemptions : `data/controle-abonnement-exemptions.json`.

## Donner à une application son propre nom de domaine (proxilien.fr…)

Sans consommer de place de multisite (l'offre Perso en compte 15) :

1. Dans `data/apps-sources.json`, ajouter `"domains": ["mondomaine.fr", "mondomaine.eu"]`
   à l'application : le `.htaccess` du hub aiguille ces domaines (et leur `www.`)
   vers `apps/<clé>/`.
2. Chez OVH : enregistrements `A`/`AAAA` de `@` et `www` vers l'hébergement, puis
   multisite → rattacher le domaine et `www.` au **même dossier que alphabette.fr**
   (`alphabette`), SSL activé.

## Faire d'un domaine une simple redirection (proxilien.eu → proxilien.fr)

Dans `data/apps-sources.json`, sur l'application : `"redirects": ["mondomaine.eu"]`.
Le `.htaccess` du hub renvoie alors ce domaine (et son `www.`) en 301 vers le premier
domaine de `"domains"`. Pour qu'il n'occupe plus de site sur l'hébergement, poser la
redirection directement chez OVH (Noms de domaine → le domaine → « Redirection »), puis
le retirer du multisite.
