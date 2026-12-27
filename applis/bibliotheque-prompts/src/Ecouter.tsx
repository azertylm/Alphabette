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

export default function Ecouter({ id, texte, nom, langue = 'fr' }: { id: string; texte: string; nom: string; langue?: 'fr' | 'en' }) {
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
    <button type="button" className={`bouton${actif ? ' actif' : ''}`} aria-pressed={actif} onClick={() => lecteur()?.basculer(texte, id, { langue })}>
      {etat === 'preparation' ? <LoaderCircle className="tourne" aria-hidden /> : actif ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />}
      {etat === 'preparation' ? 'Préparation…' : actif ? 'Arrêter' : nom}
    </button>
  );
}
