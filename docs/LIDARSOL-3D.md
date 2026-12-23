# LIDARSOL : la version 3D de l'écosystème

Demande de Valentin du 23/12/2026 : une copie d'Alphabette sur **lidarsol.eu** et **lidarsol.fr**, futuriste et tout en 3D.

- **Rien n'est recopié** : `scripts/lidarsol.mjs` (dernière étape de `bun run build:static`) lit le registre du Laboratoire et pose un « habit » sur le HTML déjà construit. Corriger une appli la corrige aussi sur LIDARSOL.
- `lidarsol/monde/` : l'accueil. Une ville posée sur la mer, une île par quartier, en WebGL 2 sans bibliothèque (`monde.js` : ombres, reflets, eau, ciel). Quartiers dans `quartiers.mjs`, textes dans `page.mjs`, plan de la ville dans `plan.mjs`. **Pas de nuage de points** (demande de Valentin du 23/12/2026) : des volumes pleins et éclairés.
- `lidarsol/habit/` : décor, volumes et couleurs posés sur chaque page (`habit.js` recalcule les couleurs et garde des contrastes lisibles, jour et nuit). `matiere.js` : lumière partagée par l'accueil et les pages.
- `lidarsol/modeles/` : `formes.mjs` (un objet 3D par application), `villes.mjs` (les îles), `four.mjs` (calcule l'ombre douce de chaque sommet).
- `lidarsol/cuits/*.bin` : les modèles prêts à l'emploi, gardés dans le dépôt. Après toute modification d'un modèle : `node lidarsol/modeles/cuire.mjs <clé…>` (sans clé : tout, quelques minutes). La publication ne fait que les copier.
- `lidarsol/rendus/` : portraits des objets (`OUTILS=<dossier avec playwright et sharp> node lidarsol/rendus/photographier.mjs <slug>`).
- **lidarsol.fr et lidarsol.eu** montrent la même chose : toutes les applis, dans la version à jour du Laboratoire (pas les versions figées d'alphabette.fr).
- Communauté, paiements, administration, pages légales longues : redirection vers alphabette.eu (une seule base, un seul endroit).
- Référencement : les pages d'applis gardent leur adresse canonique alphabette ; seul l'accueil LIDARSOL est propre au site.
- OVH : `lidarsol.fr`, `www.lidarsol.fr`, `lidarsol.eu`, `www.lidarsol.eu` rattachés au dossier `alphabette` (A 146.59.209.152, AAAA 2001:41d0:301::31).

## Nouvelle application
Elle apparaît toute seule dans « Les arrivées » avec une balise générique. Pour lui donner sa place et son objet :
1. ajouter son slug dans un quartier (`lidarsol/monde/quartiers.mjs`) ;
   si l'île passe ainsi à 6 ou 9 applis, elle s'agrandit : relancer `node lidarsol/modeles/cuire.mjs ile0 ile1 ile2 ile3 ile4 ile5 ile6` ;
2. dessiner son objet dans `lidarsol/modeles/formes.mjs` (même clé que le slug) ;
3. le cuire, puis le photographier (deux commandes ci-dessus).

Un nouveau quartier utilise l'île neutre `ile7` ; pour lui donner la sienne, compléter `ILES` dans `villes.mjs`.

L'ancien projet Lidarsol (SaaS solaire) reste en pause : son code n'est pas concerné.
