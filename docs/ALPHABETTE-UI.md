# Alphabette UI — le socle d'interface (WCAG AAA)

Un seul socle pour toutes les applications d'Alphabette et pour les créateurs d'alphabette.eu : composants lisibles,
zones tactiles généreuses, mode clair vibrant et mode sombre « Onyx », dictée vocale et lecture à voix haute.

## Où est le code
| Fichier | Rôle |
|---|---|
| `packages/shell/src/ui/tokens.css` | Jetons de couleur, de taille, de forme. 3 chartes (neutre, `fr`, `eu`) × 2 modes (clair, Onyx). |
| `packages/shell/src/ui/ui.css` | Composants : `.abui-btn`, `.abui-saisie`, `.abui-champ`, `.abui-carte`, `.abui-modale`, focus, mouvement réduit. |
| `packages/shell/src/ui/composants.tsx` | React : `Bouton`, `ChampTexte`, `ChampZone`, `CaseACocher`, `Carte`, `Modale`, `BoutonDicter`, `ChampDicte`, `BoutonLire`. |
| `packages/shell/src/ui/chartes.ts` | `appliquerCharte('fr' \| 'eu' \| 'neutre' \| charte de créateur)`, `validerCharte`. |
| `packages/shell/src/ui/theme.ts` | `basculerMode()`, `definirMode('clair' \| 'onyx')` : fondu doux, mémorisé avec les préférences et le Passeport. |
| `packages/shell/src/ui/contraste.ts` | Calcul de contraste WCAG, utilisé par les tests et par les chartes de créateurs. |
| `public/assets/alphabette-ui.js` + `.css` | Version sans React (générée par `bun run build:ui`). |

## Dans une application React (dépôt du hub ou application qui dépend de `@alphabette/shell`)
```tsx
import { Bouton, ChampDicte, Modale, appliquerCharte, basculerMode } from '@alphabette/shell/ui';
import '@alphabette/shell/ui.css';
appliquerCharte('fr');            // ou 'eu' : couleurs, police et double barre suivent
```

## Dans une page HTML (créateurs, sans installation)
```html
<link rel="stylesheet" href="https://alphabette.fr/assets/alphabette-ui.css">
<script src="https://alphabette.fr/assets/alphabette-ui.js" data-charte="eu" defer></script>

<button class="abui-btn" data-abui-mode>Clair / Onyx</button>
<label class="abui-champ__label" for="idee">Votre idée</label>
<input id="idee" class="abui-saisie">
<button class="abui-btn abui-micro" data-abui-dicter="#idee" aria-label="Dicter" aria-pressed="false">🎙</button>
<button class="abui-btn" data-ab-ecouter-cible="#texte">Écouter</button>
```

## Charte d'un créateur
`window.AlphabetteUI.appliquerCharte({ nom, police?, jour: {…}, onyx: {…} })` : chaque couleur est contrôlée.
Texte ≥ 7:1, bordures et anneau de focus ≥ 3:1, dans les deux modes. Sinon `ErreurCharte` liste les paires à corriger
(`validerCharte(charte)` permet de les voir sans rien appliquer). Les valeurs sont des couleurs `#rrggbb` ; aucun CSS libre.

## Règles
- Une cible tactile fait au moins 48 px (56 px en « grand », 64 px en « très grand », 60 px en Mode simple).
- Un champ a toujours une étiquette visible ; une erreur est écrite en toutes lettres, jamais seulement en rouge.
- La voix est unique (`alphabetteAudio`, voix Kore) : jamais d'appel direct à `speechSynthesis`.
- Tester : `bun run test:ui`.
