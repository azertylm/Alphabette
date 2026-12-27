# Action humaine requise

## Fusion
La branche n'est pas encore sur GitHub : l'envoi a été refusé par le contrôle de sécurité de Claude Code. Après relecture, l'envoyer soi-même depuis ce dossier :
`git push https://github.com/azertylm/Alphabette.git durcissement-2026-12-05`
Puis ouvrir la demande de fusion : https://github.com/azertylm/Alphabette/compare/main...durcissement-2026-12-05
La CI (avec PHP et Python) s'exécutera. Fusionner publie sur OVH : ne le faire que si elle est verte. Les points BLOCKED ci-dessous restent à accepter.

## Informations et décisions
| Fichier | Ligne | À fournir ou décider |
|---|---|---|
| src/legal/contenu.tsx | 205 | Médiateur de la consommation (avant toute vente) |
| src/legal/contenu.tsx | bloc éditeur | Faire confirmer par un professionnel : adresse à afficher sans société, cadre des dons |
| scripts/build-static.mjs | en-têtes | HSTS vaut pour tous les sous-domaines pendant 1 an : vérifier que chacun a un certificat HTTPS |

## BLOCKED
- Poids < 1 Mo : script principal d'environ 255 Ko compressé, bannière 89 Ko, couvertures et poses d'Octet. Il faut découper le script et différer des images.
- Octet : la bulle de bienvenue recouvre encore parfois une tuile à 375 px (1 passe sur 2). Piste : ne pas l'ouvrir seule (règle « pas de pop-up au démarrage »). Octet touche aussi parfois un bouton en passant (.fr 360 px).
- `confiance.json` : généré après le premier PASS complet (27/12/2026).

## Après mise en ligne
```
curl -I https://alphabette.fr/
curl -I https://alphabette.eu/page-qui-nexiste-pas
curl -I https://alphabette.fr/mentions-legales.html
```
Attendu : en-têtes présents, 404, 301. Essayer aussi quelques applications (connexion Google, clés IA, vidéos).
