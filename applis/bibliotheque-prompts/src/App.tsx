import { ArrowLeft, Banknote, BookOpen, Briefcase, Check, ChevronRight, Clapperboard, Code, Copy, GraduationCap, HeartPulse, House, Image, PenLine, Search, Star, X } from 'lucide-react';
import { type ComponentType, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type Bibliotheque, type Cat, CATEGORIES, charger, chercher, composer, type Contenu, contenu, copier, duJour, ecrireFavoris, type Fiche, gardeExemples, LIGNE_FR, lireFavoris, nomCat, POUR_DEBUTER, reglage } from './donnees';
import Ecouter, { lecteur } from './Ecouter';

const ICONES: Record<Cat, ComponentType<{ 'aria-hidden'?: boolean }>> = { E: PenLine, T: Briefcase, C: Code, I: Image, V: Clapperboard, A: GraduationCap, R: BookOpen, Q: House, S: HeartPulse, F: Banknote };
const PAR_PAGE = 24;
const nombre = (n: number) => n.toLocaleString('fr-FR');

type Page = { p: 'accueil' | 'favoris' | 'aide' | 'apropos' } | { p: 'liste'; cat: Cat | null; q: string } | { p: 'fiche'; i: number };
function lirePage(): Page {
  const [, a = '', b = ''] = location.hash.split('/');
  if (a === 'p' && /^\d+$/.test(b)) return { p: 'fiche', i: Number(b) };
  if (a === 'favoris' || a === 'aide' || a === 'apropos') return { p: a };
  if (a === 'liste') {
    const s = new URLSearchParams(location.hash.split('?')[1] ?? '');
    const c = s.get('c') as Cat | null;
    return { p: 'liste', cat: CATEGORIES.some((x) => x.c === c) ? c : null, q: s.get('q') ?? '' };
  }
  return { p: 'accueil' };
}
const lienListe = (cat: Cat | null, q = '') => {
  const s = new URLSearchParams();
  if (cat) s.set('c', cat);
  if (q) s.set('q', q);
  return `#/liste/?${s}`;
};

export default function App() {
  const [b, setB] = useState<Bibliotheque | null>(null);
  const [erreur, setErreur] = useState(false);
  const [page, setPage] = useState<Page>(lirePage);
  const [favoris, setFavoris] = useState<number[]>(lireFavoris);
  const [annonce, setAnnonce] = useState('');
  const interne = useRef(false);
  const hauteurs = useRef(new Map<string, number>());
  const adresse = useRef(location.hash);

  const demarrer = useCallback(() => { setErreur(false); charger().then(setB).catch(() => setErreur(true)); }, []);
  useEffect(demarrer, [demarrer]);
  useEffect(() => {
    history.scrollRestoration = 'manual';
    const noter = () => hauteurs.current.set(adresse.current, window.scrollY);
    const suivre = () => {
      adresse.current = location.hash;
      interne.current = true;
      lecteur()?.stop();
      setPage(lirePage());
      const y = hauteurs.current.get(location.hash) ?? 0;
      requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, y)));
    };
    window.addEventListener('scroll', noter, { passive: true });
    window.addEventListener('hashchange', suivre);
    return () => { window.removeEventListener('scroll', noter); window.removeEventListener('hashchange', suivre); };
  }, []);

  const basculer = useCallback((i: number) => setFavoris((f) => {
    const deja = f.includes(i);
    const n = deja ? f.filter((x) => x !== i) : [i, ...f];
    setAnnonce(!ecrireFavoris(n) ? 'Cet appareil ne permet pas de garder les favoris.' : deja ? 'Retiré de vos favoris' : 'Ajouté à vos favoris');
    return n;
  }), []);
  useEffect(() => { if (!annonce) return; const t = setTimeout(() => setAnnonce(''), 2500); return () => clearTimeout(t); }, [annonce]);

  const retour = () => { if (interne.current && history.length > 1) history.back(); else location.hash = '#/'; };
  const onglets = [['accueil', '#/', 'Accueil'], ['liste', '#/liste/', 'Chercher'], ['favoris', '#/favoris', 'Favoris'], ['aide', '#/aide', 'Aide']] as const;

  return (
    <>
      <nav className="onglets" aria-label="Pages de la bibliothèque">
        {onglets.map(([p, h, n]) => <a key={p} href={h} aria-current={page.p === p ? 'page' : undefined}>{n}</a>)}
      </nav>
      <main>
        {erreur ? (
          <section className="vide"><h1>La bibliothèque n’a pas pu s’ouvrir</h1><p>Vérifiez votre connexion, puis réessayez.</p><button type="button" className="bouton plein" onClick={demarrer}>Réessayer</button></section>
        ) : page.p === 'aide' ? <Aide />
          : !b ? <p className="attente" role="status">Ouverture de la bibliothèque…</p>
          : page.p === 'accueil' ? <Accueil b={b} favoris={favoris} basculer={basculer} />
          : page.p === 'liste' ? <Liste b={b} cat={page.cat} q={page.q} favoris={favoris} basculer={basculer} />
          : page.p === 'favoris' ? <Favoris b={b} favoris={favoris} basculer={basculer} />
          : page.p === 'apropos' ? <APropos b={b} />
          : page.p === 'fiche' && b.rang.has(page.i) ? <Detail key={page.i} b={b} f={b.prompts[b.rang.get(page.i)!]} favori={favoris.includes(page.i)} basculer={basculer} retour={retour} />
          : <section className="vide"><h1>Ce prompt n’existe pas ou plus</h1><a className="bouton plein" href="#/liste/">Chercher un autre prompt</a></section>}
        <footer className="pied"><a href="#/apropos">À propos et source des prompts</a></footer>
      </main>
      <div className={`annonce${annonce ? ' visible' : ''}`} role="status">{annonce}</div>
    </>
  );
}

type Outils = { favoris: number[]; basculer: (i: number) => void };

function Carte({ f, favori, basculer }: { f: Fiche; favori: boolean; basculer: (i: number) => void }) {
  return (
    <li className="carte">
      <a href={`#/p/${f.i}`}><strong>{f.t}</strong><span>{f.d}</span><small>{nomCat(f.c)}</small></a>
      <button type="button" className="etoile" aria-pressed={favori} aria-label={`${favori ? 'Retirer des' : 'Ajouter aux'} favoris : ${f.t}`} onClick={() => basculer(f.i)}><Star aria-hidden /></button>
    </li>
  );
}
const Cartes = ({ liste, favoris, basculer }: { liste: Fiche[] } & Outils) => (
  <ul className="cartes">{liste.map((f) => <Carte key={f.i} f={f} favori={favoris.includes(f.i)} basculer={basculer} />)}</ul>
);

function Accueil({ b, ...o }: { b: Bibliotheque } & Outils) {
  const [q, setQ] = useState('');
  const jour = duJour(b);
  return (
    <>
      <section className="tete">
        <div>
          <h1>Que voulez‑vous demander à votre IA ?</h1>
          <p>Un prompt, c’est la demande que l’on écrit à une IA. Ici, elles sont déjà écrites : il suffit de les copier.</p>
        </div>
        <img src="./octet/octet-loupe.webp" alt="Octet, la souris d’Alphabette, avec sa loupe" width="130" height="130" />
      </section>
      <form className="recherche" role="search" onSubmit={(e) => { e.preventDefault(); location.hash = lienListe(null, q.trim()); }}>
        <label htmlFor="q">Chercher un prompt</label>
        <div><input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="recette, lettre…" autoComplete="off" /><button type="submit" className="bouton plein"><Search aria-hidden />Chercher</button></div>
      </form>
      <a className="jour" href={`#/p/${jour.i}`}><small>Prompt du jour</small><strong>{jour.t}</strong><span>{jour.d}</span><ChevronRight aria-hidden /></a>
      <h2>Les plus utiles pour débuter</h2>
      <Cartes liste={POUR_DEBUTER.filter((i) => b.rang.has(i)).map((i) => b.prompts[b.rang.get(i)!])} {...o} />
      <h2>Choisir par besoin</h2>
      <ul className="besoins">
        {CATEGORIES.map(({ c, nom, aide }) => { const I = ICONES[c]; return <li key={c}><a href={lienListe(c)}><I aria-hidden /><strong>{nom}</strong><span>{aide}</span><small>{nombre(b.bilan.categories[c])} prompts</small></a></li>; })}
      </ul>
    </>
  );
}

function Liste({ b, cat, q, ...o }: { b: Bibliotheque; cat: Cat | null; q: string } & Outils) {
  const [texte, setTexte] = useState(q);
  const cle = `${cat}|${q}`;
  const [vus, setVus] = useState<{ cle: string; n: number }>(() => { try { const s = JSON.parse(sessionStorage.getItem('bp.vus') ?? 'null'); if (s?.cle === cle) return s; } catch { /* rien */ } return { cle, n: PAR_PAGE }; });
  const n = vus.cle === cle ? vus.n : PAR_PAGE;
  useEffect(() => setTexte((t) => (t.trim() === q ? t : q)), [q]);
  const res = useMemo(() => chercher(b, texte, cat), [b, texte, cat]);
  // L'adresse suit la recherche sans ajouter une page à l'historique à chaque lettre.
  const aller = (c: Cat | null, t: string) => { history.replaceState(null, '', lienListe(c, t.trim())); window.dispatchEvent(new HashChangeEvent('hashchange')); };
  const plus = () => { const v = { cle, n: n + PAR_PAGE }; setVus(v); try { sessionStorage.setItem('bp.vus', JSON.stringify(v)); } catch { /* rien */ } };
  return (
    <>
      <h1>{cat ? nomCat(cat) : 'Chercher un prompt'}</h1>
      <div className="recherche" role="search">
        <label htmlFor="ql">Votre besoin en un ou deux mots</label>
        <div><input id="ql" type="search" value={texte} placeholder="recette, lettre…" autoComplete="off" onChange={(e) => { setTexte(e.target.value); aller(cat, e.target.value); }} />
          {texte && <button type="button" className="bouton" aria-label="Effacer la recherche" onClick={() => { setTexte(''); aller(cat, ''); }}><X aria-hidden /></button>}</div>
      </div>
      <div className="filtres" role="group" aria-label="Filtrer par catégorie">
        <button type="button" aria-pressed={!cat} onClick={() => aller(null, texte)}>Tout</button>
        {CATEGORIES.map(({ c, nom }) => <button type="button" key={c} aria-pressed={cat === c} onClick={() => aller(c, texte)}>{nom}</button>)}
      </div>
      <p className="compte" role="status">{res.length ? `${nombre(res.length)} prompt${res.length > 1 ? 's' : ''}` : ''}</p>
      {res.length ? <Cartes liste={res.slice(0, n)} {...o} /> : (
        <section className="vide"><img src="./octet/octet-fiole.webp" alt="" width="110" height="110" /><p>Aucun prompt trouvé. Essayez un mot plus simple{cat ? ', ou cherchez dans toutes les catégories' : ''}.</p>{cat && <button type="button" className="bouton plein" onClick={() => aller(null, texte)}>Chercher partout</button>}</section>
      )}
      {res.length > n && <button type="button" className="bouton large" onClick={plus}>Voir {Math.min(PAR_PAGE, res.length - n)} prompts de plus</button>}
    </>
  );
}

function Favoris({ b, ...o }: { b: Bibliotheque } & Outils) {
  const liste = o.favoris.filter((i) => b.rang.has(i)).map((i) => b.prompts[b.rang.get(i)!]);
  return (
    <>
      <h1>Mes favoris</h1>
      {liste.length ? <><p>Ils sont gardés sur cet appareil seulement.</p><Cartes liste={liste} {...o} /></> : (
        <section className="vide"><img src="./octet/octet-cle.webp" alt="" width="110" height="110" /><p>Touchez l’étoile d’un prompt pour le retrouver ici.</p><a className="bouton plein" href="#/liste/">Chercher un prompt</a></section>
      )}
    </>
  );
}

function Detail({ b, f, favori, basculer, retour }: { b: Bibliotheque; f: Fiche; favori: boolean; basculer: (i: number) => void; retour: () => void }) {
  const [c, setC] = useState<Contenu | null>(null);
  const [rate, setRate] = useState(false);
  const [valeurs, setValeurs] = useState<string[]>([]);
  const [francais, setFrancais] = useState(!f.x);
  const [tousChamps, setTousChamps] = useState(false);
  const [copie, setCopie] = useState<'' | 'oui' | 'non'>('');
  const zone = useRef<HTMLPreElement>(null);
  const lire = useCallback(() => { setRate(false); contenu(b, f.i).then(setC).catch(() => setRate(true)); }, [b, f.i]);
  useEffect(lire, [lire]);
  useEffect(() => { if (copie !== 'oui') return; const t = setTimeout(() => setCopie(''), 5000); return () => clearTimeout(t); }, [copie]);
  const final = c ? composer(c, valeurs, francais, f.c) : '';
  const manquants = c ? c.champs.filter((ch, n) => !reglage(ch, f.c) && !(valeurs[n] ?? '').trim()).length : 0;
  const agir = async () => {
    const ok = await copier(final);
    setCopie(ok ? 'oui' : 'non');
    if (!ok && zone.current) { const s = getSelection(), r = document.createRange(); r.selectNodeContents(zone.current); s?.removeAllRanges(); s?.addRange(r); }
  };
  const bouton = (
    <button type="button" className={`bouton plein copier${copie === 'oui' ? ' fait' : ''}`} onClick={agir} disabled={!c}>
      {copie === 'oui' ? <Check aria-hidden /> : <Copy aria-hidden />}{copie === 'oui' ? 'Copié !' : 'Copier le prompt'}
    </button>
  );
  return (
    <article>
      <button type="button" className="retour" onClick={retour}><ArrowLeft aria-hidden />Retour</button>
      <a className="etiquette" href={lienListe(f.c)}>{nomCat(f.c)}</a>
      <h1>{f.t}</h1>
      <p className="chapeau">{f.d}</p>
      <div className="actions">
        <Ecouter id={`desc-${f.i}`} nom="Écouter" texte={`${f.t}. ${f.d}`} />
        <button type="button" className={`bouton${favori ? ' choisi' : ''}`} aria-pressed={favori} onClick={() => basculer(f.i)}><Star aria-hidden />{favori ? 'Dans mes favoris' : 'Favori'}</button>
      </div>
      {f.c === 'S' && <p className="prudence">L’IA peut se tromper. Elle ne remplace ni un médecin ni un pharmacien. En cas d’urgence, appelez le 15 ou le 112.</p>}
      {f.c === 'F' && <p className="prudence">L’IA peut se tromper. Avant de signer, de payer ou de placer de l’argent, vérifiez auprès d’un professionnel ou d’un service officiel.</p>}
      {rate ? <section className="vide"><p>Le texte n’a pas pu être ouvert. Vérifiez votre connexion.</p><button type="button" className="bouton plein" onClick={lire}>Réessayer</button></section>
        : !c ? <p className="attente" role="status">Ouverture du prompt…</p> : (
        <>
          {c.champs.length > 0 && (
            <section className="champs" aria-labelledby="t-champs">
              <h2 id="t-champs">Complétez avec vos mots</h2>
              <p>Écrivez en français.{gardeExemples(f.c) ? ' Une case vide garde le réglage d’origine.' : ' Si vous laissez une case vide, votre IA vous posera la question.'}</p>
              {(tousChamps ? c.champs : c.champs.slice(0, 6)).map((ch, n) => (
                <label key={n}>{ch.l}
                  <textarea rows={1} value={valeurs[n] ?? ''} placeholder={ch.d && ch.d.length <= 25 ? `Exemple : ${reglage(ch, f.c)}` : ''}
                    onChange={(e) => { const v = [...valeurs]; v[n] = e.target.value; setValeurs(v); setCopie(''); e.target.style.height = 'auto'; e.target.style.height = `${e.target.scrollHeight + 4}px`; }} />
                </label>
              ))}
              {!tousChamps && c.champs.length > 6 && <button type="button" className="bouton" onClick={() => setTousChamps(true)}>Voir les {c.champs.length - 6} autres cases</button>}
            </section>
          )}
          <label className="case"><input type="checkbox" checked={francais} onChange={(e) => { setFrancais(e.target.checked); setCopie(''); }} /><span>Ajouter « {LIGNE_FR} » à la fin</span></label>
          {bouton}
          <p className="suite" role="status">{copie === 'oui' ? 'Ouvrez maintenant votre IA et collez.' : copie === 'non' ? 'La copie est bloquée ici. Le texte est sélectionné plus bas : appuyez dessus, puis choisissez « Copier ».' : manquants ? `${manquants} case${manquants > 1 ? 's' : ''} encore vide${manquants > 1 ? 's' : ''}.` : ''}</p>
          <h2>Le texte du prompt</h2>
          <p>Il est le plus souvent en anglais. C’est normal : votre IA le comprend{francais ? ' et vous répondra en français' : ''}.</p>
          <div className="actions"><Ecouter id={`texte-${f.i}`} nom="Écouter le prompt" texte={final} langue="en" /></div>
          <pre ref={zone} data-ab-muet>{final}</pre>
          {final.length > 900 && bouton}
        </>
      )}
    </article>
  );
}

function Aide() {
  const etapes = [
    ['octet-loupe', 'Je choisis', 'Cherchez un mot, ou touchez une catégorie. Ouvrez le prompt qui vous plaît.'],
    ['octet-cle', 'Je copie', 'Remplissez les cases s’il y en a. Touchez « Copier le prompt ».'],
    ['octet-arrosoir', 'Je colle dans mon IA', 'Ouvrez votre IA. Appuyez longtemps dans la case où l’on écrit, choisissez « Coller », puis envoyez.'],
  ];
  return (
    <>
      <h1>Comment ça marche ?</h1>
      <ol className="etapes">{etapes.map(([img, t, d], n) => <li key={t}><img src={`./octet/${img}.webp`} alt="" width="120" height="120" /><div><h2>{n + 1}. {t}</h2><p>{d}</p></div></li>)}</ol>
      <h2>Bon à savoir</h2>
      <p>Vous pouvez utiliser l’IA de votre choix. Les prompts de la catégorie Images ou Vidéo demandent une IA capable d’en créer.</p>
      <p>Ne donnez jamais à une IA un mot de passe, un numéro de carte bancaire ou un numéro de Sécurité sociale.</p>
      <p>Une IA peut se tromper : vérifiez ce qui est important.</p>
      <a className="bouton plein large" href="#/liste/">Choisir mon premier prompt</a>
    </>
  );
}

function APropos({ b }: { b: Bibliotheque }) {
  const { bilan } = b;
  return (
    <>
      <h1>À propos</h1>
      <p>Cette bibliothèque contient <strong>{nombre(bilan.gardes)} prompts</strong>. Ils viennent de prompts.chat, une collection écrite par une communauté de volontaires et placée dans le domaine public (licence CC0).</p>
      <p><a className="lien" href="https://github.com/f/prompts.chat" target="_blank" rel="noopener noreferrer">Voir la source officielle</a></p>
      <h2>Notre tri</h2>
      <p>Sur {nombre(bilan.recuperes)} prompts récupérés le {new Date(`${bilan.date}T12:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}, {nombre(bilan.recuperes - bilan.gardes)} ont été écartés :</p>
      <ul className="tri">{Object.entries(bilan.ecartes).map(([m, n]) => <li key={m}><span>{m}</span><strong>{nombre(n)}</strong></li>)}</ul>
      <p>Les titres, les descriptions et le classement en français ont été rédigés avec l’aide d’une IA, à partir du titre et du début de chaque prompt. Une erreur est possible : signalez-la avec « Donner mon avis ».</p>
      <h2>Vos données</h2>
      <p>Aucun compte. Vos favoris restent sur cet appareil. Ce que vous écrivez dans les cases n’est ni envoyé ni gardé, sauf si vous touchez « Écouter » : le texte lu passe alors par notre serveur vocal (Google Gemini) pour fabriquer la voix.</p>
      <p>Après une première visite, la bibliothèque s’ouvre aussi sans connexion.</p>
    </>
  );
}
