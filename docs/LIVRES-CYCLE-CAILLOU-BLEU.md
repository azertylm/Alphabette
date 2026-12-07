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
