# Carte du dépôt (5 décembre 2026)

Pour retrouver quoi est où sans tout scanner. Règles du projet : `CLAUDE.md` (ordres permanents), `AGENTS.md`, `RULES_AND_MEMORY.md` (mémoire des agents).

| Dossier / fichier | Rôle |
|---|---|
| `src/`, `index.html`, `vite.config.ts` | Le hub (React) : accueil, `/apps`, `/admin`, Laboratoire (`src/labo/`) |
| `packages/shell/` | Double Barre, zoom BIG, voix unique `alphabetteAudio` — **protégé** |
| `public/` | Fichiers servis tels quels (barre `assets/alphabette-barre.js`, Octet `shared/`, polices) |
| `vitrine/`, `vitrine.ref` (dans `data/apps-sources.json`) | alphabette.fr figée — **protégé** |
| `pages-fr/` | Pages de présentation de la vitrine |
| `labo/` | Pages et cadres alphabette.eu (`createurs/`, `collectif/`, `pages/`, `serveur/`) |
| `serveur/php/`, `labo/serveur/` | Back-end PHP léger pour OVH Perso (zéro Node en production) |
| `server.ts`, `server/` | API du hub (registre, prix des Pass, console `/admin`, prompts IA) : utilisés par `bun run dev` et le build. **À garder.** Pas déployés sur OVH Perso (zéro Node en production) |
| `data/` | Registres (`apps-registry`, `apps-sources`, `apps-communaute`), `data/labo/` = états des agents |
| `scripts/` | Build (`build-static.mjs`) et agents du Labo (`scripts/labo/`) |
| `.claude/agents`, `.claude/commands` | Les agents et commandes (`/cycle-labo`, `/jury-premier-visiteur`, `/filtre-evolution`, `/promouvoir`, `/cafe-lundi`) |
| `docs/` | Documentation ; `docs/labo/` = un fichier par agent ou chantier ; `docs/archives/` = anciens rapports |
| `tests/` | Tests (`tests/labo/`, `tests/atelier/`) |
| `templates/`, `prompts/`, `shared/`, `config/` | Gabarits d'applis, modèles de prompts, socle partagé, réglages |
| `MEMOIRE.md`, `OCTET_STUDIO_LOG.md`, `ACTION_HUMAINE_REQUISE.md` | Notes de travail vivantes (ne pas déplacer : des agents les citent) |

Rangement du 5 déc. 2026 : rapports et fichiers sans aucune référence déplacés dans `docs/archives/` (rien supprimé).
