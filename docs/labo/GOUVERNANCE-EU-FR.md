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

## Règle de publication
**Toute application « validée » peut être transférée et publiée sur alphabette.fr**, qu'elle soit du propriétaire ou d'un créateur indépendant.
Pour une application de créateur : son auteur est toujours nommé et le badge « 🤝 Application de créateur » s'affiche (sur `.eu` comme sur `.fr`).
Garde-fous du transfert :
- `scripts/labo/graduation.mjs preparer` : exige le statut « validée » ; le transfert garde ses conditions plus strictes (`transfert_fr` : note ≥ 4,5 et ≥ 20 avis) ;
- CI `gardien-transfert.yml` : `gouvernance.mjs verifier-transfert` bloque toute NOUVELLE entrée sur `.fr` qui n'est pas « validée » ;
- le programme créateurs (`serveur/php/createurs/`) est inchangé : 10 € pour le créateur, 5 € pour Alphabette.

## Commandes
`node scripts/labo/gouvernance.mjs statuts` · `verifier-transfert origin/main` · `expliquer <id_appli>` — tests : `bun run test:gouvernance` (18).
