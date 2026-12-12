import { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  FileSearch,
  FileText,
  GitCompare,
  Printer,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { GLOSSARY_ITEMS } from '../data/glossary';
import {
  analyzeLocalDocument,
  compareLobbyTexts,
  generateCadaLetter,
} from '../utils/localTools';

interface ToolboxTabProps {
  onLookupSiren: (siren: string) => void;
}

type ToolSubTab = 'analyseur' | 'comparateur' | 'cada' | 'glossaire' | 'waserman';

import { octet, useOctetTap } from '../utils/octet';

const USAGE_OUTILS: Record<ToolSubTab, string> = {
  analyseur: 'L’analyseur repère dates, montants et numéros dans votre texte, sur votre appareil.',
  comparateur: 'Le comparateur montre les passages communs à deux textes : une ressemblance ne prouve rien.',
  cada: 'Ce modèle sert à demander un document administratif : relisez-le avant envoi.',
  glossaire: 'Le glossaire explique les mots de la finance en français courant.',
  waserman: 'Cette fiche résume la protection des lanceurs d’alerte : vérifiez le texte officiel.',
};

export function ToolboxTab({ onLookupSiren }: ToolboxTabProps) {
  const [subTab, setSubTab] = useState<ToolSubTab>('analyseur');

  useOctetTap(() => ({ term: 'Boîte à outils', plainText: USAGE_OUTILS[subTab] }));
  const traitementLocal = () => {
    octet({ type: 'loading', label: 'Traitement sur votre appareil', source: 'local' });
    window.setTimeout(() => octet({ type: 'idle' }), 600);
  };

  // 1. Document analyzer
  const [docText, setDocText] = useState('');
  const [uploadedName, setUploadedName] = useState('');
  const docAnalysis = useMemo(() => analyzeLocalDocument(docText), [docText]);

  // 2. Anti-lobby comparator
  const [publicText, setPublicText] = useState('');
  const [lobbyText, setLobbyText] = useState('');
  const comparison = useMemo(
    () => (publicText.trim() && lobbyText.trim() ? compareLobbyTexts(publicText, lobbyText) : null),
    [publicText, lobbyText],
  );

  // 3. CADA letter
  const [cadaExp, setCadaExp] = useState('');
  const [cadaAddr, setCadaAddr] = useState('');
  const [cadaAdmin, setCadaAdmin] = useState('');
  const [cadaObjet, setCadaObjet] = useState('');
  const [cadaPeriode, setCadaPeriode] = useState('');
  const [cadaFormat, setCadaFormat] = useState('par voie électronique (PDF ou CSV ouvert, sans frais)');
  const [copiedCada, setCopiedCada] = useState(false);

  const cadaLetter = useMemo(
    () =>
      generateCadaLetter({
        expediteur: cadaExp,
        adresseExpediteur: cadaAddr,
        administration: cadaAdmin,
        objetDocument: cadaObjet,
        periode: cadaPeriode,
        formatPrefere: cadaFormat,
      }),
    [cadaExp, cadaAddr, cadaAdmin, cadaObjet, cadaPeriode, cadaFormat],
  );

  // 4. Glossary search
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    if (!q) return GLOSSARY_ITEMS;
    return GLOSSARY_ITEMS.filter(
      (g) =>
        g.terme.toLowerCase().includes(q) ||
        g.enUnePhrase.toLowerCase().includes(q) ||
        g.exempleConcret.toLowerCase().includes(q),
    );
  }, [glossaryQuery]);

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    traitementLocal();
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDocText(reader.result.slice(0, 150000));
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  async function handleCopyCada() {
    try {
      await navigator.clipboard.writeText(cadaLetter);
      setCopiedCada(true);
      setTimeout(() => setCopiedCada(false), 2500);
    } catch {
      // Clipboard fallback ignored gracefully
    }
  }

  const TOOLS: { id: ToolSubTab; label: string; icon: typeof FileSearch }[] = [
    { id: 'analyseur', label: 'Analyseur local', icon: FileSearch },
    { id: 'comparateur', label: 'Comparateur anti-lobby', icon: GitCompare },
    { id: 'cada', label: 'Lettre CADA', icon: FileText },
    { id: 'glossaire', label: 'Anti-jargon (20)', icon: BookOpen },
    { id: 'waserman', label: 'Loi Waserman', icon: ShieldCheck },
  ];

  return (
    <section aria-label="Boîte à outils 100 % locale" className="space-y-6">
      <div className="space-y-1 pb-4 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
        <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent-text)' }}>
          100 % local · Fonctionne sans clé API et sans aucun envoi serveur
        </p>
        <h2 className="font-editorial text-2xl sm:text-3xl font-bold">
          Boîte à outils d’investigation citoyenne
        </h2>
        <p className="text-sm sm:text-base max-w-3xl" style={{ color: 'var(--text-secondary)' }}>
          Cinq outils autonomes exécutés uniquement dans votre navigateur : analyse de documents, comparaison de textes par 4-grammes, courrier légal CADA, traducteur financier et guide lanceur d’alerte.
        </p>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Choisir un outil local">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const active = subTab === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(tool.id)}
              className="min-h-[48px] px-4 py-2.5 rounded-md text-sm font-semibold border inline-flex items-center gap-2 cursor-pointer"
              style={
                active
                  ? { backgroundColor: 'var(--accent)', color: '#FFFFFF', borderColor: 'var(--accent)' }
                  : { backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', borderColor: 'var(--border-hairline)' }
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tool.label}</span>
            </button>
          );
        })}
      </div>

      {/* TOOL 1 — ANALYSEUR LOCAL DE DOCUMENTS */}
      {subTab === 'analyseur' && (
        <div className="app-surface border rounded-md p-5 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-editorial text-xl font-bold">Analyseur local de documents</h3>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Collez un texte ou importez un fichier (<code>.txt</code>, <code>.csv</code>, <code>.json</code>, <code>.md</code>) pour extraire instantanément montants, SIREN/SIRET cliquables, juridictions sensibles et mots-clés financiers.
              </p>
            </div>
            <label className="app-btn-secondary px-4 py-2.5 rounded-md text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Importer un fichier</span>
              <input
                type="file"
                accept=".txt,.csv,.json,.md"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
          </div>

          {uploadedName && (
            <p className="text-xs font-mono-num" style={{ color: 'var(--accent-text)' }}>
              Fichier chargé localement : {uploadedName}
            </p>
          )}

          <div className="space-y-2">
            <textarea
              rows={6}
              value={docText}
              onChange={(e) => setDocText(e.target.value)}
              placeholder="Collez ici un extrait de rapport annuel, un contrat public, un bilan ou une délibération... (Ex. : La société SIREN 320252489 a versé 12,5 M€ de redevances de marque à sa filiale au Luxembourg et signé un sale & leaseback de 45 millions d'euros.)"
              className="app-input w-full p-3.5 rounded-md text-sm"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setDocText(
                    "Extrait de test local : La holding SIREN 552081317 et sa filiale SIREN 320252489 ont conclu un contrat de conseil de 4,8 M€ sans mise en concurrence, suivi d'un avenant de 1,2 M€. Par ailleurs, 18 millions d'euros de redevances intragroupe et management fees ont été facturés via le Luxembourg et le Delaware, tandis qu'une opération de sale & leaseback immobilier de 65 M€ a été structurée en LBO.",
                  )
                }
                className="min-h-[48px] px-3 py-1.5 rounded-sm border text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
              >
                Charger un extrait de démonstration
              </button>
              {docText && (
                <button
                  type="button"
                  onClick={() => {
                    setDocText('');
                    setUploadedName('');
                  }}
                  className="min-h-[48px] px-3 py-1.5 rounded-sm border text-xs font-semibold cursor-pointer"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  Vider
                </button>
              )}
            </div>
          </div>

          {docText.trim() && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {/* Amounts */}
              <div className="app-subtle border rounded-md p-4 space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
                  Montants détectés ({docAnalysis.amounts.length})
                </h4>
                {docAnalysis.amounts.length > 0 ? (
                  <ul className="flex flex-wrap gap-2">
                    {docAnalysis.amounts.map((a, i) => (
                      <li
                        key={i}
                        className="font-mono-num text-xs font-semibold px-2.5 py-1 rounded-sm border"
                        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
                      >
                        {a}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Aucun montant en € repéré.</p>
                )}
              </div>

              {/* Clickable SIREN/SIRET */}
              <div className="app-subtle border rounded-md p-4 space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
                  SIREN / SIRET cliquables ({docAnalysis.sirens.length})
                </h4>
                {docAnalysis.sirens.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {docAnalysis.sirens.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => onLookupSiren(s.slice(0, 9))}
                        className="min-h-[48px] px-3 py-1.5 rounded-sm border font-mono-num text-xs font-semibold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent-text)',
                          borderColor: 'var(--accent-border)',
                        }}
                      >
                        {s} → API Entreprises
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Aucun numéro SIREN (9 chiffres) ou SIRET (14 chiffres) détecté.
                  </p>
                )}
              </div>

              {/* Jurisdictions */}
              <div className="app-subtle border rounded-md p-4 space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
                  Juridictions offshore / sensibles ({docAnalysis.jurisdictions.length})
                </h4>
                {docAnalysis.jurisdictions.length > 0 ? (
                  <ul className="space-y-1 text-sm">
                    {docAnalysis.jurisdictions.map((j) => (
                      <li key={j.name} className="flex justify-between">
                        <span>{j.name}</span>
                        <span className="font-mono-num font-semibold">×{j.count}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Aucune juridiction sensible détectée dans ce texte.
                  </p>
                )}
              </div>

              {/* Financial Keywords */}
              <div className="app-subtle border rounded-md p-4 space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
                  Mots-clés de montages financiers ({docAnalysis.keywords.length})
                </h4>
                {docAnalysis.keywords.length > 0 ? (
                  <ul className="space-y-1 text-sm">
                    {docAnalysis.keywords.map((k) => (
                      <li key={k.term} className="flex justify-between">
                        <span>{k.term}</span>
                        <span className="font-mono-num font-semibold">×{k.count}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Aucun mot-clé financier sensible repéré.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TOOL 2 — COMPARATEUR ANTI-LOBBY (4-GRAMMES) */}
      {subTab === 'comparateur' && (
        <div className="app-surface border rounded-md p-5 sm:p-7 space-y-5">
          <div>
            <h3 className="font-editorial text-xl font-bold">
              Comparateur anti-lobby (n-grammes de 4 mots)
            </h3>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Comparez un texte public (amendement, exposé des motifs, décret) avec une note de lobby ou un document privé. L’algorithme local repère toutes les séquences identiques de 4 mots consécutifs et calcule le taux réel de recouvrement.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setPublicText(
                "Le présent amendement vise à préserver la compétitivité des acteurs européens du capital-investissement en excluant du champ de la nouvelle taxe les véhicules de continuation détenus depuis plus de six ans afin d'éviter une distorsion de concurrence sur les marchés internationaux.",
              );
              setLobbyText(
                "Note sectorielle : Il est indispensable de préserver la compétitivité des acteurs européens du capital-investissement. Nous recommandons une exemption excluant du champ de la nouvelle taxe les véhicules de continuation détenus depuis plus de six ans, ce qui permettra d'éviter une distorsion de concurrence sur les marchés internationaux.",
              );
            }}
            className="min-h-[48px] px-3.5 py-2 rounded-sm border text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
          >
            Charger un exemple de comparaison
          </button>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">Texte public (amendement, rapport, décret)</span>
              <textarea
                rows={6}
                value={publicText}
                onChange={(e) => setPublicText(e.target.value)}
                placeholder="Collez le texte public ici..."
                className="app-input w-full p-3.5 rounded-md text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">Document lobby / note privée</span>
              <textarea
                rows={6}
                value={lobbyText}
                onChange={(e) => setLobbyText(e.target.value)}
                placeholder="Collez la note de lobby ou le document privé ici..."
                className="app-input w-full p-3.5 rounded-md text-sm"
              />
            </label>
          </div>

          {comparison && (
            <div className="space-y-4 pt-3 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Taux de recouvrement (séquences de 4 mots)
                  </span>
                  <p className="font-mono-num text-3xl font-bold" style={{ color: 'var(--accent-text)' }}>
                    {comparison.overlapPct.toFixed(1).replace('.', ',')} %
                  </p>
                </div>
                <p className="font-mono-num text-xs" style={{ color: 'var(--text-muted)' }}>
                  {comparison.matchedNgramsCount} / {comparison.totalPublicNgrams} séquences de 4 mots identiques
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="app-subtle border rounded-md p-4 space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider">Texte public (passages communs surlignés)</h4>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {comparison.publicSegments.map((seg, i) =>
                      seg.matched ? (
                        <mark
                          key={i}
                          className="px-0.5 rounded-sm font-semibold"
                          style={{ backgroundColor: 'var(--highlight-bg)', color: 'var(--highlight-text)' }}
                        >
                          {seg.text}
                        </mark>
                      ) : (
                        <span key={i}>{seg.text}</span>
                      ),
                    )}
                  </p>
                </div>
                <div className="app-subtle border rounded-md p-4 space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider">Document lobby (passages communs surlignés)</h4>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {comparison.lobbySegments.map((seg, i) =>
                      seg.matched ? (
                        <mark
                          key={i}
                          className="px-0.5 rounded-sm font-semibold"
                          style={{ backgroundColor: 'var(--highlight-bg)', color: 'var(--highlight-text)' }}
                        >
                          {seg.text}
                        </mark>
                      ) : (
                        <span key={i}>{seg.text}</span>
                      ),
                    )}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TOOL 3 — GÉNÉRATEUR DE LETTRE CADA */}
      {subTab === 'cada' && (
        <div className="app-surface border rounded-md p-5 sm:p-7 space-y-5">
          <div>
            <h3 className="font-editorial text-xl font-bold">
              Générateur de lettre CADA (CRPA art. L.300-1, L.311-1, L.311-6)
            </h3>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Tout citoyen peut demander gratuitement à une administration la communication d’un contrat, d’une subvention ou d’une étude payée par l’impôt.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-sm font-semibold">Votre nom / organisation</span>
              <input
                type="text"
                value={cadaExp}
                onChange={(e) => setCadaExp(e.target.value)}
                placeholder="Prénom Nom"
                className="app-input w-full px-3.5 py-2.5 rounded-md text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-semibold">Votre adresse ou courriel</span>
              <input
                type="text"
                value={cadaAddr}
                onChange={(e) => setCadaAddr(e.target.value)}
                placeholder="contact@exemple.fr"
                className="app-input w-full px-3.5 py-2.5 rounded-md text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-semibold">Administration destinataire</span>
              <input
                type="text"
                value={cadaAdmin}
                onChange={(e) => setCadaAdmin(e.target.value)}
                placeholder="Ex. : Ministère de l’Économie, Mairie de..., ARS..."
                className="app-input w-full px-3.5 py-2.5 rounded-md text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm font-semibold">Période / référence</span>
              <input
                type="text"
                value={cadaPeriode}
                onChange={(e) => setCadaPeriode(e.target.value)}
                placeholder="Ex. : Années 2023–2025 / Marché n°..."
                className="app-input w-full px-3.5 py-2.5 rounded-md text-sm"
              />
            </label>
            <label className="block space-y-1 md:col-span-2">
              <span className="text-sm font-semibold">Documents administratifs demandés (soyez précis)</span>
              <input
                type="text"
                value={cadaObjet}
                onChange={(e) => setCadaObjet(e.target.value)}
                placeholder="Ex. : Contrat complet, annexes financières, bons de commande et livrable final de la mission de conseil..."
                className="app-input w-full px-3.5 py-2.5 rounded-md text-sm"
              />
            </label>
            <label className="block space-y-1 md:col-span-2">
              <span className="text-sm font-semibold">Mode de transmission souhaité</span>
              <input
                type="text"
                value={cadaFormat}
                onChange={(e) => setCadaFormat(e.target.value)}
                className="app-input w-full px-3.5 py-2.5 rounded-md text-sm"
              />
            </label>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold">Courrier prêt à envoyer</h4>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyCada}
                  className="app-btn-primary px-4 py-2 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedCada ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedCada ? 'Copié dans le presse-papiers' : 'Copier la lettre'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="app-btn-secondary px-4 py-2 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimer</span>
                </button>
              </div>
            </div>

            <pre
              className="app-subtle border rounded-md p-4 sm:p-5 text-sm whitespace-pre-wrap font-sans leading-relaxed"
              style={{ color: 'var(--text-primary)' }}
            >
              {cadaLetter}
            </pre>
          </div>
        </div>
      )}

      {/* TOOL 4 — TRADUCTEUR ANTI-JARGON (20 FICHES) */}
      {subTab === 'glossaire' && (
        <div className="space-y-4">
          <div className="app-surface border rounded-md p-5 space-y-3">
            <h3 className="font-editorial text-xl font-bold">
              Traducteur anti-jargon financier & juridique ({GLOSSARY_ITEMS.length} fiches)
            </h3>
            <input
              type="search"
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
              placeholder="Filtrer un terme (ex. : LBO, CJIP, RBE, Sale & Leaseback, Pantouflage, Waserman)..."
              aria-label="Filtrer le traducteur anti-jargon"
              className="app-input w-full px-3.5 py-2.5 rounded-md text-base"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredGlossary.map((g) => (
              <article key={g.id} className="app-surface border rounded-md p-5 space-y-3">
                <h4 className="font-editorial text-lg font-bold" style={{ color: 'var(--accent-text)' }}>
                  {g.terme}
                </h4>
                <div className="space-y-2 text-sm leading-relaxed">
                  <p>
                    <strong>En 1 phrase :</strong> {g.enUnePhrase}
                  </p>
                  <p style={{ color: 'var(--text-secondary)' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>Exemple concret :</strong> {g.exempleConcret}
                  </p>
                  <p style={{ color: 'var(--text-secondary)' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>Pourquoi c’est surveillé :</strong>{' '}
                    {g.pourquoiSurveille}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TOOL 5 — BOUSSOLE LÉGALE LANCEURS D'ALERTE (LOI WASERMAN) */}
      {subTab === 'waserman' && (
        <div className="app-surface border rounded-md p-5 sm:p-7 space-y-6">
          <div className="space-y-1">
            <h3 className="font-editorial text-2xl font-bold">
              Boussole légale des lanceurs d’alerte (Loi Waserman du 21 mars 2022)
            </h3>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Information pédagogique générale 100 % locale (ne remplace pas l’avis d’un avocat spécialisé).
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
              Les 4 conditions légales pour être protégé
            </h4>
            <ol className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              {[
                {
                  t: '1. Être une personne physique',
                  d: "Un individu (salarié, agent public, ancien salarié, prestataire, actionnaire ou citoyen), pas une personne morale.",
                },
                {
                  t: '2. Agir de bonne foi et sans contrepartie financière',
                  d: "Avoir des motifs raisonnables de croire les faits exacts et ne pas monnayer l'alerte.",
                },
                {
                  t: '3. Signaler un fait grave',
                  d: "Un crime, un délit, une violation de la loi ou un préjudice grave pour l'intérêt général (ex. fraude fiscale, corruption, détournement d'aides).",
                },
                {
                  t: '4. Respecter les canaux (interne OU externe direct)',
                  d: "Depuis la loi Waserman de 2022, vous n'êtes plus obligé de prévenir votre employeur d'abord : vous pouvez saisir directement une autorité externe compétente.",
                },
              ].map((cond) => (
                <li key={cond.t} className="app-subtle border rounded-md p-4 space-y-1">
                  <strong className="block">{cond.t}</strong>
                  <span style={{ color: 'var(--text-secondary)' }}>{cond.d}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            <h4 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
              Hygiène numérique indispensable avant tout signalement
            </h4>
            <ul className="space-y-2 text-sm list-disc pl-5" style={{ color: 'var(--text-secondary)' }}>
              <li>
                <strong>Ne jamais utiliser un ordinateur, téléphone, messagerie ou réseau Wi-Fi professionnel</strong> pour consulter des guides, préparer un dossier ou contacter un tiers.
              </li>
              <li>
                <strong>Nettoyer les métadonnées des fichiers</strong> (auteur Word/Excel/PDF, numéro de série d’imprimante ou points jaunes invisibles sur les impressions couleur de bureau).
              </li>
              <li>
                <strong>Conserver les preuves datées hors de l’entreprise</strong> et noter chronologiquement chaque fait sans violer inutilement le secret de la défense nationale ou le secret médical.
              </li>
              <li>
                <strong>Solliciter un accompagnement juridique gratuit</strong> auprès de la Maison des Lanceurs d’Alerte ou du Défenseur des droits avant toute divulgation publique à la presse.
              </li>
            </ul>
          </div>

          <div className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            <h4 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
              Autorités officielles & structures d’aide
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  label: 'Défenseur des droits',
                  desc: 'Orientation officielle, certification du statut et protection contre les représailles.',
                  url: 'https://www.defenseurdesdroits.fr/fr/lanceurs-dalerte',
                },
                {
                  label: 'Maison des Lanceurs d’Alerte',
                  desc: 'Accompagnement juridique, technique et psychologique associatif indépendant.',
                  url: 'https://mlalerte.org/',
                },
                {
                  label: 'Parquet National Financier / AFA',
                  desc: 'Signalement des faits de corruption, fraude fiscale aggravée et détournement de fonds publics.',
                  url: 'https://www.agence-francaise-anticorruption.gouv.fr/',
                },
              ].map((link) => (
                <a
                  key={link.label}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] app-subtle border rounded-md p-4 flex flex-col justify-between gap-2 hover:border-[var(--accent-text)]"
                >
                  <div>
                    <span className="text-sm font-bold block">{link.label}</span>
                    <span className="text-xs block mt-1" style={{ color: 'var(--text-muted)' }}>
                      {link.desc}
                    </span>
                  </div>
                  <span className="text-xs font-semibold inline-flex items-center gap-1" style={{ color: 'var(--accent-text)' }}>
                    <span>Ouvrir le site officiel</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
