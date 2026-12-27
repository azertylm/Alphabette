# Alphabette — principes du produit

Pour décider quand aucune règle précise ne s'applique. Règles détaillées : `CLAUDE.md`, `AGENTS.md`, `RULES_AND_MEMORY.md`.
En cas de contradiction, l'ordre de Valentin le plus récent l'emporte ; dans le doute, choisir l'option la plus prudente pour alphabette.fr.

## À quoi sert Alphabette
Rendre la vie des gens meilleure avec des applications simples, honnêtes et sans publicité, y compris pour les personnes âgées
ou peu à l'aise avec le numérique.

## Les sites
| Site | Rôle |
|---|---|
| alphabette.eu | Le Laboratoire : on essaie, on recueille les avis, on améliore |
| alphabette.fr | La Vitrine : applis validées et figées ; un transfert se fait sur ordre de Valentin (`/promouvoir`) |
| lidarsol.fr et lidarsol.eu | Les applis du Laboratoire, habillées en 3D (`docs/LIDARSOL-3D.md`) |

## Comment choisir
1. **Utile avant spectaculaire** : une amélioration doit aider quelqu'un à finir ce qu'il est venu faire.
2. **Honnête** : aucun faux avis, vote, chiffre, paiement ou message. Une fonction absente ne s'annonce pas.
3. **Sûr** : numéros d'urgence, santé, argent et droit se vérifient à la source officielle, avec leur date.
4. **Simple** : on arrive directement sur l'essentiel ; le plus petit changement qui règle le problème.
5. **Libre de refuser** : rien de pré-coché, aucune urgence artificielle, refuser reste aussi visible qu'accepter.

## Prix
Une seule source : `packages/shell/src/pricing.ts` et `offres.ts`. Ne jamais recopier un prix ailleurs dans le code.

## Terminé, cela veut dire
Contrôlé avec le skill `verify`, fusionné, publié, puis regardé en ligne. Ce qui n'a pas pu être vérifié est dit.
