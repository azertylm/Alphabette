import { LoaderCircle, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState } from 'react';

interface Audio {
  basculer(texte: string, id: string, options?: { langue?: 'fr' | 'en' }): boolean;
  abonner(f: () => void): () => void;
  lireEtat(): { etat: 'repos' | 'preparation' | 'lecture'; proprietaire: string | null };
  stop(): void;
}
/** Lecteur officiel d'Alphabette (voix « Kore », repli voix de l'appareil géré par lui), chargé par la barre commune. */
export const lecteur = () => (window as unknown as { alphabetteAudio?: Audio }).alphabetteAudio;

/** Texte de la page dans l'ordre, un point entre chaque bloc. Les blocs marqués data-muet ne sont pas lus. */
export function textePage(): string {
  const blocs = [...document.querySelectorAll<HTMLElement>('#page :is(h1,h2,h3,p,li,dt,dd,figcaption)')]
    .filter((e) => !e.closest('[data-muet]') && !e.querySelector('h1,h2,h3,p,li,dt,dd'));
  return blocs.map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean).map((t) => (/[.!?:…]$/.test(t) ? t : `${t}.`)).join(' ');
}

export default function Ecouter({ id, court }: { id: string; court?: boolean }) {
  const [pret, setPret] = useState(!!lecteur());
  const [etat, setEtat] = useState('repos');
  useEffect(() => {
    if (pret) return;
    const t = setInterval(() => { if (lecteur()) { setPret(true); clearInterval(t); } }, 400);
    return () => clearInterval(t);
  }, [pret]);
  useEffect(() => {
    const a = lecteur();
    if (!a) return;
    const lire = () => { const e = a.lireEtat(); setEtat(e.proprietaire === id ? e.etat : 'repos'); };
    lire();
    return a.abonner(lire);
  }, [pret, id]);
  if (!pret) return null;
  const actif = etat !== 'repos';
  return (
    <button type="button" className={`bouton ecouter${actif ? ' plein' : ''}`} aria-pressed={actif} onClick={() => lecteur()?.basculer(textePage(), id)}>
      {etat === 'preparation' ? <LoaderCircle className="tourne" aria-hidden /> : actif ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />}
      {etat === 'preparation' ? 'Préparation…' : actif ? 'Arrêter' : court ? 'Écouter' : 'Écouter cette page'}
    </button>
  );
}
