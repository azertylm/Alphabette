import { GLOSSARY_ITEMS } from '../data/glossary';
import { octet } from '../utils/octet';

const TERMES = GLOSSARY_ITEMS.map((g) => ({ g, mot: g.terme.split(/ [(/]/)[0].trim() })).sort(
  (a, b) => b.mot.length - a.mot.length,
);
const echappe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const MOTIF = new RegExp(`(?<![\\p{L}\\p{N}])(${TERMES.map((t) => echappe(t.mot)).join('|')})(?![\\p{L}\\p{N}])`, 'giu');

/** Texte dont les mots du glossaire se touchent pour les lire « En clair ». */
export function TexteClair({ texte }: { texte: string }) {
  const vus = new Set<string>();
  return (
    <>
      {texte.split(MOTIF).map((morceau, i) => {
        const terme = i % 2 ? TERMES.find((t) => t.mot.toLowerCase() === morceau.toLowerCase()) : undefined;
        if (!terme || vus.has(terme.g.id)) return morceau;
        vus.add(terme.g.id);
        const ouvrir = () =>
          octet({ type: 'explain', term: terme.g.terme, plainText: `${terme.g.enUnePhrase} ${terme.g.pourquoiSurveille}` });
        return (
          <span
            key={i}
            role="button"
            tabIndex={0}
            data-terme-clair={terme.g.id}
            onClick={ouvrir}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                ouvrir();
              }
            }}
            className="underline decoration-dotted underline-offset-4 cursor-help"
          >
            {morceau}
          </span>
        );
      })}
    </>
  );
}
