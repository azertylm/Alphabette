# Programme Créateurs — portail /proposer/

Page unique `labo/pages/proposer.html`, publiée sur **alphabette.eu/proposer/** et **alphabette.fr/proposer/** (charte, textes et API adaptés au domaine ; `/embarquement/` et `/soumettre/` restent sur .eu).

## Parcours
Deux onglets : **J'ai déjà une application** (URL https, test d'intégration dans un cadre, formule *référencement simple gratuit* ou *hébergement + IA 20 €/an*) et **Créez et hébergez mon application pour moi** (idée dictée à la voix, forfait 20 €/an). Commun : aperçu de la carte, icône, couleur d'identité (alimente la double barre), IA (sans / gratuite / BYOK), identité, charte à 3 cases.

## Où changer quoi
| Besoin | Endroit |
|---|---|
| **Lien de règlement des 20 €/an** (don aujourd'hui, Stripe Checkout demain) | `data/programme-createurs.json` → `CREATOR_DONATION_URL` (ou variable d'environnement serveur `CREATOR_DONATION_URL`, prioritaire) |
| Prix, durée (365 j), délai de grâce (14 j), alertes J-30 / J-7 | même fichier, bloc `hebergement` |
| Confirmer un règlement | `POST programme.php {action:"activer", id}` + en-tête `X-Programme-Secret` = variable `PROGRAMME_ACTIVATION_SECRET` (prévu pour un webhook Stripe) |
| Contrôles d'entrée, liste de traceurs | `serveur/php/createurs/_programme.php` (agent : `.claude/agents/verificateur-entree.md`) |
| Seuil de passage .eu → .fr | `data/labo/gouvernance.json` → `criteres.communaute.seuil_adaptatif` **et** constantes `SEUIL_*` de `_programme.php` (un test vérifie qu'elles concordent) |

## Données (`serveur/php/createurs/`, SQLite `programme`)
`planType` (`external_free` | `hosted_creator_20`), `paymentStatus` (`pending_donation` | `active` | `expired`), `activatedAt`, `expiresAt` (= activatedAt + 365 jours ; avant règlement : fin du délai de grâce), `accent`, `emoji`, `iaMode`.

## Expiration (non destructive)
`expiration.php` (CLI, à planifier chaque jour sur OVH : `php expiration.php`) et un contrôle paresseux depuis le catalogue (1×/h) :
- **J-30 et J-7** : e-mail d'alerte, une seule fois chacun ;
- **échéance dépassée** (ou grâce sans règlement) : `paymentStatus = expired`, l'appli passe au statut `expired` → retirée de l'affichage public, agents IA en pause. Fichiers, avis, compte intacts ;
- **renouvellement** : l'appli revient à son statut d'avant ; renouveler avant l'échéance ajoute 365 jours à la fin de l'année en cours.

## Passage .eu → .fr (adaptatif, automatique, aussi pour les créateurs tiers)
Avis positifs minimum = `max(10, min(50, ⌈10 × √(participants ÷ 100)⌉))`, ratio positif ≥ 75 % (inchangé).
Participants = personnes distinctes ayant donné un avis vérifié ces 90 derniers jours. 100 → 10 · 400 → 20 · 900 → 30 · 2 500+ → 50. Paramètres : base, participants_reference, exposant, plafond, fenetre_jours.
Les applications de créateurs tiers validées passent sur .fr sans « oui » manuel de Valentin ; le Gardien, la Sentinelle et l'audit réseau restent des garde-fous.

## Périmètre des agents IA
Modification de code autorisée uniquement sur : les applications d'Alphabette et les applications **hébergées par Alphabette** dont le créateur a rejoint le Programme (`hosted_creator_20`, actif). **Jamais** sur une application externe en référencement simple.
