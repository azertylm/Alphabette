import { ArrowLeft, ArrowRight, Check, ChevronRight, Copy, Mail, Printer, RotateCcw, X } from 'lucide-react';
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { CALENDRIER, CHECKLIST, ENGAGEMENTS, type Etape, ETAPES, GLOSSAIRE, LOI, type Maquette, MODELES, QUIZ, SOURCES } from './contenu';
import Ecouter, { lecteur } from './Ecouter';

const TITRES: Record<string, string> = { accueil: 'Accueil', etapes: 'Les 6 étapes', honnete: 'Le marketing honnête', outils: 'La boîte à outils', mots: 'Les mots du marketing', quiz: 'Ton marketing est-il prêt ?', apropos: 'À propos' };
const lireRoute = () => { const [, p = '', s = ''] = decodeURIComponent(location.hash).split('/'); return { p: p || 'accueil', s }; };

export default function App() {
  const [route, setRoute] = useState(lireRoute);
  const [annonce, setAnnonce] = useState('');
  const premier = useRef(true);
  useEffect(() => {
    history.scrollRestoration = 'manual';
    const hauteurs = new Map<string, number>();
    let adresse = location.hash, parLien = false;
    const noter = () => { hauteurs.set(adresse, window.scrollY); };
    const clic = (e: MouseEvent) => { if ((e.target as Element).closest?.('a[href^="#/"]')) parLien = true; };
    const suivre = () => {
      lecteur()?.stop();
      adresse = location.hash;
      const y = parLien ? 0 : hauteurs.get(adresse) ?? 0; // un lien ouvre en haut, « retour » retrouve sa place
      parLien = false;
      setRoute(lireRoute());
      requestAnimationFrame(() => requestAnimationFrame(() => { if (!lireRoute().s || lireRoute().p === 'etape') window.scrollTo(0, y); }));
    };
    window.addEventListener('scroll', noter, { passive: true });
    document.addEventListener('click', clic, true);
    window.addEventListener('hashchange', suivre);
    return () => { window.removeEventListener('scroll', noter); document.removeEventListener('click', clic, true); window.removeEventListener('hashchange', suivre); };
  }, []);

  const etape = route.p === 'etape' ? ETAPES.findIndex((e) => e.cle === route.s) : -1;
  const titre = etape >= 0 ? ETAPES[etape].titre : TITRES[route.p];
  useEffect(() => {
    document.title = `${titre ?? 'Page introuvable'} | Le marketing expliqué simplement`;
    // Au changement de page, le lecteur d'écran repart du titre.
    if (premier.current) premier.current = false; else document.querySelector<HTMLElement>('#page h1')?.focus({ preventScroll: true });
  }, [route.p, etape]);
  useEffect(() => { if (!annonce) return; const t = setTimeout(() => setAnnonce(''), 2500); return () => clearTimeout(t); }, [annonce]);

  const onglets = [['etapes', '#/etapes', 'Étapes'], ['outils', '#/outils', 'Outils'], ['mots', '#/mots', 'Glossaire'], ['quiz', '#/quiz', 'Quiz']] as const;
  return (
    <>
      <nav className="onglets" aria-label="Pages du site">
        <a href="#/" aria-current={route.p === 'accueil' ? 'page' : undefined}>Accueil</a>
        {onglets.map(([p, h, n]) => <a key={p} href={h} aria-current={route.p === p || (p === 'etapes' && etape >= 0) ? 'page' : undefined}>{n}</a>)}
      </nav>
      <main id="page">
        {etape >= 0 ? <PageEtape key={etape} i={etape} />
          : route.p === 'accueil' ? <Accueil />
          : route.p === 'etapes' ? <Etapes />
          : route.p === 'honnete' ? <Honnete />
          : route.p === 'outils' ? <Outils ouvrir={route.s} annoncer={setAnnonce} />
          : route.p === 'mots' ? <Glossaire />
          : route.p === 'quiz' ? <Quiz />
          : route.p === 'apropos' ? <APropos />
          : <><Titre id="perdu" pose="puzzled" alt="Octet se gratte la tête">Cette page n’existe pas</Titre><a className="bouton plein" href="#/">Revenir à l’accueil</a></>}
        <footer className="pied" data-muet><a href="#/honnete">Marketing honnête</a><a href="#/apropos">À propos et prix</a></footer>
      </main>
      <div className={`annonce${annonce ? ' visible' : ''}`} role="status">{annonce}</div>
    </>
  );
}

function Titre({ id, pose, alt, children, chapeau }: { id: string; pose: string; alt: string; children: ReactNode; chapeau?: string }) {
  return (
    <header className="tete">
      <div><h1 tabIndex={-1}>{children}</h1>{chapeau && <p className="chapeau">{chapeau}</p>}<Ecouter id={`page-${id}`} court /></div>
      <img src={`./octet/${pose}.webp`} alt={`${alt}`} width="224" height="224" />
    </header>
  );
}

/* ---------- Accueil ---------- */
/** 100 silhouettes : 3 en couleur, 97 qui pâlissent. */
function Foule() {
  const garde = [27, 52, 78];
  return (
    <figure className="foule">
      <svg viewBox="0 0 400 178" role="img" aria-label="Cent silhouettes : trois sont en couleur, les quatre-vingt-dix-sept autres sont pâles">
        {Array.from({ length: 100 }, (_, i) => {
          const x = 10 + (i % 20) * 20, y = 8 + Math.floor(i / 20) * 35;
          return <g key={i} className={garde.includes(i) ? 'reste' : 'part'} transform={`translate(${x} ${y})`}><circle r="5" cy="2" /><path d="M-7 23v-6a7 7 0 0 1 14 0v6z" /></g>;
        })}
      </svg>
      <figcaption>Dans une boutique en ligne, 2 ou 3 visites sur 100 finissent par un achat. C’est une moyenne : elle change beaucoup d’un métier à l’autre.</figcaption>
    </figure>
  );
}

function Parcours() {
  return (
    <ol className="parcours">
      {ETAPES.map((e, i) => (
        <li key={e.cle}><a href={`#/etape/${e.cle}`}>
          <img src={`./octet/${e.pose}.webp`} alt="" width="224" height="224" loading="lazy" />
          <span className="texte"><strong>{i + 1}. {e.titre}</strong><span>{e.resume}</span></span><ChevronRight aria-hidden />
        </a></li>
      ))}
    </ol>
  );
}

function Accueil() {
  return (
    <>
      <h1 tabIndex={-1} className="grand">100 personnes visitent ta page, 2 ou 3 achètent. Et les autres ?</h1>
      <Foule />
      <p>Imagine une petite boutique. Cent personnes poussent la porte. Deux ou trois achètent. Les autres regardent, sourient et repartent. Tu ne sais pas qui elles étaient, et elles oublieront ton nom.</p>
      <p>Le marketing, c’est simplement ce que tu fais pour garder le contact avec elles, <strong>avec leur accord et sans les harceler</strong>.</p>
      <div className="actions" data-muet><a className="bouton plein" href="#/etape/cadeau">Commencer par l’étape 1<ArrowRight aria-hidden /></a><Ecouter id="page-accueil" /></div>
      <h2>Le parcours d’un visiteur, en 6 étapes</h2>
      <Parcours />
      <h2>Et maintenant ?</h2>
      <ul className="portes">
        <li><a href="#/quiz"><strong>Faire le quiz</strong><span>10 questions pour savoir par où commencer.</span></a></li>
        <li><a href="#/outils"><strong>Prendre un modèle d’e-mail</strong><span>4 messages à copier, une checklist, un calendrier.</span></a></li>
        <li><a href="#/honnete"><strong>Rester honnête</strong><span>Six règles, et ce que dit la loi.</span></a></li>
      </ul>
    </>
  );
}

/* ---------- Étapes ---------- */
function Etapes() {
  return (
    <>
      <Titre id="etapes" pose="spyglass" alt="Octet regarde au loin avec une longue-vue" chapeau="De la première visite à l’utilisateur fidèle.">Les 6 étapes</Titre>
      <Parcours />
      <p>Inutile de tout faire en une semaine. Si tu débutes, les étapes 1 et 2 suffisent.</p>
    </>
  );
}

function Dessin({ m }: { m: Maquette }) {
  return (
    <figure className="maquette">
      {m.genre === 'fenetre' ? (
        <div className="fenetre"><p className="fort">{m.titre}</p><p>{m.texte}</p><p className="faux-case"><span aria-hidden="true" />J’accepte de recevoir une nouvelle par mois.</p><p className="faux-boutons" data-muet><span className="a">{m.oui}</span><span>{m.non}</span></p></div>
      ) : m.genre === 'mail' ? (
        <div className="lettre"><p className="objet"><Mail aria-hidden /><span><small>Objet : </small>{m.objet}</span></p>{m.lignes.map((l) => <p key={l}>{l}</p>)}<p className="sortie">Se désinscrire</p></div>
      ) : (
        <ul className="groupes">{m.groupes.map((g) => <li key={g.nom}><p className="fort">{g.nom}</p><p>{g.qui}</p><p><strong>On leur envoie :</strong> {g.quoi}</p></li>)}</ul>
      )}
      <figcaption>{m.legende}</figcaption>
    </figure>
  );
}

function PageEtape({ i }: { i: number }) {
  const e: Etape = ETAPES[i], suite = ETAPES[i + 1], avant = ETAPES[i - 1];
  return (
    <>
      <p className="repere">Étape {i + 1} sur {ETAPES.length}</p>
      <Titre id={e.cle} pose={e.pose} alt={e.poseAlt} chapeau={e.resume}>{e.titre}</Titre>
      <h2>C’est quoi ?</h2>{e.quoi.map((t) => <p key={t}>{t}</p>)}
      <h2>À quoi ça sert ?</h2>{e.utile.map((t) => <p key={t}>{t}</p>)}
      <h2>Un exemple</h2>
      {i === 0 && <p>Dans tout le site, l’exemple est une application imaginaire : « Mon Potager », qui dit quoi semer chaque mois.</p>}
      {e.exemple.map((t) => <p key={t}>{t}</p>)}
      <Dessin m={e.maquette} />
      <h2>Ce qu’il ne faut pas faire</h2>
      <ul className="eviter">{e.eviter.map((t) => <li key={t}><X aria-hidden /><span>{t}</span></li>)}</ul>
      <section className="premier"><h2>Ton premier pas</h2><p>{e.premier}</p>{e.modele && <a className="bouton" data-muet href={`#/outils/${e.modele}`}>Voir le modèle à copier</a>}</section>
      <nav className="suite" aria-label="Étapes voisines" data-muet>
        {avant ? <a className="bouton" href={`#/etape/${avant.cle}`} aria-label={`Étape précédente : ${avant.titre}`}><ArrowLeft aria-hidden />Avant</a> : <a className="bouton" href="#/etapes"><ArrowLeft aria-hidden />Étapes</a>}
        {suite ? <a className="bouton plein" href={`#/etape/${suite.cle}`}>{suite.titre}<ArrowRight aria-hidden /></a> : <a className="bouton plein" href="#/quiz">Faire le quiz<ArrowRight aria-hidden /></a>}
      </nav>
    </>
  );
}

/* ---------- Marketing honnête ---------- */
function Honnete() {
  return (
    <>
      <Titre id="honnete" pose="proud_hips" alt="Octet, les mains sur les hanches" chapeau="Garder le contact, oui. Forcer la main, jamais.">Le marketing honnête</Titre>
      <h2>Nos six règles</h2>
      <ul className="regles">{ENGAGEMENTS.map((r) => <li key={r.oui}><Check aria-hidden /><div><h3>{r.oui}</h3><p>{r.pourquoi}</p></div></li>)}</ul>
      <h2>Ce que dit la loi en France</h2>
      <ul className="points">{LOI.map((t) => <li key={t}>{t}</li>)}</ul>
      <p>Ces règles sont résumées et relues le 31 décembre 2026. En cas de doute, les pages officielles font foi.</p>
      <ul className="liens" data-muet>{SOURCES.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.nom}</a></li>)}</ul>
      <h2>Combien ça rapporte, en vrai ?</h2>
      <p>Prenons le calcul le plus simple. 100 personnes visitent la page d’une application à 15 € par an. 3 s’abonnent. Le créateur reçoit 10 € par abonné, donc 30 € pour l’année, avant impôts et cotisations.</p>
      <p>C’est un exemple, pas une prévision. Il peut y en avoir plus, moins, ou aucun.</p>
      <Lettre />
    </>
  );
}

const EU = /(^|\.)alphabette\.eu$/.test(location.hostname);
function Lettre() {
  const [email, setEmail] = useState('');
  const [accord, setAccord] = useState(false);
  const [etat, setEtat] = useState<'vide' | 'envoi' | 'ok' | 'erreur'>('vide');
  const [message, setMessage] = useState('');
  const envoyer = async (e: FormEvent) => {
    e.preventDefault();
    if (etat === 'envoi') return;
    if (!accord) { setEtat('erreur'); setMessage('Coche la case si tu es d’accord. Sans elle, rien n’est envoyé.'); return; }
    setEtat('envoi');
    try {
      const r = await fetch('/api/newsletter.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'inscrire', email: email.trim() }) });
      if (r.ok) { setEtat('ok'); return; }
      setEtat('erreur');
      setMessage(r.status === 400 ? 'Cette adresse ne semble pas correcte. Vérifie-la et réessaie.' : r.status === 429 ? 'Trop de demandes pour le moment. Réessaie demain.' : 'Le service ne répond pas. Réessaie plus tard.');
    } catch { setEtat('erreur'); setMessage('Pas de connexion. Réessaie quand tu seras en ligne.'); }
  };
  return (
    <section className="premier">
      <h2>L’exemple en vrai : la lettre d’Alphabette</h2>
      <p>Une lettre d’information, au plus une fois par semaine. Tu reçois d’abord un e-mail pour confirmer. Si tu ne cliques pas, tu ne reçois rien d’autre, et ton adresse est effacée après 30 jours. Aucun pixel de suivi. Un clic suffit pour partir.</p>
      {!EU ? <a className="bouton" data-muet href="https://alphabette.eu/apps/marketing-simple/#/honnete">S’inscrire sur alphabette.eu</a>
        : etat === 'ok' ? <p className="fort" role="status">Va voir tes e-mails : il reste un lien à cliquer pour confirmer. Regarde aussi dans les indésirables.</p> : (
          <form data-muet onSubmit={envoyer} noValidate>
            <label htmlFor="email">Ton adresse e-mail</label>
            <input id="email" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-describedby="retour-lettre" />
            <label className="case"><input type="checkbox" checked={accord} onChange={(e) => setAccord(e.target.checked)} /><span>J’accepte de recevoir la lettre d’Alphabette par e-mail.</span></label>
            <button type="submit" className="bouton plein" disabled={etat === 'envoi'}>{etat === 'envoi' ? 'Envoi…' : 'Recevoir la lettre'}</button>
            <p id="retour-lettre" className="erreur" role="alert">{etat === 'erreur' ? message : ''}</p>
          </form>
        )}
    </section>
  );
}

/* ---------- Boîte à outils ---------- */
const CLE = 'marketing-simple.checklist';
const lireCoches = (): string[] => { try { const v = JSON.parse(localStorage.getItem(CLE) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; } };
async function copier(texte: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(texte); return true; } catch { /* ancienne méthode */ }
  const z = document.createElement('textarea'); z.value = texte; z.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(z); z.select();
  try { return document.execCommand('copy'); } catch { return false; } finally { z.remove(); }
}

function Outils({ ouvrir, annoncer }: { ouvrir: string; annoncer: (t: string) => void }) {
  const [coches, setCoches] = useState(lireCoches);
  const [copie, setCopie] = useState('');
  const cocher = (c: string) => { const n = coches.includes(c) ? coches.filter((x) => x !== c) : [...coches, c]; setCoches(n); try { localStorage.setItem(CLE, JSON.stringify(n)); } catch { /* appareil qui refuse : la liste reste utilisable */ } };
  const groupes = [...new Set(CHECKLIST.map((c) => c.groupe))];
  useEffect(() => { if (ouvrir) requestAnimationFrame(() => document.getElementById(`o-${ouvrir}`)?.scrollIntoView({ block: 'start' })); }, [ouvrir]);
  const fait = CHECKLIST.filter((c) => coches.includes(c.cle)).length;
  return (
    <>
      <Titre id="outils" pose="cogwheel" alt="Octet tient un engrenage" chapeau="Gratuit, sans inscription. Copie, adapte, envoie.">La boîte à outils</Titre>
      <ul className="sommaire" data-muet><li><a href="#/outils/modeles">4 modèles d’e-mails</a></li><li><a href="#/outils/checklist">La checklist de lancement</a></li><li><a href="#/outils/calendrier">Le calendrier de 30 jours</a></li></ul>

      <h2 id="o-modeles">4 modèles d’e-mails</h2>
      <p>Remplace ce qui est entre crochets. Si une phrase n’est pas vraie pour toi, retire-la.</p>
      {MODELES.map((m) => (
        <details key={`${m.cle}${ouvrir === m.cle}`} id={`o-${m.cle}`} open={ouvrir === m.cle} data-muet>
          <summary><span><strong>{m.nom}</strong><span>{m.quand}</span></span><ChevronRight aria-hidden /></summary>
          <p className="objet"><Mail aria-hidden /><span><small>Objet : </small>{m.objet}</span></p>
          <pre>{m.corps}</pre>
          <button type="button" className="bouton plein" onClick={async () => { const ok = await copier(`Objet : ${m.objet}\n\n${m.corps}`); setCopie(ok ? m.cle : ''); annoncer(ok ? 'E-mail copié' : 'Copie impossible : sélectionne le texte avec le doigt.'); }}>
            {copie === m.cle ? <Check aria-hidden /> : <Copy aria-hidden />}{copie === m.cle ? 'Copié' : 'Copier cet e-mail'}
          </button>
        </details>
      ))}

      <h2 id="o-checklist">La checklist de lancement</h2>
      <p>Tes coches restent dans cet appareil. Personne d’autre ne les voit.</p>
      <p className="fort" role="status" data-muet>{fait} sur {CHECKLIST.length} {fait === CHECKLIST.length ? ': tu peux y aller.' : ''}</p>
      {groupes.map((g) => (
        <fieldset key={g}><legend>{g}</legend><ul>{CHECKLIST.filter((c) => c.groupe === g).map((c) => (
          <li key={c.cle}><label className="case"><input type="checkbox" checked={coches.includes(c.cle)} onChange={() => cocher(c.cle)} /><span>{c.texte}</span></label></li>
        ))}</ul></fieldset>
      ))}

      <h2 id="o-calendrier">Le calendrier de 30 jours</h2>
      <p>Une petite action tous les deux ou trois jours. Deux e-mails à tes inscrits en un mois, pas plus.</p>
      <ol className="calendrier">{CALENDRIER.map((c) => <li key={c.jour}><p className="jour">{c.jour}{c.mail && <Mail aria-label="E-mail aux inscrits" />}</p><div><h3>{c.titre}</h3><p>{c.texte}</p></div></li>)}</ol>
      <button type="button" className="bouton imprimer" data-muet onClick={() => window.print()}><Printer aria-hidden />Imprimer cette page</button>
    </>
  );
}

/* ---------- Glossaire ---------- */
const simple = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').replace(/’/g, "'").toLowerCase();
function Glossaire() {
  const [q, setQ] = useState('');
  const mots = GLOSSAIRE.filter((g) => simple(`${g.mot} ${g.sens}`).includes(simple(q.trim()))).sort((a, b) => a.mot.localeCompare(b.mot, 'fr'));
  return (
    <>
      <Titre id="mots" pose="read_book" alt="Octet lit un livre" chapeau="Le jargon, traduit en français simple.">Les mots du marketing</Titre>
      <div className="recherche" role="search" data-muet><label htmlFor="mot">Chercher un mot</label><input id="mot" type="search" value={q} placeholder="tunnel, lead, CTR…" autoComplete="off" onChange={(e) => setQ(e.target.value)} /></div>
      <p className="compte" role="status" data-muet>{mots.length ? `${mots.length} mot${mots.length > 1 ? 's' : ''}` : 'Aucun mot trouvé. Essaie avec moins de lettres.'}</p>
      <dl>{mots.map((g) => <div key={g.mot}><dt>{g.mot}</dt><dd>{g.sens}{g.exemple && <em> Exemple : {g.exemple}</em>}</dd></div>)}</dl>
    </>
  );
}

/* ---------- Quiz ---------- */
type Reponse = 'oui' | 'peu' | 'non';
const REPONSES: [Reponse, string][] = [['oui', 'Oui'], ['peu', 'En partie'], ['non', 'Non, ou je ne sais pas']];
function Quiz() {
  const [rep, setRep] = useState<Reponse[]>([]);
  const [i, setI] = useState(0);
  const question = useRef<HTMLHeadingElement>(null);
  const bouge = useRef(false);
  useEffect(() => { if (bouge.current) { question.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); lecteur()?.stop(); } }, [i]);
  const choisir = (r: Reponse) => { const n = [...rep]; n[i] = r; setRep(n); bouge.current = true; setI(i + 1); };
  if (i < QUIZ.length) {
    return (
      <>
        {i === 0 ? <Titre id="quiz" pose="think" alt="Octet réfléchit" chapeau="10 questions, 2 minutes. Tes réponses ne quittent pas cet appareil.">Ton marketing est-il prêt ?</Titre> : <h1 tabIndex={-1} className="petit">Ton marketing est-il prêt ?</h1>}
        <section className="question">
          <p className="repere">Question {i + 1} sur {QUIZ.length}</p>
          <div className="jauge" aria-hidden="true">{QUIZ.map((x, k) => <span key={x.q} className={k < i ? 'faite' : k === i ? 'ici' : ''} />)}</div>
          <h2 ref={question} tabIndex={-1}>{QUIZ[i].q}</h2>
          <div className="reponses">{REPONSES.map(([r, n]) => <button key={r} type="button" className={`bouton${rep[i] === r ? ' choisi' : ''}`} onClick={() => choisir(r)}>{n}</button>)}</div>
          {i > 0 && <button type="button" className="retour" onClick={() => { bouge.current = true; setI(i - 1); }}><ArrowLeft aria-hidden />Question précédente</button>}
        </section>
      </>
    );
  }
  const oui = rep.filter((r) => r === 'oui').length, peu = rep.filter((r) => r === 'peu').length;
  const reste = QUIZ.map((x, k) => ({ ...x, r: rep[k] })).filter((x) => x.r !== 'oui').sort((a, b) => Number(!!b.base) - Number(!!a.base) || Number(b.r === 'non') - Number(a.r === 'non'));
  const base = reste.filter((x) => x.base).length;
  const [titre, texte, pose, alt] = !reste.length ? ['Oui, il est prêt', 'Tout est en place. Continue à écouter tes utilisateurs, et refais ce quiz dans trois mois.', 'victory_jump', 'Octet saute de joie']
    : base ? ['Pas encore : un point important manque', `${base === 1 ? 'Un point touche' : `${base} points touchent`} à la confiance ou à la loi. Commence par là, avant tout nouvel e-mail.`, 'puzzled', 'Octet se gratte la tête']
    : oui >= 7 ? ['Presque', 'Les bases sont saines. Il reste quelques réglages.', 'thumbs_up', 'Octet lève le pouce']
    : oui >= 4 ? ['Pas encore, mais c’est bien parti', 'Choisis un seul conseil ci-dessous et fais-le cette semaine.', 'thumbs_up', 'Octet lève le pouce']
    : ['Pas encore, et c’est normal au début', 'Ne fais pas tout à la fois. Prends le premier conseil de la liste, puis reviens.', 'cogwheel', 'Octet tient un engrenage'];
  return (
    <>
      <header className="tete"><div><h1 ref={question} tabIndex={-1}>{titre}</h1><p className="chapeau">{texte}</p><Ecouter id="page-resultat" court /></div><img src={`./octet/${pose}.webp`} alt={alt} width="224" height="224" /></header>
      <p className="fort">Tes réponses : {oui} « oui », {peu} « en partie », {QUIZ.length - oui - peu} « non ».</p>
      {reste.length > 0 && <><h2>Tes conseils, dans l’ordre</h2><ol className="conseils">{reste.map((x) => <li key={x.q}>{x.base && <p className="priorite">À régler d’abord</p>}<h3>{x.q}</h3><p>{x.conseil}</p><a href={x.lien} data-muet>{x.nomLien}</a></li>)}</ol></>}
      <p>Ce résultat reflète seulement tes réponses. Il ne prédit ni tes visites ni tes ventes.</p>
      <button type="button" className="bouton" data-muet onClick={() => { setRep([]); setI(0); }}><RotateCcw aria-hidden />Recommencer</button>
    </>
  );
}

/* ---------- À propos ---------- */
function APropos() {
  return (
    <>
      <Titre id="apropos" pose="wave" alt="Octet fait signe de la main">À propos</Titre>
      <p>Ce site aide les créateurs d’applications Alphabette et les petits professionnels à faire connaître leur travail, proprement.</p>
      <h2>Combien ça coûte ?</h2>
      <p>Alphabette est gratuit jusqu’au 7 mai 2027. Ensuite, l’abonnement coûte 15 € par an et par application : 10 € pour le créateur, 5 € pour Alphabette.</p>
      <h2>Ce que ce site garde sur toi</h2>
      <p>Rien, sauf tes coches de la checklist, rangées dans ton appareil. Aucune publicité, aucun cookie traceur. Ton adresse e-mail n’est enregistrée que si tu demandes la lettre d’Alphabette.</p>
      <h2>D’où vient l’idée ?</h2>
      <p>L’image des 100 personnes dans une boutique vient d’une vidéo de Valentin Akonde sur l’e-mail marketing, du 29 décembre 2026. Les textes de ce site ont été écrits pour Alphabette. « Mon Potager » et ses messages sont inventés pour l’exemple.</p>
    </>
  );
}
