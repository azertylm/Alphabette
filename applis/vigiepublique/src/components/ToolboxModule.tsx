import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  GitCompareArrows,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  FINANCIAL_GLOSSARY,
  WASERMAN_STEPS,
  WHISTLEBLOWER_AUTHORITIES,
} from '../data/glossary';
import { compareTextsLocal } from '../utils/textCompare';
import { downloadPrintableHtml } from '../utils/exportHtml';

type ToolSubTab = 'glossaire' | 'cada' | 'comparateur' | 'lanceur';

import { octet, useOctetTap, RAPPEL_EXPORT } from '../utils/octet';

export function ToolboxModule() {
  useOctetTap(() => ({ term: 'Outils', plainText: 'Tout ce que vous faites ici reste sur votre appareil : rien n’est envoyé.' }));
  const [subTab, setSubTab] = useState<ToolSubTab>('glossaire');

  // Glossaire state
  const [glossaryQuery, setGlossaryQuery] = useState('');

  // CADA state
  const [cadaAdmin, setCadaAdmin] = useState('');
  const [cadaAddress, setCadaAddress] = useState('');
  const [cadaDocument, setCadaDocument] = useState('');
  const [cadaPeriod, setCadaPeriod] = useState('');
  const [cadaFormat, setCadaFormat] = useState('électronique dans un standard ouvert et réutilisable (PDF non scanné, CSV ou tableur)');
  const [cadaSenderName, setCadaSenderName] = useState('');
  const [cadaSenderContact, setCadaSenderContact] = useState('');
  const [copiedCada, setCopiedCada] = useState(false);

  // Comparateur state
  const [textA, setTextA] = useState('');
  const [textB, setTextB] = useState('');
  const [windowSize, setWindowSize] = useState(4);

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    if (!q) return FINANCIAL_GLOSSARY;
    return FINANCIAL_GLOSSARY.filter(
      (entry) =>
        entry.term.toLowerCase().includes(q) ||
        (entry.aka && entry.aka.toLowerCase().includes(q)) ||
        entry.plainDefinition.toLowerCase().includes(q)
    );
  }, [glossaryQuery]);

  const todayFr = useMemo(
    () =>
      new Intl.DateTimeFormat('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date()),
    []
  );

  const generatedCadaLetter = useMemo(() => {
    const admin = cadaAdmin.trim() || '[Nom de l’administration, ministère, collectivité ou organisme public]';
    const addr = cadaAddress.trim() || '[Adresse postale ou courriel du service / PRADA]';
    const doc = cadaDocument.trim() || '[Désignation précise du ou des documents administratifs demandés]';
    const period = cadaPeriod.trim() ? ` (période / référence : ${cadaPeriod.trim()})` : '';
    const sender = cadaSenderName.trim() || '[Votre nom et prénom]';
    const contact = cadaSenderContact.trim() || '[Votre adresse postale et/ou courriel]';

    return `${sender}
${contact}

À l’attention de : ${admin}
${addr}

Fait le ${todayFr}

Objet : Demande de communication de document administratif (articles L.300-1 et L.311-1 du Code des relations entre le public et l’administration)

Madame, Monsieur,

En application des articles L.300-1, L.311-1 et suivants du Code des relations entre le public et l’administration (CRPA), j’ai l’honneur de solliciter la communication du document administratif suivant :

— ${doc}${period}.

Conformément à l’article L.311-9 du même code, je souhaite recevoir cette communication par voie ${cadaFormat}.

Dans l’hypothèse où certaines mentions de ce document relèveraient d’un secret protégé par les articles L.311-5 ou L.311-6 du CRPA, je vous remercie de bien vouloir procéder à leur occultation partielle et de me communiquer le reste du document, conformément à l’article L.311-7 du CRPA.

Si ce document n’est pas détenu par votre service, je vous remercie de transmettre la présente demande à l’administration compétente et de m’en informer (article L.114-2 du CRPA).

Je vous rappelle qu’en application de l’article R.311-12 du CRPA, le silence gardé pendant un mois à compter de la réception de la présente vaut décision implicite de refus susceptible de saisine de la Commission d’accès aux documents administratifs (CADA).

Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.

${sender}`;
  }, [cadaAdmin, cadaAddress, cadaDocument, cadaPeriod, cadaFormat, cadaSenderName, cadaSenderContact, todayFr]);

  const handleCopyCada = async () => {
    try {
      await navigator.clipboard.writeText(generatedCadaLetter);
      setCopiedCada(true);
      window.setTimeout(() => setCopiedCada(false), 2000);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  const handleDownloadCadaHtml = () => {
    octet({ type: 'deontology', message: RAPPEL_EXPORT });
    const escaped = generatedCadaLetter
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><title>Demande CADA</title><style>body{font-family:Georgia,serif;max-width:740px;margin:40px auto;padding:0 20px;line-height:1.65;color:#111}pre{white-space:pre-wrap;font-family:inherit;font-size:15px}</style></head><body><pre>${escaped}</pre></body></html>`;
    downloadPrintableHtml(`demande-cada-${new Date().toISOString().slice(0, 10)}.html`, html);
  };

  const comparison = useMemo(
    () => compareTextsLocal(textA, textB, windowSize),
    [textA, textB, windowSize]
  );

  const subTabs: { id: ToolSubTab; label: string; icon: React.ReactNode }[] = [
    { id: 'glossaire', label: 'Anti-jargon', icon: <BookOpen className="w-4 h-4 shrink-0" /> },
    { id: 'cada', label: 'Lettre CADA', icon: <FileCheck2 className="w-4 h-4 shrink-0" /> },
    { id: 'comparateur', label: 'Comparateur', icon: <GitCompareArrows className="w-4 h-4 shrink-0" /> },
    { id: 'lanceur', label: 'Loi Waserman', icon: <ShieldAlert className="w-4 h-4 shrink-0" /> },
  ];

  return (
    <div className="space-y-5">
      <section className="vp-card rounded-xl p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold">
            Boîte à outils immédiate (100 % fonctionnelle sans clé IA)
          </h2>
          <p className="text-xs sm:text-sm text-[var(--vp-text-muted)] mt-1">
            Quatre outils autonomes exécutés localement dans votre navigateur, sans serveur ni compte.
          </p>
        </div>

        <div
          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          role="tablist"
          aria-label="Outils immédiats"
        >
          {subTabs.map((t) => {
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(t.id)}
                className={`min-h-[48px] px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 border ${
                  active
                    ? 'vp-btn-primary border-transparent'
                    : 'vp-btn-secondary'
                }`}
              >
                {t.icon}
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 1. TRADUCTEUR ANTI-JARGON FINANCIER */}
      {subTab === 'glossaire' && (
        <section className="space-y-4">
          <div className="vp-card rounded-xl p-4 sm:p-5 space-y-3">
            <h3 className="text-lg font-semibold">Traducteur anti-jargon financier et juridique</h3>
            <p className="text-xs sm:text-sm text-[var(--vp-text-muted)]">
              Explications en français direct des termes utilisés dans les rapports financiers, les
              marchés publics et la justice économique, avec un exemple concret et un réflexe de
              vérification.
            </p>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[var(--vp-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                placeholder="Chercher un terme : LBO, CJIP, HATVP, RBE, SLAPP, sale & leaseback..."
                aria-label="Chercher dans le glossaire anti-jargon"
                className="vp-input w-full min-h-[48px] pl-10 pr-3 rounded-lg text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredGlossary.map((item) => (
              <article key={item.term} className="vp-card rounded-xl p-4 sm:p-5 space-y-3">
                <div>
                  <h4 className="text-base sm:text-lg font-semibold text-[var(--vp-accent-ink)]">
                    {item.term}
                  </h4>
                  {item.aka && (
                    <p className="text-xs text-[var(--vp-text-muted)] mt-0.5">{item.aka}</p>
                  )}
                </div>
                <p className="text-xs sm:text-sm leading-relaxed">{item.plainDefinition}</p>
                <div className="vp-surface-muted p-3 rounded-lg space-y-1.5 text-xs">
                  <p>
                    <strong>Exemple concret :</strong> {item.concreteExample}
                  </p>
                  <p className="text-[var(--vp-text-muted)]">
                    <strong>Ce qu’il faut vérifier :</strong> {item.whatToCheck}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 2. GÉNÉRATEUR DE LETTRE CADA */}
      {subTab === 'cada' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="vp-card rounded-xl p-4 sm:p-5 space-y-4">
            <div>
              <h3 className="text-lg font-semibold">Générateur de demande CADA</h3>
              <p className="text-xs sm:text-sm text-[var(--vp-text-muted)] mt-1">
                Tout citoyen ou journaliste a le droit d’obtenir les documents administratifs publics
                (conventions de subvention, marchés, avenants, études financées par l’argent public)
                sans avoir à justifier d’un intérêt particulier.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="cada-admin" className="block text-xs font-semibold mb-1">
                  Administration ou organisme public visé
                </label>
                <input
                  id="cada-admin"
                  type="text"
                  value={cadaAdmin}
                  onChange={(e) => setCadaAdmin(e.target.value)}
                  placeholder="Ex. Mairie de..., Conseil régional de..., Ministère de l’Économie"
                  className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm"
                />
              </div>

              <div>
                <label htmlFor="cada-address" className="block text-xs font-semibold mb-1">
                  Service / PRADA / Adresse ou courriel
                </label>
                <input
                  id="cada-address"
                  type="text"
                  value={cadaAddress}
                  onChange={(e) => setCadaAddress(e.target.value)}
                  placeholder="Ex. Personne responsable de l’accès aux documents administratifs (PRADA)"
                  className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm"
                />
              </div>

              <div>
                <label htmlFor="cada-doc" className="block text-xs font-semibold mb-1">
                  Document administratif précis demandé
                </label>
                <textarea
                  id="cada-doc"
                  rows={3}
                  value={cadaDocument}
                  onChange={(e) => setCadaDocument(e.target.value)}
                  placeholder="Ex. Convention de subvention et ses annexes signées avec la société X, ainsi que les avenants éventuels"
                  className="vp-input w-full p-3 rounded-lg text-sm"
                />
              </div>

              <div>
                <label htmlFor="cada-period" className="block text-xs font-semibold mb-1">
                  Période ou référence (facultatif)
                </label>
                <input
                  id="cada-period"
                  type="text"
                  value={cadaPeriod}
                  onChange={(e) => setCadaPeriod(e.target.value)}
                  placeholder="Ex. Exercices 2023 à 2025 / Marché BOAMP n°..."
                  className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm"
                />
              </div>

              <div>
                <label htmlFor="cada-format" className="block text-xs font-semibold mb-1">
                  Mode de transmission souhaité
                </label>
                <select
                  id="cada-format"
                  value={cadaFormat}
                  onChange={(e) => setCadaFormat(e.target.value)}
                  className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm"
                >
                  <option value="électronique dans un standard ouvert et réutilisable (PDF non scanné, CSV ou tableur)">
                    Courriel — format ouvert et réutilisable (PDF / CSV)
                  </option>
                  <option value="électronique par courriel (PDF)">
                    Courriel — document PDF
                  </option>
                  <option value="postale (photocopie aux tarifs légaux en vigueur)">
                    Voie postale
                  </option>
                  <option value="de consultation gratuite sur place">
                    Consultation gratuite sur place
                  </option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cada-sender" className="block text-xs font-semibold mb-1">
                    Votre nom / prénom
                  </label>
                  <input
                    id="cada-sender"
                    type="text"
                    value={cadaSenderName}
                    onChange={(e) => setCadaSenderName(e.target.value)}
                    placeholder="Prénom Nom"
                    className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="cada-contact" className="block text-xs font-semibold mb-1">
                    Vos coordonnées (courriel / adresse)
                  </label>
                  <input
                    id="cada-contact"
                    type="text"
                    value={cadaSenderContact}
                    onChange={(e) => setCadaSenderContact(e.target.value)}
                    placeholder="courriel@exemple.fr"
                    className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="vp-card rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-base font-semibold">Modèle prêt à envoyer</h4>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyCada}
                  className="vp-btn-primary min-h-[44px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {copiedCada ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copiedCada ? 'Copié' : 'Copier'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCadaHtml}
                  className="vp-btn-secondary min-h-[44px] px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  Exporter HTML
                </button>
              </div>
            </div>

            <pre className="vp-surface-muted p-4 rounded-lg text-xs sm:text-sm leading-relaxed whitespace-pre-wrap font-sans overflow-x-auto">
              {generatedCadaLetter}
            </pre>

            <p className="text-xs text-[var(--vp-text-muted)]">
              En cas de refus ou de silence après 1 mois, vous pouvez saisir gratuitement la CADA en
              ligne sur{' '}
              <a
                href="https://www.cada.fr/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-[var(--vp-accent-ink)]"
              >
                cada.fr
              </a>
              .
            </p>
          </div>
        </section>
      )}

      {/* 3. COMPARATEUR DE TEXTES 100 % LOCAL */}
      {subTab === 'comparateur' && (
        <section className="space-y-4">
          <div className="vp-card rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold">
                  Comparateur de similitudes entre deux textes (100 % local)
                </h3>
                <p className="text-xs sm:text-sm text-[var(--vp-text-muted)] mt-1">
                  Collez deux documents (par exemple un amendement parlementaire et une note de lobby,
                  ou un cahier des charges et une brochure commerciale) pour repérer automatiquement
                  les séquences identiques sans rien envoyer sur Internet.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="vp-ngram-size" className="text-xs font-semibold">
                  Seuil de séquence :
                </label>
                <select
                  id="vp-ngram-size"
                  value={windowSize}
                  onChange={(e) => setWindowSize(Number(e.target.value))}
                  className="vp-input min-h-[44px] px-2.5 rounded-lg text-xs"
                >
                  <option value={3}>3 mots consécutifs</option>
                  <option value={4}>4 mots consécutifs (recommandé)</option>
                  <option value={5}>5 mots consécutifs (strict)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label htmlFor="compare-a" className="block text-xs font-semibold mb-1.5">
                  Texte A (ex. Amendement, projet de décret, cahier des charges)
                </label>
                <textarea
                  id="compare-a"
                  rows={6}
                  value={textA}
                  onChange={(e) => setTextA(e.target.value)}
                  placeholder="Collez ici le premier texte public..."
                  className="vp-input w-full p-3 rounded-lg text-sm"
                />
              </div>
              <div>
                <label htmlFor="compare-b" className="block text-xs font-semibold mb-1.5">
                  Texte B (ex. Note de position, contribution d’un acteur privé)
                </label>
                <textarea
                  id="compare-b"
                  rows={6}
                  value={textB}
                  onChange={(e) => setTextB(e.target.value)}
                  placeholder="Collez ici le second texte à comparer..."
                  className="vp-input w-full p-3 rounded-lg text-sm"
                />
              </div>
            </div>

            {(textA.trim() || textB.trim()) && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--vp-border)] text-xs sm:text-sm">
                <div className="flex flex-wrap gap-x-5 gap-y-1 font-mono-data">
                  <span>
                    Indice lexical commun : <strong>{comparison.similarityPercent} %</strong>
                  </span>
                  <span>
                    Mots communs dans A : <strong>{comparison.coverageA} %</strong> ({comparison.wordCountA} mots)
                  </span>
                  <span>
                    Mots communs dans B : <strong>{comparison.coverageB} %</strong> ({comparison.wordCountB} mots)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTextA('');
                    setTextB('');
                  }}
                  className="vp-btn-secondary min-h-[40px] px-3 rounded-lg text-xs"
                >
                  Effacer les textes
                </button>
              </div>
            )}
          </div>

          {textA.trim() && textB.trim() && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="vp-card rounded-xl p-4 space-y-2">
                  <h4 className="text-sm font-semibold">Texte A — passages communs surlignés</h4>
                  <div className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words">
                    {comparison.segmentsA.map((seg, i) =>
                      seg.matched ? (
                        <mark
                          key={i}
                          style={{
                            backgroundColor: 'var(--vp-highlight-match)',
                            color: 'var(--vp-highlight-text)',
                          }}
                          className="px-0.5 rounded"
                        >
                          {seg.text}
                        </mark>
                      ) : (
                        <React.Fragment key={i}>{seg.text}</React.Fragment>
                      )
                    )}
                  </div>
                </div>

                <div className="vp-card rounded-xl p-4 space-y-2">
                  <h4 className="text-sm font-semibold">Texte B — passages communs surlignés</h4>
                  <div className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words">
                    {comparison.segmentsB.map((seg, i) =>
                      seg.matched ? (
                        <mark
                          key={i}
                          style={{
                            backgroundColor: 'var(--vp-highlight-match)',
                            color: 'var(--vp-highlight-text)',
                          }}
                          className="px-0.5 rounded"
                        >
                          {seg.text}
                        </mark>
                      ) : (
                        <React.Fragment key={i}>{seg.text}</React.Fragment>
                      )
                    )}
                  </div>
                </div>
              </div>

              {comparison.sharedSequences.length > 0 && (
                <div className="vp-card rounded-xl p-4 space-y-2">
                  <h4 className="text-sm font-semibold">
                    Séquences identiques relevées ({comparison.sharedSequences.length})
                  </h4>
                  <ul className="list-disc pl-5 text-xs sm:text-sm space-y-1">
                    {comparison.sharedSequences.map((seq, idx) => (
                      <li key={idx}>« {seq} »</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* 4. ORIENTATION LANCEURS D'ALERTE (LOI WASERMAN) */}
      {subTab === 'lanceur' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="vp-card rounded-xl p-4 sm:p-5 space-y-4">
            <div>
              <h3 className="text-lg font-semibold">
                Protection des lanceurs d’alerte (Loi Waserman — 21 mars 2022)
              </h3>
              <p className="text-xs sm:text-sm text-[var(--vp-text-muted)] mt-1">
                Guide informatif local (ce texte ne remplace pas le conseil d’un avocat ni du
                Défenseur des droits). Aucune donnée n’est collectée sur cette page.
              </p>
            </div>
            <ol className="space-y-3">
              {WASERMAN_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="vp-surface-muted p-3.5 rounded-lg space-y-1"
                >
                  <p className="text-xs sm:text-sm font-semibold">{item.step}</p>
                  <p className="text-xs text-[var(--vp-text-muted)] leading-relaxed">
                    {item.detail}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          <div className="vp-card rounded-xl p-4 sm:p-5 space-y-4">
            <h3 className="text-lg font-semibold">Autorités externes compétentes (liens officiels)</h3>
            <ul className="space-y-2.5">
              {WHISTLEBLOWER_AUTHORITIES.map((auth) => (
                <li key={auth.name}>
                  <a
                    href={auth.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[56px] p-3.5 rounded-lg border border-[var(--vp-border)] hover:bg-[var(--vp-surface-muted)] flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="text-sm font-semibold text-[var(--vp-accent-ink)] block">
                        {auth.name}
                      </span>
                      <span className="text-xs text-[var(--vp-text-muted)] block mt-0.5">
                        {auth.scope}
                      </span>
                    </div>
                    <ExternalLink className="w-4 h-4 shrink-0 text-[var(--vp-text-muted)] mt-0.5" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
