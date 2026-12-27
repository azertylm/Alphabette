# replica-skill dans ce dépôt

Source officielle : https://github.com/Jakeschincariol/replica-skill, licence MIT (copiée dans chaque dossier).
Version figée : commit `77c9436fb3d18c3d58169efb8caf4fe906b0dc51` (3 octobre 2026). Copie sans modification dans `.claude/skills/replica-*`.

## Contrôle avant installation (27 décembre 2026, par lecture du code)
- Doublons : aucun. Le dépôt avait deux skills (`kit-lancement-gratuit`, `orchestrateur-alphabette`), sans rapport.
- 11 skills : recon, architect, design, build, backend, test, diff, entrepreneur, brand, launch, deploy.
- Aucun hook, aucun serveur MCP, aucun réglage, aucune installation automatique, rien de payant, aucune clé demandée.
- 6 petits scripts Python (contraste, comparaison d'images, score, avis, marque, fiche de magasin) : bibliothèque standard seulement,
  aucun appel réseau, aucune commande système ; ils lisent et écrivent les fichiers qu'on leur donne.
- Les tests fournis par l'auteur n'ont pas été exécutés.

## Ce qui ne s'applique pas à Alphabette
Les skills proposent par défaut Next.js, Vercel, Supabase, Stripe. Ici : React/Vite statique et PHP léger sur OVH (`CLAUDE.md` l'emporte).

## L'application « Recréer un site »
- Appli : `applis/recreer-un-site/` ; service : `serveur/php/recreer-recon.php` (copié dans `eu/api/` par `scripts/build-static.mjs`).
- Essais : `bun run test:recreer` (service, puis les 11 étapes à 360 px).
- Le service ne renvoie ni texte, ni image, ni code du site étudié : seulement sa structure, ses couleurs, les noms à éviter et des
  empreintes de suites de 6 mots, qui servent à bloquer la livraison si une phrase d'origine réapparaît.
- Changer le site fictif `public/demo/` oblige à refaire `src/demo-carte.json` (carte de secours, hors ligne).
