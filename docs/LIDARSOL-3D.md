# LIDARSOL : la version 3D de l'écosystème

Demande de Valentin du 23/12/2026 : une copie d'Alphabette sur **lidarsol.eu** et **lidarsol.fr**, futuriste et tout en 3D.

- **Rien n'est recopié** : `scripts/lidarsol.mjs` (dernière étape de `bun run build:static`) lit le registre du Laboratoire et pose un « habit » sur le HTML déjà construit. Corriger une appli la corrige aussi sur LIDARSOL.
- `lidarsol/monde/` : l'accueil (WebGL 2 sans bibliothèque, quartiers dans `quartiers.mjs`, textes dans `page.mjs`).
- `lidarsol/habit/` : décor, volumes et couleurs posés sur chaque page (`habit.js` recalcule les couleurs et garde des contrastes lisibles, jour et nuit).
- `lidarsol/modeles/formes.mjs` : un objet 3D par application. `lidarsol/rendus/` : leurs portraits (`OUTILS=<dossier avec playwright et sharp> node lidarsol/rendus/photographier.mjs <slug>`).
- **lidarsol.fr et lidarsol.eu** montrent la même chose : toutes les applis, dans la version à jour du Laboratoire (pas les versions figées d'alphabette.fr).
- Communauté, paiements, administration, pages légales longues : redirection vers alphabette.eu (une seule base, un seul endroit).
- Référencement : les pages d'applis gardent leur adresse canonique alphabette ; seul l'accueil LIDARSOL est propre au site.
- OVH : `lidarsol.fr`, `www.lidarsol.fr`, `lidarsol.eu`, `www.lidarsol.eu` rattachés au dossier `alphabette` (A 146.59.209.152, AAAA 2001:41d0:301::31).

## Nouvelle application
Elle apparaît toute seule dans « Les arrivées » avec une balise générique. Pour lui donner sa place et son objet :
1. ajouter son slug dans un quartier (`lidarsol/monde/quartiers.mjs`) ;
2. dessiner son objet dans `lidarsol/modeles/formes.mjs` (même clé que le slug) ;
3. photographier l'objet (commande ci-dessus).

L'ancien projet Lidarsol (SaaS solaire) reste en pause : son code n'est pas concerné.
