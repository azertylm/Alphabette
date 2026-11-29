# Le Passeport Alphabette — réglages, clé d'IA et synchronisation chiffrée de bout en bout

Un seul profil léger pour **alphabette.fr, alphabette.eu et toutes les applis** : thème (jour / nuit Onyx), taille du texte,
contraste, dictée vocale, vitesse de lecture, et clé d'IA (BYOK, ex. Mistral) saisie **une fois**.
Page : `alphabette.eu/passeport/` · script commun : `/assets/alphabette-passeport.js` (`window.ABPasseport`) · barre : `alphabette-barre.js`.

## Fonctionnement en 4 lignes
1. **Local d'abord** : tout marche sans Passeport, dans le navigateur (`localStorage`). Rien ne part sans action volontaire.
2. **Option « Synchroniser »** : l'appareil tire un **code Passeport** au hasard (140 bits). Ce code ne quitte jamais l'appareil.
3. Du code, on dérive (HKDF-SHA256) trois choses distinctes : l'**identifiant du coffre**, un **jeton d'accès**, la **clé de chiffrement AES-GCM-256** (non extractable).
4. Le serveur ne reçoit qu'un **blob chiffré opaque**. Un autre appareil saisit le même code, retrouve le coffre, déchiffre.

## Choix de sécurité (zero-knowledge)
| Choix | Pourquoi |
|---|---|
| Web Crypto uniquement, aucune bibliothèque | Moins de surface d'attaque, pas de dépendance à auditer. |
| Code de 140 bits tiré sur l'appareil (échantillonnage par rejet, alphabet de 32 caractères sans ambiguïté) | Pas de biais statistique, indevinable ; pas de mot de passe humain faible à « casser ». |
| HKDF-SHA256 avec 3 étiquettes (`id`, `acces`, `chiffrement`) | Connaître l'identifiant ou le jeton ne donne rien sur la clé : le serveur ne peut pas déchiffrer. |
| AES-GCM-256, IV aléatoire par écriture, **AAD = identifiant du coffre** | Chiffrement authentifié : un blob modifié ou recopié dans un autre coffre est refusé. |
| Serveur : seulement `SHA-256(jeton)` + blob chiffré + version + dates | Aucune clé d'IA, aucun réglage, aucune adresse e-mail en clair. Un vol de base ne livre rien d'utilisable. |
| Aucun compte, aucun e-mail, aucune adresse IP stockée ; limite de débit via empreinte HMAC du visiteur | Rien d'identifiant. Pas de compte = pas de fichier de comptes à dérober. |
| Fusion champ par champ (le plus récent gagne) + concurrence optimiste (`si_version`, 409, 3 reprises) | Deux appareils qui écrivent en même temps ne s'écrasent pas. |
| Retrait d'une clé = **tombstone** (`ia: []` explicite) | Une clé supprimée sur un appareil ne ressuscite pas depuis un autre ; un appareil vide n'efface jamais celle des autres. |
| `rejoindreCoffre` ne crée **jamais** de coffre | Un code erroné ne crée pas de coffre fantôme. |
| Purge des coffres inactifs, taille maximale, entêtes `no-store` | Minimisation des données. |
| Clé d'IA : lue localement par chaque appli, **jamais envoyée à alphabette** ; l'appel part directement du navigateur vers le fournisseur | Cohérent avec l'hébergement statique (OVH Perso) : pas de relais, pas de journal serveur. |

**Limite assumée et dite à l'utilisateur** : si le code est perdu, personne (Alphabette comprise) ne peut récupérer le coffre. Il peut être
copié ou téléchargé depuis la page. Quiconque possède le code possède le coffre : il faut le noter en lieu sûr.

## Fichiers
- `packages/shell/src/coffre.ts` (cœur crypto), `coffre-demarrage.ts` (démarrage, contraste élevé, état), `coffre-navigateur.ts` → `public/assets/alphabette-passeport.js`
- `serveur/php/coffre.php` (service zero-knowledge, PHP + fichiers verrouillés dans `data/private/`)
- `labo/pages/passeport.html` (interface), `tests/passeport/test_passeport.mjs` (20 tests : `bun run test:passeport`)

## Tester sur mobile et PC
Voir la procédure complète dans `docs/labo/PIPELINE-RETOURS.md` §« Procédure de test du cycle complet » (partie A).
