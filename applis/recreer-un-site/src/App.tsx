import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { assembler, mesurer360 } from './apercu';
import { balayer, comparer, score, tester } from './controles';
import { palettesPermises, PALETTES } from './couleurs';
import carteDemo from './demo-carte.json';
import { generer, PAGES, planifier, SECTIONS } from './generer';
import { ecrireProjets, lireProjets } from './projets';
import type { Amelioration, Carte, Marque, Projet } from './types';
import { zipper } from './zip';

const ETAPES = [
  ['Recon', 'Dessiner la carte du site'], ['Architect', 'Préparer le plan'], ['Design', 'Choisir le style'], ['Build', 'Construire les pages'],
  ['Backend', 'Faire marcher les formulaires'], ['Test', 'Tout vérifier'], ['Diff', 'Comparer les fonctions'], ['Entrepreneur', 'Faire mieux'],
  ['Brand', 'Mettre votre marque'], ['Launch', 'Présenter le site'], ['Deploy', 'Mettre en ligne'],
] as const;
type Etat = 'attente' | 'cours' | 'finie' | 'vous' | 'bloquee';
const ETATS: Record<Etat, string> = { attente: 'En attente', cours: 'En cours', finie: 'Terminée', vous: 'À vous', bloquee: 'À corriger' };

const AMELIORATIONS: { cle: Amelioration; nom: string; pourquoi: string }[] = [
  { cle: 'appel', nom: 'Bouton « Appeler » dès l’accueil', pourquoi: 'Trouver le numéro prend souvent trop de temps. Il apparaît dès que vous donnez votre téléphone.' },
  { cle: 'horaires', nom: 'Horaires sur la page d’accueil', pourquoi: 'C’est l’une des premières choses que l’on vient chercher.' },
  { cle: 'faq', nom: 'Questions fréquentes', pourquoi: 'Une réponse déjà écrite évite un appel ou un message.' },
  { cle: 'grandTexte', nom: 'Texte plus grand', pourquoi: 'Plus confortable, surtout sur téléphone et pour les seniors.' },
  { cle: 'haut', nom: 'Lien « Remonter en haut »', pourquoi: 'Utile sur les longues pages au téléphone.' },
];
const VIDE: Marque = { nom: '', activite: '', phrase: '', ville: '', telephone: '', email: '', palette: '' };
const API = '/api/recreer-recon.php';

function telecharger(contenu: Blob, nom: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(contenu);
  a.download = nom;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
const fichierDe = (nom: string) => nom.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mon-site';
const jour = (d: string) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

export default function App() {
  const [projets, setProjets] = useState<Projet[]>(lireProjets);
  const [projet, setProjet] = useState<Projet | null>(null);
  const [memoire, setMemoire] = useState(true);
  const [adresse, setAdresse] = useState('');
  const [accord, setAccord] = useState(false);
  const [analyse, setAnalyse] = useState(false);
  const [refus, setRefus] = useState<string | null>(null);
  const zoneRefus = useRef<HTMLDivElement>(null);

  const garder = (liste: Projet[]) => { setProjets(liste); setMemoire(ecrireProjets(liste)); };
  const modifier = (p: Projet) => { setProjet(p); garder([p, ...projets.filter((x) => x.id !== p.id)].slice(0, 8)); };
  const ouvrir = (carte: Carte, demo: boolean) => {
    const permises = palettesPermises(carte.style.couleurs);
    modifier({ id: `${Date.now()}`, date: new Date().toISOString(), demo, carte, marque: { ...VIDE, palette: (permises[0] ?? PALETTES[0]).cle }, marqueValidee: false, textes: {}, ameliorations: [] });
    scrollTo(0, 0);
  };
  const demarrer = async (url: string, demo = false) => {
    setAnalyse(true); setRefus(null);
    try {
      const rep = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url, accord: true }) });
      const d = await rep.json();
      if (d.carte) { ouvrir(d.carte, demo); return; }
      if (demo) { ouvrir(carteDemo as unknown as Carte, true); return; }
      setRefus(d.erreur ?? 'L’analyse n’a pas abouti.');
    } catch {
      // Sans connexion, la démonstration utilise la carte déjà relevée sur le même site fictif.
      if (demo) { ouvrir(carteDemo as unknown as Carte, true); return; }
      setRefus('Le service d’analyse ne répond pas. Vérifiez votre connexion, puis réessayez.');
    } finally { setAnalyse(false); }
  };
  useEffect(() => { if (refus) zoneRefus.current?.focus(); }, [refus]);
  const envoyer = (ev: FormEvent) => { ev.preventDefault(); if (accord && adresse.trim()) void demarrer(adresse.trim()); };

  if (projet) return <Atelier key={projet.id} projet={projet} modifier={modifier} fermer={() => { setProjet(null); scrollTo(0, 0); }} memoire={memoire} />;

  return (
    <main>
      <section className="entree">
        <h1>Un site vous plaît ? Faites le vôtre.</h1>
        <img src="./octet-longue-vue.webp" width="224" height="224" alt="Octet, la souris d’Alphabette, observe à la longue-vue" />
        <p id="explication">Collez l’adresse d’un site public. L’application regarde ce qu’il sait faire, puis fabrique un site neuf qui rend les mêmes services, avec votre nom, vos couleurs et vos textes. Rien n’est copié.</p>
      </section>

      <form className="carte" onSubmit={envoyer}>
        <label htmlFor="adresse">Adresse du site</label>
        <input id="adresse" type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="https://exemple.fr" value={adresse} onChange={(e) => setAdresse(e.target.value)} />
        <label className="coche"><input type="checkbox" checked={accord} onChange={(e) => setAccord(e.target.checked)} /><span>J’ai vérifié que les conditions de ce site me permettent de m’en inspirer, et je suis responsable de l’usage de ma version.</span></label>
        <button className="principal" disabled={!accord || !adresse.trim() || analyse}>{analyse ? 'Lecture du site…' : 'Recréer ce site'}</button>
        <p className="attente" role="status">{analyse ? 'Lecture de 5 pages au plus, sans se presser. Cela peut prendre 30 secondes.' : ''}</p>
      </form>

      {refus && <div className="carte refus" role="alert" tabIndex={-1} ref={zoneRefus}><img src="./octet-perplexe.webp" width="96" height="96" alt="" /><div><h2>L’analyse s’arrête là</h2><p>{refus}</p></div></div>}

      <div className="rangee">
        <button type="button" onClick={() => void demarrer(new URL('./demo/index.html', location.href).href, true)} disabled={analyse}>Essayer avec un site fictif</button>
        <button type="button" data-ab-ecouter-cible="#explication">Écouter</button>
      </div>

      {projets.length > 0 && <section><h2>Vos sites recréés</h2><ul className="projets">{projets.map((p) => (
        <li key={p.id}><button type="button" className="projet" onClick={() => { setProjet(p); scrollTo(0, 0); }}><strong>{p.marque.nom || 'Sans nom pour l’instant'}</strong><span>{p.demo ? 'Démonstration, site fictif' : `D’après ${p.carte.hote}`}, {jour(p.date)}</span></button>
          <button type="button" aria-label={`Effacer ${p.marque.nom || p.carte.hote}`} onClick={() => garder(projets.filter((x) => x.id !== p.id))}>Effacer</button></li>))}</ul>
        <p className="note">Cette liste reste sur cet appareil.</p></section>}

      <section><h2>Les règles du jeu</h2><ul className="regles">
        <li>Seules les pages ouvertes à tous sont lues. Si le site refuse les robots ou demande de se connecter, l’analyse s’arrête.</li>
        <li>Le code, les textes, les images, le logo et la marque d’origine ne sont jamais repris.</li>
        <li>Aucun avis, chiffre ou témoignage n’est inventé : ce que vous seul savez reste à compléter.</li>
        <li>Avant un usage commercial, vérifiez que votre nom est libre.</li></ul>
        <p className="note">Méthode en onze étapes inspirée de <a href="https://github.com/Jakeschincariol/replica-skill" rel="noopener">replica-skill</a>, de Jake Schincariol (licence MIT).</p></section>
    </main>
  );
}

function Etape({ n, etat, resume, children, ouverte = false }: { n: number; etat: Etat; resume: string; children?: ReactNode; ouverte?: boolean }) {
  const [nom, titre] = ETAPES[n - 1];
  const tete = <><span className="numero" aria-hidden="true">{etat === 'finie' ? '✓' : n}</span><span className="intitule"><strong>{titre}</strong><span>{resume}</span></span><span className="etat">{ETATS[etat]}</span></>;
  return <li id={`etape-${n}`} className={`etape ${etat}`} data-etape={nom} data-etat={etat}>{children ? <details open={ouverte}><summary>{tete}</summary><div className="contenu">{children}</div></details> : <div className="tete">{tete}</div>}</li>;
}

function Atelier({ projet, modifier, fermer, memoire }: { projet: Projet; modifier: (p: Projet) => void; fermer: () => void; memoire: boolean }) {
  const { carte, marque } = projet;
  const r = useMemo(() => generer(projet), [projet]);
  const controles = useMemo(() => tester(projet, r), [projet, r]);
  const restes = useMemo(() => balayer(projet, r), [projet, r]);
  const lignes = useMemo(() => comparer(carte, r), [carte, r]);
  const plan = useMemo(() => planifier(carte, projet.ameliorations), [carte, projet.ameliorations]);
  const permises = useMemo(() => palettesPermises(carte.style.couleurs), [carte]);
  const [mesure, setMesure] = useState<Awaited<ReturnType<typeof mesurer360>> | null>(null);
  const [page, setPage] = useState('index.html');
  const [message, setMessage] = useState('');
  const cadre = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    let actif = true;
    setMesure(null);
    const t = setTimeout(() => void mesurer360(r).then((m) => { if (actif) setMesure(m); }), 700);
    return () => { actif = false; clearTimeout(t); };
  }, [r]);
  useEffect(() => {
    const ecoute = (ev: MessageEvent) => {
      if (ev.source !== cadre.current?.contentWindow) return;
      if (typeof ev.data?.aller === 'string') { const f = ev.data.aller.split('#')[0]; if (r.fichiers[f]) setPage(f); }
      if (typeof ev.data?.externe === 'string') setMessage('Ce lien sort du site : il marchera une fois le site téléchargé.');
    };
    addEventListener('message', ecoute);
    return () => removeEventListener('message', ecoute);
  }, [r]);
  const apercu = useMemo(() => assembler(r, r.fichiers[page] ? page : 'index.html'), [r, page]);

  const changer = (c: Partial<Marque>) => modifier({ ...projet, marque: { ...marque, ...c }, ...(c.nom !== undefined && !c.nom.trim() ? { marqueValidee: false } : {}) });
  const note = score(lignes);
  const manques = lignes.filter((l) => l.etat !== 'yes');
  const testsOk = controles.every((c) => c.ok) && !!mesure && !mesure.debordent.length;
  const propre = projet.marqueValidee && !!marque.nom.trim() && !restes.length;
  const pret = propre && testsOk;
  const vides = r.aCompleter.filter((a) => !projet.textes[a.cle]?.trim());
  const pageDe = (f: string) => Object.values(PAGES).find((p) => p.fichier === f)?.titre ?? (f === 'presentation.html' ? 'Présentation' : 'Mentions légales');
  const palette = PALETTES.find((p) => p.cle === marque.palette) ?? PALETTES[0];
  const faits = Object.keys(carte.fonctions).filter((f) => f === 'formulaire' || f === 'recherche');

  const rapport = () => {
    const mot = { yes: 'oui', partial: 'en partie', no: 'non' };
    return `# Rapport de recréation : ${marque.nom || 'site sans nom'}\n\nSite étudié : ${carte.hote}${projet.demo ? ' (site fictif de démonstration)' : ''}, le ${jour(carte.date)}.\nCe rapport est pour vous : ne le publiez pas avec le site.\n\n## Score : ${note} sur 100\n\n| Fonction | Présente | Remarque |\n|---|---|---|\n${lignes.map((l) => `| ${l.fonction} | ${mot[l.etat]} | ${l.note} |`).join('\n')}\n\n## Vérifications\n\n${controles.map((c) => `- ${c.nom} : ${c.ok ? 'bon' : 'à corriger'} (${c.detail})`).join('\n')}\n- Téléphone 360 px : ${mesure ? (mesure.debordent.length ? `déborde sur ${mesure.debordent.join(', ')}` : mesure.muettes.length ? 'non mesuré par ce navigateur' : 'aucune page ne déborde') : 'mesure en cours'}\n- Restes du site d'origine : ${restes.length ? restes.map((x) => `${x.quoi} dans ${x.ou}`).join(' ; ') : 'aucun trouvé'}\n- À compléter : ${vides.length}\n`;
  };

  return (
    <main className="atelier">
      <div className="rangee haut"><button type="button" onClick={fermer}>← Un autre site</button></div>
      <h1>{marque.nom.trim() || 'Votre version prend forme'}</h1>
      <p>{projet.demo ? 'Démonstration, d’après La Mie Fictive, une boulangerie qui n’existe pas.' : `D’après ${carte.hote}. Tout ce que vous voyez ci-dessous est neuf.`}</p>
      {!memoire && <p className="carte refus" role="alert">Ce navigateur refuse d’enregistrer : téléchargez votre site avant de fermer la page.</p>}

      <section aria-label="Aperçu de votre site" className="vitrine">
        <label htmlFor="page">Page affichée</label>
        <select id="page" value={page} onChange={(e) => { setPage(e.target.value); setMessage(''); }}>{Object.keys(r.fichiers).filter((f) => f.endsWith('.html')).map((f) => <option key={f} value={f}>{pageDe(f)}</option>)}</select>
        <iframe ref={cadre} title={`Aperçu : ${pageDe(page)}`} sandbox="allow-scripts allow-forms" srcDoc={apercu} />
        <p className="attente" role="status">{message}</p>
      </section>

      <h2>Les onze étapes</h2>
      <ol className="etapes">
        <Etape n={1} etat="finie" resume={`${carte.pages.length} page${carte.pages.length > 1 ? 's' : ''} lue${carte.pages.length > 1 ? 's' : ''}`}>
          <ul>{carte.pages.map((p) => <li key={p.type}><strong>{PAGES[p.type]?.titre ?? p.type}</strong> : {p.sections.map((s) => SECTIONS[s.type].toLowerCase()).join(', ') || 'aucune section reconnue'}</li>)}</ul>
          {carte.pages_ignorees > 0 && <p>{carte.pages_ignorees} page(s) laissée(s) de côté : le site ne permet pas de les lire.</p>}
          {!carte.pages[0].mobile && <p>La page d’origine n’est pas prévue pour le téléphone. La vôtre l’est.</p>}
          {carte.conditions && <p><a href={carte.conditions} target="_blank" rel="noopener noreferrer">Lire les conditions du site d’origine</a></p>}
        </Etape>
        <Etape n={2} etat="finie" resume={`${plan.length} pages, plus les mentions légales`}><ul>{plan.map((p) => <li key={p.type}><strong>{PAGES[p.type].titre}</strong> : {['accueil', ...p.sections.map((s) => SECTIONS[s.type].toLowerCase())].slice(p.sections.length ? 1 : 0).join(', ')}</li>)}</ul><p>Des pages simples, sans base de données : elles marchent chez tous les hébergeurs.</p></Etape>
        <Etape n={3} etat="finie" resume={`Palette ${palette.nom}, police ${carte.style.police.startsWith('classique') ? 'classique' : 'moderne'}`}><p>Seul le genre de la police est gardé. Les couleurs trop proches de celles d’origine sont écartées.</p></Etape>
        <Etape n={4} etat="finie" resume={`${Object.keys(r.fichiers).length} fichiers écrits`} />
        <Etape n={5} etat="finie" resume={faits.length || plan.some((p) => p.sections.some((s) => s.type === 'contact')) ? 'Version simple, sans serveur' : 'Rien à brancher'}><p>Le formulaire prépare un message dans la messagerie du visiteur{marque.email.trim() ? '' : ' dès que vous donnez votre e-mail à l’étape 9'}. Les comptes et les paiements demandent un serveur : ils ne sont pas simulés.</p></Etape>
        <Etape n={6} etat={!mesure ? 'cours' : testsOk ? 'finie' : 'bloquee'} resume={!mesure ? 'Ouverture des pages en 360 px' : testsOk ? (mesure.muettes.length ? 'Tout est bon, sauf la largeur, non mesurée' : 'Tout est bon') : 'Un point à revoir'}>
          <ul>{controles.map((c) => <li key={c.nom}><strong>{c.nom}</strong> : {c.detail}</li>)}<li><strong>Téléphone</strong> : {!mesure ? 'mesure en cours' : mesure.debordent.length ? `déborde sur ${mesure.debordent.join(', ')}` : mesure.muettes.length ? 'votre navigateur n’a pas permis de mesurer les pages ; regardez-les dans l’aperçu' : `${mesure.pages} pages ouvertes en 360 px, aucune ne déborde`}</li></ul>
        </Etape>
        <Etape n={7} etat="finie" resume={`${String(note).replace('.', ',')} sur 100`}>
          {manques.length ? <><p>Ce qui manque encore :</p><ul>{manques.map((l) => <li key={l.zone + l.fonction}><strong>{l.fonction}</strong>, {l.etat === 'no' ? 'absent' : 'en partie'}{l.note && ` : ${l.note}`}</li>)}</ul></> : <p>Chaque fonction repérée est présente.</p>}
          <p className="note">Le score compte les fonctions, pas la ressemblance.</p>
        </Etape>
        <Etape n={8} etat="finie" resume={`${projet.ameliorations.length} amélioration${projet.ameliorations.length > 1 ? 's' : ''} choisie${projet.ameliorations.length > 1 ? 's' : ''}`} ouverte>
          <p>Conseils généraux : aucun avis de client n’a été consulté pour ce site.</p>
          {AMELIORATIONS.map((a) => <label className="coche" key={a.cle}><input type="checkbox" checked={projet.ameliorations.includes(a.cle)} onChange={(e) => modifier({ ...projet, ameliorations: e.target.checked ? [...projet.ameliorations, a.cle] : projet.ameliorations.filter((x) => x !== a.cle) })} /><span><strong>{a.nom}</strong><br />{a.pourquoi}</span></label>)}
        </Etape>
        <Etape n={9} etat={propre ? 'finie' : restes.length && projet.marqueValidee ? 'bloquee' : 'vous'} resume={propre ? 'Aucun reste du site d’origine' : restes.length && projet.marqueValidee ? 'Il reste une trace de l’origine' : 'Donnez un nom à votre site'} ouverte>
          <form onSubmit={(e) => { e.preventDefault(); if (marque.nom.trim()) modifier({ ...projet, marqueValidee: true }); }}>
            <Champ id="nom" nom="Nom de votre site" valeur={marque.nom} changer={(nom) => changer({ nom })} />
            <Champ id="activite" nom="Votre activité" aide="Exemple : boulangerie artisanale" valeur={marque.activite} changer={(activite) => changer({ activite })} />
            <Champ id="phrase" nom="Une phrase pour vous présenter" valeur={marque.phrase} changer={(phrase) => changer({ phrase })} />
            <Champ id="ville" nom="Votre ville" valeur={marque.ville} changer={(ville) => changer({ ville })} />
            <Champ id="telephone" nom="Votre téléphone" type="tel" valeur={marque.telephone} changer={(telephone) => changer({ telephone })} />
            <Champ id="email" nom="Votre e-mail" type="email" aide="Il sera visible sur le site." valeur={marque.email} changer={(email) => changer({ email })} />
            <fieldset><legend>Vos couleurs</legend><div className="palettes">{permises.map((p) => <label key={p.cle}><input type="radio" name="palette" checked={marque.palette === p.cle} onChange={() => changer({ palette: p.cle })} /><span className="pastille" style={{ background: `linear-gradient(90deg, ${p.accent} 60%, ${p.doux} 60%)` }} />{p.nom}</label>)}</div></fieldset>
            <button className="principal" disabled={!marque.nom.trim()}>{projet.marqueValidee ? 'Marque enregistrée' : 'C’est ma marque'}</button>
          </form>
          {restes.length > 0 && <div className="carte refus" role="alert"><div><strong>À changer avant de télécharger</strong><ul>{restes.map((x) => <li key={x.quoi}>{x.quoi}, dans {x.ou}</li>)}</ul></div></div>}
          <p>Votre nom est-il libre ? Vérifiez les marques sur <a href="https://data.inpi.fr" target="_blank" rel="noopener noreferrer">data.inpi.fr</a> et <a href="https://www.tmdn.org/tmview/" target="_blank" rel="noopener noreferrer">TMview</a>. L’application ne le fait pas à votre place.</p>
          <details className="textes"><summary>Vos textes : {vides.length ? `${vides.length} à compléter` : 'tout est rempli'}</summary><div>{r.aCompleter.map((a) => <Champ key={a.cle} id={`t-${a.cle}`} nom={a.invite.charAt(0).toUpperCase() + a.invite.slice(1)} valeur={projet.textes[a.cle] ?? ''} changer={(v) => modifier({ ...projet, textes: { ...projet.textes, [a.cle]: v } })} />)}</div></details>
        </Etape>
        <Etape n={10} etat={propre ? 'finie' : 'attente'} resume={propre ? 'Page de présentation prête' : 'Après votre marque'}>{propre && <button type="button" onClick={() => { setPage('presentation.html'); document.querySelector('.vitrine')?.scrollIntoView(); }}>Voir la présentation</button>}</Etape>
        <Etape n={11} etat={pret ? 'vous' : 'attente'} resume={pret ? 'Votre site est prêt à télécharger' : 'Quand tout est vérifié'} ouverte>
          <div className="livraison"><img src={pret ? './octet-bravo.webp' : './octet-engrenage.webp'} width="112" height="112" alt="" />
            <div><button type="button" className="principal" disabled={!pret} onClick={() => telecharger(zipper(r.fichiers), `${fichierDe(marque.nom)}.zip`)}>Télécharger mon site</button>
              <button type="button" onClick={() => telecharger(new Blob([rapport()], { type: 'text/markdown' }), 'rapport-de-recreation.md')}>Télécharger le rapport</button></div></div>
          {pret && vides.length > 0 && <p>Il reste {vides.length} textes à compléter. Ils sont signalés entre crochets dans les pages.</p>}
          <p>Le fichier LISEZ-MOI explique la mise en ligne chez votre hébergeur. Pour la montrer sur alphabette.eu, <a href="https://alphabette.eu/soumettre/">proposez-la au Laboratoire</a> : chaque site y est relu avant d’être publié.</p>
          <p className="note">Vous êtes responsable de l’usage de ce site.</p>
        </Etape>
      </ol>
    </main>
  );
}

function Champ({ id, nom, valeur, changer, aide, type = 'text' }: { id: string; nom: string; valeur: string; changer: (v: string) => void; aide?: string; type?: string }) {
  return <div className="champ"><label htmlFor={id}>{nom}</label>{aide && <span id={`${id}-aide`} className="note">{aide}</span>}<input id={id} type={type} value={valeur} maxLength={300} aria-describedby={aide ? `${id}-aide` : undefined} onChange={(e) => changer(e.target.value)} /></div>;
}
