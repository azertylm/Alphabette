# Le Cycle du Caillou Bleu — Tome 4 (livre, fiche, atelier lecteur)

Pages statiques (aucun cookie, aucune requête tierce), servies sur alphabette.fr **et** alphabette.eu :

| Adresse | Fichier |
|---|---|
| `/le-cycle-du-caillou-bleu/` | `public/le-cycle-du-caillou-bleu/index.html` (index du Cycle) |
| `/le-cycle-du-caillou-bleu/tome-4/` | fiche + téléchargements (adresse imprimée sur le QR code du livre) |
| `/le-cycle-du-caillou-bleu/tome-4/atelier/` | atelier lecteur (alphabette.eu ; alphabette.fr redirige vers .eu) |

Barre : `alphabette-barre.js` avec **un seul** hexadécimal, `data-accent` ; `cycle.js` le copie dans `--accent` et suit `data-ab-theme` (MutationObserver) pour le mode nuit. BIG = zoom de la barre.

## Reconstruire les éditions (HTML autonome, PDF A5/A4, ePub 3, QR PNG, couverture)
`python3 -I scripts/livres/tome4/construire.py` (outils : google-chrome, pandoc, `pip install segno opencv-python-headless pypdf pillow epubcheck`).
Le texte vient de `scripts/livres/tome4/tome4.json` (produit par `nettoyer.py` depuis l'export HTML du Google Doc). Le QR est régénéré en PNG et relu avant écriture ; « Valentin Richaud » est toujours insécable.

## Atelier lecteur
Brouillons dans IndexedDB (repli localStorage), export .txt/.md/.json, import .json, contact contact@alphabette.fr. Rien n'est envoyé automatiquement ; aucun faux avis ni consensus affiché.

## Tomes 1 à 3
Éditions faites à partir des HTML d'auteur : `python3 -I scripts/livres/tomes123/construire.py` puis `python3 -I scripts/livres/tomes123/fiches.py` (sources dans `scripts/livres/tomes123/sources/`). Pages : `/le-cycle-du-caillou-bleu/tome-1/`, `tome-2/`, `tome-3/`. Contact public : contact@alphabette.fr uniquement.

## Tomes 5 et suivants (atelier lecteur commun)
- Tome 5 : `public/le-cycle-du-caillou-bleu/tome-5/` (fiche, HTML autonome, PDF A5/A4, ePub, Word, couverture, QR) et `tome-5/atelier/`.
- Les règles d'adresse de `scripts/build-static.mjs` couvrent déjà `tome-5` à `tome-99` (fiche, et atelier sur .eu / redirection .fr → .eu) : rien à ajouter pour un nouveau tome.
- **Ajouter l'atelier d'un nouveau tome N** : (1) ajouter l'entrée `'N'` dans `public/le-cycle-du-caillou-bleu/atelier/config.js` (titre, introduction, portes avec résumé, pistes et chapitres : uniquement ce qui est écrit dans le livre) ; (2) copier `tome-5/atelier/index.html` en `tome-N/atelier/index.html` et changer `data-tome="N"`, le titre, `data-cle`, `data-nom`, les liens ; (3) créer la fiche `tome-N/index.html` sur le modèle de `tome-5/index.html` ; (4) ajouter le tome à `scripts/labo/referencement-fr.mjs`.
- Scripts communs : `atelier/config.js`, `atelier/aide.js`, `atelier/atelier.js` (versionnés par `?v=`). Les brouillons de chaque tome sont séparés (champ `tome`) dans la même base locale ; les anciens brouillons sans `tome` appartiennent au Tome 4.
- Parcours (10/12/2026) : porte → écriture → « Créer mon livre », qui dépose le brouillon dans `localStorage` (`ab_vers_atelier_livre`) puis ouvre `/apps/atelierlivre/` (`src/utils/saga.ts` du dépôt Atelier-livre). Même origine alphabette.eu obligatoire. Accueil .eu : présentation discrète en haut, bloc des livres à la fin (`src/components/LivresUne.tsx`). Couleurs : toujours la palette du site (parchemin et sanguine, `src/codex.css`), jamais de bleu (demande de Valentin, 10/12/2026).
- **Aide à l'écriture (100 % locale, aucun envoi, aucune IA intégrée)** : relecture d'un chapitre (phrases longues, répétitions proches, mots creux, adverbes, débuts de phrases, dialogue), coups de pouce, plan en 4 temps, carnet (personnages, lieux, règles du monde), objectif de mots, sprint chronométré, et trois « demandes prêtes à copier » que le lecteur colle lui-même dans l'IA de son choix.

## Versions audio (alphabette.eu seulement)
- MP3 (mono, 64 kbit/s, voix de synthèse) sur la branche `audio-caillou-bleu`, dossier `audio/cycle-du-caillou-bleu/tome-N/chapitre-K.mp3` ; jamais dans `main`. `deploy-ovh.yml` les récupère avant la construction, ils sont servis sur `alphabette.eu/audio/cycle-du-caillou-bleu/…`.
- Titres, durées et poids : `data/audio-caillou-bleu.json`. `scripts/labo/ecoute-caillou.mjs` n'affiche « Écouter ce tome » que si tous les fichiers du tome sont présents au bon poids. `"en_attente": true` garde un tome hors ligne, `"note"` affiche une précision.
- Lecteur : `labo/ecoute/ecoute.js` et `ecoute.css`. À la fin d'un chapitre, le suivant est proposé, jamais lancé tout seul. Test : `python3 tests/ecoute-caillou/test_ecoute.py` après `bun run build:static`.
- Tome 4 (18/12/2026) : l'audio reçu lit environ 1 250 mots par chapitre, un texte absent des deux versions publiées (longue et condensée). En attente de la décision de Valentin.
- alphabette.fr : rien n'est ajouté sans son accord.
