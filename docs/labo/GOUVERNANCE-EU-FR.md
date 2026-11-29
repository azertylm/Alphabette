# Gouvernance alphabette.eu (Atelier) ↔ alphabette.fr (Vitrine)

Source unique de la configuration : `data/labo/gouvernance.json`. Calcul : `scripts/labo/gouvernance.mjs`. Affichage : cartes de `alphabette.eu`
(« Où en est cette application ? »), données publiées dans `alphabette.eu/api/labo/statuts.json` (recalculées à chaque publication).

## Cycle de vie visible
| Statut | Sens | Condition |
|---|---|---|
| 🌱 Incubation | L'appli est accueillie et suivie par les agents. | Par défaut, ou si un critère de stabilité/accessibilité n'est pas rempli. |
| 🧪 Test communautaire | Stable et accessible : la communauté peut juger. | Stabilité ✓ et WCAG AAA ✓. |
| ✅ Validée | Les 3 critères sont remplis. | + **10 avis positifs vérifiés, ratio ≥ 75 %** (hors signalement de sécurité en cours). |

## Les 3 critères (mesurés, jamais déclarés)
1. **Stabilité** : aucune erreur JavaScript au contrôle de nuit, aucun bug critique récent (un incident d'API tierce n'en est pas un).
2. **WCAG AAA** : contraste 7:1 sur ≥ 95 % des textes, images / boutons / champs nommés, focus visible (Atelier qualité, `mesures.accessibilite`). Mesure absente = non conforme.
3. **Retours positifs** : avis réels et vérifiés (les avis rejetés et ceux de l'Agent Chaos ne comptent jamais).

## Règle d'architecture impérative
**Seules les applications du propriétaire, validées, vont sur alphabette.fr.** Une application de créateur tiers reste sur alphabette.eu,
accompagnée par les agents, avec son auteur nommé et le badge « 🤝 Application de créateur ». Elle peut être « Validée » (reconnaissance de qualité) sans jamais passer sur `.fr`.
Verrous (défense en profondeur) :
- `serveur/php/createurs/` : promotion `.fr` réservée aux e-mails de `ALPHABETTE_PROPRIETAIRE_EMAILS` (défaut : e-mail administrateur) ;
- `scripts/labo/graduation.mjs preparer` : refus (code 6) pour une appli de tiers, même avec `--forcer-sur-ordre-de-valentin` ;
- CI `gardien-transfert.yml` : `gouvernance.mjs verifier-transfert` bloque toute entrée de tiers sur `.fr` et toute nouvelle entrée non « validée » ;
- build `scripts/build-static.mjs` : échoue si une appli de tiers est marquée `vitrine` / `certifie`.
Le transfert garde ses conditions plus strictes (`transfert_fr` : note ≥ 4,5 et ≥ 20 avis) en plus du seuil de 10 avis positifs à 75 %.

## Commandes
`node scripts/labo/gouvernance.mjs statuts` · `verifier-transfert origin/main` · `expliquer <id_appli>` — tests : `bun run test:gouvernance` (20).
