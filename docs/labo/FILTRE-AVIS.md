# Filtre qualité des avis (avant les vagues du mercredi et du dimanche)

Script : `scripts/labo/filtre-avis.mjs` — test : `bun run test:filtre`. Déterministe, sans IA ni réseau, ne modifie jamais un avis.

```
node scripts/labo/filtre-avis.mjs /tmp/feedbacks.json --sortie data/labo/filtre.json
```

| Sortie | Contenu |
|---|---|
| `gardes` | vrais avis humains exploitables, classés : 1 bug bloquant, 2 lisibilité / mobile, 3 idée simple (tiroir), 4 autre, 5 incident d'API tierce |
| `rejetes` | vide, bruit, publicité / liens, insulte gratuite, doublon (avec la raison) |
| `tiers` | avis visant une application de créateur tiers : jamais traités, seulement signalés au bilan du lundi |

Côté visiteur (`src/labo/LaboAvis.tsx`) : trois boutons rapides, dictée vocale (`BoutonMicro`), champ piège invisible, délai humain minimal de 2 secondes (rejet silencieux), 3 avis par heure et par appareil (`localStorage`). Le serveur (`labo/serveur/feedback.php`) garde sa propre limite quotidienne.
Le tri fin (niveau 1 / 2, doublons avec les tickets ouverts) reste celui de `scripts/labo/retours.mjs` : ce filtre passe AVANT.
