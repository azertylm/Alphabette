/**
 * Point d'entrée du bundle navigateur (public/assets/alphabette-avis.js) : le tiroir « Donner mon avis en 10 secondes »
 * pour les pages HTML simples (la barre alphabette-barre.js le charge au premier clic sur « 💬 Avis »).
 *   window.alphabetteAvis.ouvrir({ appId, nom, chemin })   ou   window.dispatchEvent(new CustomEvent('alphabette:avis', { detail }))
 */
import { installerTiroirAvis, ouvrirTiroirAvis, type CibleAvis } from './tiroirAvis';

declare global {
  interface Window { alphabetteAvis?: { ouvrir: (cible: CibleAvis) => void } }
}
window.alphabetteAvis = { ouvrir: ouvrirTiroirAvis };
installerTiroirAvis();
