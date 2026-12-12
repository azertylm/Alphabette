import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Building2,
  Download,
  ExternalLink,
  FileText,
  Scale,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  analyzeLocalDocument,
  buildOfficialLinks,
  decodeEffectif,
  decodeNatureJuridique,
  decodeSectionNaf,
  formatDateFr,
  formatEuro,
  searchBoamp,
  searchEntreprises,
} from '../services/openData';
import { buildFactualContextText, runInvestigationAnalysis } from '../services/aiClient';
import { ficheCorrespondante } from '../data/indexFiches';
import { memoriserTermes, octet, parametre, useOctetTap, RAPPEL_EXPORT } from '../utils/octet';
import { buildSingleDossierHtml, downloadPrintableHtml } from '../utils/exportHtml';
import type {
  AiAnalysisResponse,
  AiConfig,
  BoampNotice,
  DetectorItem,
  EntrepriseRecord,
  InvestigatorProfile,
  LocalDocumentAnalysis,
  SavedDossierNote,
  TransparencyLogEntry,
} from '../types';

interface InvestigationModuleProps {
  aiConfig: AiConfig;
  activeDetector: DetectorItem | null;
  onClearDetector: () => void;
  onOpenSettings: () => void;
  onSaveToNotebook: (dossier: SavedDossierNote) => void;
  onLogEvent: (source: string, detail: string, status: TransparencyLogEntry['status']) => void;
}

const PROFILES: { id: InvestigatorProfile; label: string; shortHint: string }[] = [
  { id: 'journaliste', label: 'Journaliste', shortHint: 'Contradictoire & droit de réponse' },
  { id: 'police_magistrat', label: 'Police / Magistrat', shortHint: 'Pièces & qualifications' },
  { id: 'parlementaire', label: 'Parlementaire', shortHint: 'Auditions & contrôle budgétaire' },
  { id: 'citoyen', label: 'Citoyen', shortHint: 'CADA & vigie locale' },
];

const REAL_QUERY_EXAMPLES = ['Bpifrance', 'Atos', 'Orpea', 'McKinsey'];

export function InvestigationModule({
  aiConfig,
  activeDetector,
  onClearDetector,
  onOpenSettings,
  onSaveToNotebook,
  onLogEvent,
}: InvestigationModuleProps) {
  const [query, setQuery] = useState('');
  const [profile, setProfile] = useState<InvestigatorProfile>('journaliste');

  const [loadingOpenData, setLoadingOpenData] = useState(false);
  const [entreprises, setEntreprises] = useState<EntrepriseRecord[]>([]);
  const [totalEntreprises, setTotalEntreprises] = useState(0);
  const [selectedEntityIndex, setSelectedEntityIndex] = useState(0);
  const [entrepriseError, setEntrepriseError] = useState<string | null>(null);

  const [boampNotices, setBoampNotices] = useState<BoampNotice[]>([]);
  const [totalBoamp, setTotalBoamp] = useState(0);
  const [boampError, setBoampError] = useState<string | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);

  // Local document import
  const [showDocPanel, setShowDocPanel] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docRawInput, setDocRawInput] = useState('');
  const [localDoc, setLocalDoc] = useState<LocalDocumentAnalysis | null>(null);

  // AI analysis state
  const [citizenMode, setCitizenMode] = useState(false);
  const [useMultiAi, setUseMultiAi] = useState(false);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResponses, setAiResponses] = useState<AiAnalysisResponse[]>([]);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const selectedEntity = entreprises[selectedEntityIndex] ?? null;

  const officialLinks = useMemo(
    () => (selectedEntity ? buildOfficialLinks(selectedEntity) : []),
    [selectedEntity]
  );

  // Sujet importé depuis L'Index (?q=) : champ prérempli, aucune requête ni appel payant sans votre clic.
  useEffect(() => {
    const q = parametre('q', 120);
    if (!q) return;
    setQuery(q);
    octet({ type: 'bridge', message: `Sujet importé : « ${q} ». Rien n’a été envoyé : touchez « Rechercher » quand vous voulez.` });
  }, []);

  useOctetTap(() => ({
    term: 'Enquête',
    plainText:
      'Les faits viennent des registres publics, les pistes restent des questions à vérifier. Aucune piste n’est une preuve d’infraction.',
  }));

  const runLiveSearch = async (searchText: string) => {
    const clean = searchText.trim();
    if (!clean) return;
    setQuery(clean);
    setLoadingOpenData(true);
    setEntrepriseError(null);
    setBoampError(null);
    setAiResponses([]);
    setAiError(null);
    setSavedBanner(null);
    octet({ type: 'loading', label: clean, source: 'API publiques', selector: '#heading-faits-verifies' });

    const [entRes, boampRes] = await Promise.allSettled([
      searchEntreprises(clean),
      searchBoamp(clean),
    ]);

    if (entRes.status === 'fulfilled') {
      setEntreprises(entRes.value.results);
      setTotalEntreprises(entRes.value.totalResults);
      setSelectedEntityIndex(0);
      setLastFetchedAt(entRes.value.fetchedAt);
      onLogEvent(
        'API Recherche d’Entreprises',
        `Requête « ${clean} » : ${entRes.value.results.length} fiche(s) affichée(s) sur ${entRes.value.totalResults}`,
        'ok'
      );
    } else {
      const msg =
        entRes.reason instanceof Error
          ? entRes.reason.message
          : 'Impossible de joindre recherche-entreprises.api.gouv.fr.';
      setEntreprises([]);
      setTotalEntreprises(0);
      setEntrepriseError(msg);
      onLogEvent('API Recherche d’Entreprises', msg, 'erreur');
    }

    if (boampRes.status === 'fulfilled') {
      setBoampNotices(boampRes.value.notices);
      setTotalBoamp(boampRes.value.totalCount);
      setLastFetchedAt((prev) => prev || boampRes.value.fetchedAt);
      onLogEvent(
        'API BOAMP (DILA)',
        `Requête « ${clean} » : ${boampRes.value.notices.length} avis affiché(s) sur ${boampRes.value.totalCount}`,
        'ok'
      );
    } else {
      const msg =
        boampRes.reason instanceof Error
          ? boampRes.reason.message
          : 'Impossible de joindre le flux BOAMP OpenDataSoft.';
      setBoampNotices([]);
      setTotalBoamp(0);
      setBoampError(msg);
      onLogEvent('API BOAMP (DILA)', msg, 'erreur');
    }

    setLoadingOpenData(false);

    const trouves =
      (entRes.status === 'fulfilled' ? entRes.value.results.length : 0) +
      (boampRes.status === 'fulfilled' ? boampRes.value.notices.length : 0);
    const enPanne = entRes.status === 'rejected' || boampRes.status === 'rejected';
    const fiche = ficheCorrespondante(clean);
    if (fiche) {
      octet({
        type: 'bridge',
        selector: '#heading-faits-verifies',
        targetApp: 'L’Index de l’Argent Magique',
        entityName: fiche.nom,
        targetUrl: `../indexargentmagique/?entite=${encodeURIComponent(fiche.slug)}`,
      });
    } else if (enPanne || trouves === 0) {
      octet({
        type: 'empty-or-error',
        selector: '#heading-faits-verifies',
        message: enPanne
          ? 'Au moins une source publique n’a pas répondu : le résultat est incomplet, rien n’est inventé.'
          : 'Les sources publiques n’ont rien renvoyé pour cette recherche.',
      });
    } else octet({ type: 'idle' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLiveSearch(query);
  };

  const traitementLocal = (termes: string[]) => {
    memoriserTermes(termes);
    octet({ type: 'loading', label: 'Analyse sur votre appareil', source: 'local' });
    window.setTimeout(() => octet({ type: 'idle' }), 600);
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setDocTitle(file.name);
      setDocRawInput(text);
      const analysis = analyzeLocalDocument(text, file.name);
      setLocalDoc(analysis);
      traitementLocal(analysis.detectedTerms);
      onLogEvent('Analyse locale', `Document « ${file.name} » analysé localement (${analysis.wordCount} mots).`, 'local');
    } catch {
      setAiError('Impossible de lire ce fichier texte localement.');
    }
    e.target.value = '';
  };

  const handleAnalyzePastedText = () => {
    if (!docRawInput.trim()) return;
    const name = docTitle.trim() || 'Document public collé';
    const analysis = analyzeLocalDocument(docRawInput, name);
    setLocalDoc(analysis);
    traitementLocal(analysis.detectedTerms);
    onLogEvent('Analyse locale', `Texte « ${name} » analysé localement (${analysis.wordCount} mots).`, 'local');
  };

  const handleRunAi = async () => {
    setAiError(null);
    if (!aiConfig.apiKey.trim()) {
      octet({
        type: 'empty-or-error',
        message: 'Aucune clé IA enregistrée : je ne peux pas lancer d’analyse, et je n’en invente pas.',
      });
      setAiError(
        'Aucune clé API personnelle n’est enregistrée. Ouvrez « Réglages & Clé IA » pour connecter votre propre clé OpenRouter, Mistral ou Gemini. Vigie Publique ne génère jamais de fausse réponse IA.'
      );
      return;
    }

    setLoadingAi(true);
    octet({ type: 'loading', label: 'Analyse IA', source: aiConfig.provider });
    setAiResponses([]);
    try {
      const effectiveMulti = useMultiAi && aiConfig.provider === 'openrouter';
      const responses = await runInvestigationAnalysis({
        config: aiConfig,
        profile,
        entity: selectedEntity,
        notices: boampNotices,
        localDoc,
        detector: activeDetector,
        citizenMode,
        useMultiAi: effectiveMulti,
      });
      setAiResponses(responses);
      if (responses.every((r) => r.error))
        octet({ type: 'empty-or-error', message: 'L’IA n’a renvoyé aucune réponse exploitable (voir le message d’erreur).' });
      else octet({ type: 'idle' });
      onLogEvent(
        effectiveMulti ? 'Conseil multi-IA OpenRouter' : `Analyse IA (${aiConfig.provider})`,
        `${responses.length} réponse(s) réelle(s) reçue(s)`,
        responses.some((r) => r.error) ? 'erreur' : 'ok'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur lors de la requête IA.';
      setAiError(msg);
      octet({ type: 'empty-or-error', message: 'La demande à l’IA a échoué (voir le message d’erreur).' });
      onLogEvent(`Analyse IA (${aiConfig.provider})`, msg, 'erreur');
    } finally {
      setLoadingAi(false);
    }
  };

  const handleSaveDossier = () => {
    const title = selectedEntity?.nom_complet || localDoc?.fileName || query || 'Dossier sans titre';
    const verifiedFacts = buildFactualContextText(selectedEntity, boampNotices, localDoc);
    const leadsToCheck =
      aiResponses.length > 0
        ? aiResponses
            .map(
              (r) =>
                `[${r.model}${r.angle ? ` — ${r.angle}` : ''}]\n${r.error ? `Erreur : ${r.error}` : r.content}`
            )
            .join('\n\n---\n\n')
        : activeDetector
          ? `Grille sélectionnée : #${activeDetector.id} ${activeDetector.title}\nSignaux à vérifier :\n- ${activeDetector.weakSignals.join('\n- ')}`
          : 'Pistes à compléter après vérification sur pièces officielles.';

    onSaveToNotebook({
      id: `dos-${Date.now()}`,
      title,
      siren: selectedEntity?.siren,
      createdAt: new Date().toISOString(),
      verifiedFacts,
      leadsToCheck,
      sourceLinks: [
        ...officialLinks.map((l) => ({ label: l.label, url: l.url })),
        ...boampNotices.slice(0, 4).map((n) => ({
          label: `BOAMP ${n.idweb} (${n.nomacheteur})`,
          url: n.url_avis,
        })),
      ],
    });
    setSavedBanner('Dossier enregistré dans votre Carnet d’enquête local (localStorage).');
  };

  const handleExportDossierHtml = () => {
    octet({ type: 'deontology', message: RAPPEL_EXPORT });
    const title = selectedEntity?.nom_complet || localDoc?.fileName || query || 'Dossier';
    const profileLabel = PROFILES.find((p) => p.id === profile)?.label || profile;
    const verifiedFactsText = buildFactualContextText(selectedEntity, boampNotices, localDoc);
    const leadsText =
      aiResponses.length > 0
        ? aiResponses
            .map(
              (r) =>
                `Modèle : ${r.model}${r.angle ? ` (${r.angle})` : ''}\n\n${r.error ? `Erreur : ${r.error}` : r.content}`
            )
            .join('\n\n====================\n\n')
        : activeDetector
          ? `Grille active : #${activeDetector.id} ${activeDetector.title}\n\nSignaux faibles à vérifier :\n- ${activeDetector.weakSignals.join('\n- ')}\n\nQuestions types :\n- ${activeDetector.sampleQuestions.join('\n- ')}`
          : 'Aucune synthèse IA lancée pour ce dossier.';

    const html = buildSingleDossierHtml({
      title,
      siren: selectedEntity?.siren,
      profileLabel,
      verifiedFactsText,
      leadsText,
      sourceLinks: [
        ...officialLinks.map((l) => ({ label: l.label, url: l.url })),
        ...boampNotices.slice(0, 5).map((n) => ({
          label: `BOAMP ${n.idweb}`,
          url: n.url_avis,
        })),
      ],
    });
    downloadPrintableHtml(
      `vigie-publique-${(selectedEntity?.siren || 'dossier').replace(/[^a-zA-Z0-9_-]/g, '')}.html`,
      html
    );
    onLogEvent('Export HTML', `Dossier « ${title} » exporté localement.`, 'local');
  };

  const hasAnyData = Boolean(selectedEntity || boampNotices.length > 0 || localDoc);

  return (
    <div className="space-y-6">
      {/* Zone de recherche unifiée & profil d'enquêteur */}
      <section className="vp-card rounded-xl p-4 sm:p-6 space-y-5">
        <form onSubmit={handleSubmit} className="space-y-3">
          <label htmlFor="vp-search-input" className="block text-sm sm:text-base font-semibold">
            Interroger les registres publics français en direct
          </label>
          <p className="text-xs sm:text-sm text-[var(--vp-text-muted)]">
            Saisissez un nom d’entreprise, un numéro SIREN, un dirigeant, un fonds d’investissement ou un
            mot-clé de marché public. Les données sont chargées en direct depuis l’État français et le
            BOAMP.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 text-[var(--vp-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="vp-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ex. Bpifrance, 320252489, conseil stratégique..."
                className="vp-input w-full min-h-[48px] pl-10 pr-3 rounded-lg text-sm sm:text-base"
              />
            </div>
            <button
              type="submit"
              disabled={loadingOpenData || !query.trim()}
              className="vp-btn-primary min-h-[48px] px-5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              {loadingOpenData ? 'Interrogation...' : 'Rechercher en direct'}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[var(--vp-text-muted)]">
            <span>Exemples de requêtes réelles :</span>
            {REAL_QUERY_EXAMPLES.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => void runLiveSearch(term)}
                className="underline hover:text-[var(--vp-accent-ink)] min-h-[36px] px-1"
              >
                {term}
              </button>
            ))}
          </div>
        </form>

        {/* Sélecteur de profil d'enquêteur */}
        <div className="pt-4 border-t border-[var(--vp-border)] space-y-2.5">
          <p className="text-xs font-semibold text-[var(--vp-text-muted)]">
            Profil d’enquêteur (adapte la feuille de route et les questions générées)
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {PROFILES.map((item) => {
              const active = profile === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setProfile(item.id)}
                  aria-pressed={active}
                  className={`min-h-[52px] px-3 py-2 rounded-lg text-left border ${
                    active
                      ? 'border-[var(--vp-accent-ink)] bg-[var(--vp-accent-soft)]'
                      : 'border-[var(--vp-border)] bg-[var(--vp-surface)] hover:bg-[var(--vp-surface-muted)]'
                  }`}
                >
                  <span className="block text-xs sm:text-sm font-semibold">{item.label}</span>
                  <span className="block text-[11px] text-[var(--vp-text-muted)] leading-snug">
                    {item.shortHint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Import local de document public */}
        <div className="pt-4 border-t border-[var(--vp-border)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowDocPanel((v) => !v)}
              aria-expanded={showDocPanel}
              className="vp-btn-secondary min-h-[48px] px-4 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              {showDocPanel
                ? 'Masquer l’import de document public'
                : 'Importer ou coller un document public (rapport, bilan, arrêté, CJIP)'}
            </button>
            {localDoc && (
              <span className="text-xs text-[var(--vp-text-muted)]">
                Document chargé : <strong>{localDoc.fileName}</strong> · {localDoc.wordCount} mots
              </span>
            )}
          </div>

          {showDocPanel && (
            <div className="mt-4 vp-surface-muted p-4 rounded-lg space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="vp-doc-title" className="block text-xs font-semibold mb-1">
                    Intitulé du document
                  </label>
                  <input
                    id="vp-doc-title"
                    type="text"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="Ex. Rapport Cour des comptes 2025, CJIP, arrêté JO..."
                    className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm"
                  />
                </div>
                <div className="flex flex-col justify-end">
                  <label className="vp-btn-secondary min-h-[48px] px-3 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    Charger un fichier texte (.txt, .md, .csv, .json)
                    <input
                      type="file"
                      accept=".txt,.md,.csv,.json,.html,text/plain"
                      onChange={handleFileImport}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
              <div>
                <label htmlFor="vp-doc-text" className="block text-xs font-semibold mb-1">
                  Ou collez directement le texte extrait d’un PDF / rapport public (traité 100 % localement)
                </label>
                <textarea
                  id="vp-doc-text"
                  rows={5}
                  value={docRawInput}
                  onChange={(e) => setDocRawInput(e.target.value)}
                  placeholder="Collez ici les passages d’un rapport, bilan, convention ou arrêté..."
                  className="vp-input w-full p-3 rounded-lg text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleAnalyzePastedText}
                  disabled={!docRawInput.trim()}
                  className="vp-btn-primary min-h-[48px] px-4 rounded-lg text-sm font-semibold disabled:opacity-50"
                >
                  Analyser localement (sans clé IA)
                </button>
                {localDoc && (
                  <button
                    type="button"
                    onClick={() => {
                      setLocalDoc(null);
                      setDocRawInput('');
                      setDocTitle('');
                    }}
                    className="vp-btn-secondary min-h-[48px] px-4 rounded-lg text-sm"
                  >
                    Retirer le document
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Sélecteur d'entité si plusieurs entreprises trouvées */}
      {entreprises.length > 1 && (
        <section className="vp-card rounded-xl p-4 space-y-2.5" aria-label="Résultats entreprises">
          <p className="text-xs font-semibold text-[var(--vp-text-muted)]">
            {totalEntreprises.toLocaleString('fr-FR')} entité(s) trouvée(s) dans la base de l’État —
            sélectionnez celle à examiner :
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {entreprises.map((ent, idx) => (
              <button
                key={`${ent.siren}-${idx}`}
                type="button"
                onClick={() => {
                  setSelectedEntityIndex(idx);
                  setAiResponses([]);
                }}
                className={`min-h-[52px] p-3 rounded-lg text-left border ${
                  idx === selectedEntityIndex
                    ? 'border-[var(--vp-accent-ink)] bg-[var(--vp-accent-soft)]'
                    : 'border-[var(--vp-border)] bg-[var(--vp-surface)] hover:bg-[var(--vp-surface-muted)]'
                }`}
              >
                <span className="block text-xs sm:text-sm font-semibold truncate">
                  {ent.nom_complet}
                </span>
                <span className="block text-[11px] font-mono-data text-[var(--vp-text-muted)] mt-0.5 truncate">
                  SIREN {ent.siren} · {ent.siege?.code_postal || 'n/c'} {ent.siege?.libelle_commune || ''}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Deux colonnes hermétiques : Faits publics vérifiés vs Pistes d'enquête à vérifier */}
      {(hasAnyData || entrepriseError || boampError || activeDetector) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* COLONNE A : FAITS PUBLICS VÉRIFIÉS */}
          <section
            aria-labelledby="heading-faits-verifies"
            className="vp-card rounded-xl overflow-hidden"
          >
            <div
              className="px-4 sm:px-5 py-4 border-b border-[var(--vp-border)]"
              style={{ backgroundColor: 'var(--vp-facts-header)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="heading-faits-verifies"
                  className="text-lg sm:text-xl font-semibold flex items-center gap-2"
                >
                  <Building2 className="w-5 h-5 text-[var(--vp-accent-ink)] shrink-0" />
                  <span>Faits publics vérifiés</span>
                </h2>
                {lastFetchedAt && (
                  <span className="text-[11px] font-mono-data text-[var(--vp-text-muted)] shrink-0">
                    {new Date(lastFetchedAt).toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--vp-text-muted)] mt-1">
                Données brutes issues directement des API publiques officielles françaises et/ou du
                document importé.
              </p>
            </div>

            <div className="p-4 sm:p-5 space-y-5">
              {entrepriseError && (
                <div className="p-3 rounded-lg border border-red-600/40 bg-red-500/10 text-xs sm:text-sm">
                  <strong>Erreur API Entreprises :</strong> {entrepriseError}
                </div>
              )}

              {selectedEntity ? (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-lg font-semibold leading-snug">
                      {selectedEntity.nom_complet}
                    </h3>
                    <p className="text-xs text-[var(--vp-text-muted)] mt-1 font-mono-data">
                      SIREN {selectedEntity.siren} · SIRET siège {selectedEntity.siege?.siret || 'n/c'} ·{' '}
                      {selectedEntity.etat_administratif === 'A' ? 'Active' : 'Cessée / autre'}
                    </p>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 text-sm border-t border-[var(--vp-border)] pt-4">
                    <div>
                      <dt className="text-xs text-[var(--vp-text-muted)]">Nature juridique</dt>
                      <dd className="font-medium mt-0.5">
                        {decodeNatureJuridique(selectedEntity.nature_juridique)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[var(--vp-text-muted)]">Date de création</dt>
                      <dd className="font-medium mt-0.5">
                        {formatDateFr(selectedEntity.date_creation)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[var(--vp-text-muted)]">Effectifs salariés</dt>
                      <dd className="font-medium mt-0.5">
                        {decodeEffectif(selectedEntity.tranche_effectif_salarie)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[var(--vp-text-muted)]">Secteur d’activité (NAF)</dt>
                      <dd className="font-medium mt-0.5">
                        <span className="font-mono-data">{selectedEntity.activite_principale || 'n/c'}</span>{' '}
                        · {decodeSectionNaf(selectedEntity.section_activite_principale)}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-[var(--vp-text-muted)]">Siège social</dt>
                      <dd className="font-medium mt-0.5">
                        {selectedEntity.siege?.adresse || 'Adresse non communiquée'}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-[var(--vp-text-muted)]">Statuts & mentions publiques</dt>
                      <dd className="text-xs mt-1 text-[var(--vp-text)]">
                        {[
                          selectedEntity.complements?.est_ess && 'Économie sociale et solidaire (ESS)',
                          selectedEntity.complements?.est_service_public && 'Service public',
                          selectedEntity.complements?.est_societe_mission && 'Société à mission',
                          selectedEntity.complements?.est_association && 'Association',
                          selectedEntity.complements?.est_collectivite_territoriale && 'Collectivité territoriale',
                          selectedEntity.complements?.est_organisme_formation && 'Organisme de formation',
                          selectedEntity.complements?.est_rge && 'Certifié RGE',
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'Aucune mention spécifique (ESS, service public, mission) dans le registre'}
                      </dd>
                    </div>
                  </dl>

                  {/* Dirigeants */}
                  <div className="border-t border-[var(--vp-border)] pt-4 space-y-2">
                    <h4 className="text-sm font-semibold">
                      Dirigeants déclarés ({selectedEntity.dirigeants?.length || 0})
                    </h4>
                    {selectedEntity.dirigeants && selectedEntity.dirigeants.length > 0 ? (
                      <ul className="divide-y divide-[var(--vp-border)] text-xs sm:text-sm">
                        {selectedEntity.dirigeants.slice(0, 10).map((dir, i) => (
                          <li key={i} className="py-2 flex flex-col sm:flex-row sm:justify-between gap-1">
                            <span className="font-medium">
                              {dir.denomination
                                ? `${dir.denomination}${dir.siren ? ` (SIREN ${dir.siren})` : ''}`
                                : [dir.prenoms, dir.nom].filter(Boolean).join(' ') || 'Nom non précisé'}
                            </span>
                            <span className="text-xs text-[var(--vp-text-muted)]">
                              {dir.qualite || (dir.denomination ? 'Personne morale' : 'Dirigeant')}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-[var(--vp-text-muted)]">
                        Aucun dirigeant listé dans ce flux API. Vérifiez les statuts sur l’Annuaire des
                        Entreprises ou Infogreffe.
                      </p>
                    )}
                  </div>

                  {/* Finances publiques disponibles */}
                  <div className="border-t border-[var(--vp-border)] pt-4 space-y-2">
                    <h4 className="text-sm font-semibold">Finances publiées (DGFiP / INPI)</h4>
                    {selectedEntity.finances && Object.keys(selectedEntity.finances).length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs sm:text-sm border-collapse">
                          <thead>
                            <tr className="border-b border-[var(--vp-border)] text-left text-[var(--vp-text-muted)]">
                              <th className="py-2 pr-3 font-medium">Exercice</th>
                              <th className="py-2 pr-3 font-medium">Chiffre d’affaires</th>
                              <th className="py-2 font-medium">Résultat net</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--vp-border)] font-mono-data">
                            {Object.entries(selectedEntity.finances)
                              .sort(([a], [b]) => b.localeCompare(a))
                              .map(([year, fin]) => (
                                <tr key={year}>
                                  <td className="py-2 pr-3 font-semibold">{year}</td>
                                  <td className="py-2 pr-3">{formatEuro(fin.ca)}</td>
                                  <td className="py-2">{formatEuro(fin.resultat_net)}</td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-xs text-[var(--vp-text-muted)]">
                        Aucun chiffre d’affaires ni résultat publié dans l’API ouverte (comptes
                        confidentiels, non déposés ou entité non soumise à publication).
                      </p>
                    )}
                  </div>

                  {/* Liens directs de vérification officielle */}
                  <div className="border-t border-[var(--vp-border)] pt-4 space-y-2">
                    <h4 className="text-sm font-semibold">Vérification directe sur sources officielles</h4>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {officialLinks.map((link) => (
                        <li key={link.label}>
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[48px] px-3 py-2 rounded-lg border border-[var(--vp-border)] hover:bg-[var(--vp-surface-muted)] flex items-center justify-between gap-2 text-xs sm:text-sm"
                          >
                            <span className="min-w-0">
                              <span className="font-semibold text-[var(--vp-accent-ink)] block truncate">
                                {link.label}
                              </span>
                              <span className="text-[11px] text-[var(--vp-text-muted)] block truncate">
                                {link.note}
                              </span>
                            </span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[var(--vp-text-muted)]" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                !entrepriseError && (
                  <p className="text-xs sm:text-sm text-[var(--vp-text-muted)]">
                    Aucune entité sélectionnée dans l’API Recherche d’Entreprises pour le moment.
                  </p>
                )
              )}

              {/* Marchés publics BOAMP */}
              <div className="border-t border-[var(--vp-border)] pt-4 space-y-2.5">
                <h4 className="text-sm font-semibold">
                  Marchés publics BOAMP (DILA) — {totalBoamp.toLocaleString('fr-FR')} avis référencé(s)
                </h4>
                {boampError ? (
                  <p className="text-xs text-red-700 dark:text-red-400">{boampError}</p>
                ) : boampNotices.length > 0 ? (
                  <ul className="space-y-2.5">
                    {boampNotices.map((notice) => (
                      <li
                        key={notice.idweb}
                        className="p-3 rounded-lg bg-[var(--vp-surface-muted)] border border-[var(--vp-border)] space-y-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--vp-text)]">
                            {notice.nomacheteur}
                          </span>
                          <span className="text-[11px] font-mono-data text-[var(--vp-text-muted)] shrink-0">
                            {notice.dateparution || 'n/c'}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--vp-text)] leading-relaxed">
                          {notice.objet}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--vp-text-muted)]">
                          <span>
                            {[notice.nature_libelle, notice.type_marche, notice.code_departement && `Dép. ${notice.code_departement}`]
                              .filter(Boolean)
                              .join(' · ') || `Réf. ${notice.idweb}`}
                          </span>
                          <a
                            href={notice.url_avis}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 underline text-[var(--vp-accent-ink)] font-medium"
                          >
                            Consulter l’avis officiel
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[var(--vp-text-muted)]">
                    Aucun avis BOAMP retourné pour cette requête.
                  </p>
                )}
              </div>

              {/* Extraction déterministe du document local */}
              {localDoc && (
                <div className="border-t border-[var(--vp-border)] pt-4 space-y-2.5">
                  <h4 className="text-sm font-semibold">
                    Extraction locale du document : {localDoc.fileName}
                  </h4>
                  <p className="text-xs text-[var(--vp-text-muted)]">
                    {localDoc.wordCount.toLocaleString('fr-FR')} mots ·{' '}
                    {localDoc.charCount.toLocaleString('fr-FR')} caractères (analyse 100 % locale sans IA)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-[var(--vp-surface-muted)] border border-[var(--vp-border)]">
                      <p className="font-semibold mb-1">Montants repérés ({localDoc.detectedAmounts.length})</p>
                      <p className="font-mono-data text-[var(--vp-text-muted)]">
                        {localDoc.detectedAmounts.join(' · ') || 'Aucun montant formaté détecté'}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-[var(--vp-surface-muted)] border border-[var(--vp-border)]">
                      <p className="font-semibold mb-1">Dates repérées ({localDoc.detectedDates.length})</p>
                      <p className="font-mono-data text-[var(--vp-text-muted)]">
                        {localDoc.detectedDates.join(' · ') || 'Aucune date explicite détectée'}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-[var(--vp-surface-muted)] border border-[var(--vp-border)]">
                      <p className="font-semibold mb-1">SIREN / SIRET valides ({localDoc.detectedSirens.length})</p>
                      <p className="font-mono-data text-[var(--vp-text-muted)]">
                        {localDoc.detectedSirens.join(' · ') || 'Aucun SIREN/SIRET détecté'}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-[var(--vp-surface-muted)] border border-[var(--vp-border)]">
                      <p className="font-semibold mb-1">Notions sensibles repérées ({localDoc.detectedTerms.length})</p>
                      <p className="text-[var(--vp-text-muted)]">
                        {localDoc.detectedTerms.join(' · ') || 'Aucun mot-clé financier spécifique détecté'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* COLONNE B : PISTES D'ENQUÊTE À VÉRIFIER */}
          <section
            aria-labelledby="heading-pistes-verifier"
            className="vp-card rounded-xl overflow-hidden"
          >
            <div
              className="px-4 sm:px-5 py-4 border-b border-[var(--vp-border)]"
              style={{ backgroundColor: 'var(--vp-leads-header)' }}
            >
              <h2
                id="heading-pistes-verifier"
                className="text-lg sm:text-xl font-semibold flex items-center gap-2"
              >
                <Scale className="w-5 h-5 text-[var(--vp-accent-ink)] shrink-0" />
                <span>Pistes d’enquête à vérifier</span>
              </h2>
              <p className="text-xs text-[var(--vp-text-muted)] mt-1">
                Hypothèses méthodologiques et questions contradictoires — jamais des accusations.
              </p>
            </div>

            <div className="p-4 sm:p-5 space-y-5">
              {/* Rappel permanent de présomption d'innocence */}
              <div className="p-3.5 rounded-lg bg-[var(--vp-surface-muted)] border border-[var(--vp-border)] text-xs leading-relaxed">
                <strong>Présomption d’innocence & rigueur contradictoire :</strong> les éléments
                ci-dessous sont exclusivement des pistes de vérification documentaire. Aucun signal
                faible ne vaut preuve d’irrégularité sans recoupement sur pièces officielles et
                sollicitation des personnes ou entités concernées.
              </div>

              {/* Grille de détecteur éventuellement appliquée depuis le Module 2 */}
              {activeDetector && (
                <div className="p-3.5 rounded-lg border border-[var(--vp-accent-ink)] bg-[var(--vp-accent-soft)] space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-[var(--vp-text-muted)]">
                        Grille d’enquête active · Détecteur n°{activeDetector.id}
                      </p>
                      <p className="text-sm font-semibold mt-0.5">{activeDetector.title}</p>
                    </div>
                    <button
                      type="button"
                      onClick={onClearDetector}
                      aria-label="Retirer cette grille de détecteur"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md hover:bg-[var(--vp-surface)]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[var(--vp-text)]">{activeDetector.summary}</p>
                  <ul className="list-disc pl-4 text-xs text-[var(--vp-text-muted)] space-y-0.5">
                    {activeDetector.weakSignals.map((sig, i) => (
                      <li key={i}>{sig}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Contrôles d'analyse IA réelle */}
              <div className="space-y-3">
                <div className="flex flex-col gap-2">
                  <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer text-xs sm:text-sm">
                    <input
                      type="checkbox"
                      checked={citizenMode}
                      onChange={(e) => setCitizenMode(e.target.checked)}
                      className="w-5 h-5 accent-[#1E3A8A]"
                    />
                    <span>
                      <strong>Mode Vigie Citoyenne</strong> (vulgarisation en 5 points sans jargon)
                    </span>
                  </label>

                  {aiConfig.provider === 'openrouter' && (
                    <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer text-xs sm:text-sm">
                      <input
                        type="checkbox"
                        checked={useMultiAi}
                        onChange={(e) => setUseMultiAi(e.target.checked)}
                        className="w-5 h-5 accent-[#1E3A8A]"
                      />
                      <span>
                        <strong>Conseil multi-IA réel (OpenRouter)</strong> — envoyer le dossier à 2 ou
                        3 modèles choisis
                      </span>
                    </label>
                  )}
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleRunAi}
                    disabled={loadingAi || !hasAnyData}
                    className="vp-btn-primary min-h-[48px] px-4 rounded-lg text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50"
                  >
                    <Sparkles className="w-4 h-4" />
                    {loadingAi
                      ? 'Analyse en cours...'
                      : useMultiAi && aiConfig.provider === 'openrouter'
                        ? 'Lancer le Conseil multi-IA réel'
                        : 'Lancer une analyse IA sur ces données réelles'}
                  </button>

                  {!aiConfig.apiKey.trim() && (
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="vp-btn-secondary min-h-[48px] px-4 rounded-lg text-xs sm:text-sm font-medium"
                    >
                      Brancher ma clé IA
                    </button>
                  )}
                </div>

                {aiError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-lg border border-red-600/40 bg-red-500/10 text-xs sm:text-sm space-y-2"
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-700 dark:text-red-400" />
                      <span>{aiError}</span>
                    </div>
                    {!aiConfig.apiKey.trim() && (
                      <button
                        type="button"
                        onClick={onOpenSettings}
                        className="underline font-semibold text-xs"
                      >
                        Ouvrir le tiroir « Réglages & Clé IA »
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Réponses IA réelles (simple ou côte à côte pour le Conseil multi-IA) */}
              {aiResponses.length > 0 && (
                <div
                  className={
                    aiResponses.length > 1
                      ? 'grid grid-cols-1 gap-4'
                      : 'space-y-4'
                  }
                >
                  {aiResponses.map((resp, idx) => (
                    <article
                      key={`${resp.model}-${idx}`}
                      className="p-4 rounded-lg bg-[var(--vp-surface-muted)] border border-[var(--vp-border)] space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--vp-border)] pb-2 text-xs">
                        <span className="font-semibold text-[var(--vp-accent-ink)]">
                          {resp.angle ? `${resp.angle} · ` : ''}
                          <span className="font-mono-data">{resp.model}</span>
                        </span>
                        <span className="font-mono-data text-[var(--vp-text-muted)]">
                          {resp.provider} · {new Date(resp.timestamp).toLocaleTimeString('fr-FR')}
                        </span>
                      </div>
                      {resp.error ? (
                        <p className="text-xs sm:text-sm text-red-700 dark:text-red-400">
                          Échec honnête sur ce modèle : {resp.error}
                        </p>
                      ) : (
                        <div className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words">
                          {resp.content}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}

              {/* Actions de capitalisation locale */}
              {hasAnyData && (
                <div className="border-t border-[var(--vp-border)] pt-4 space-y-2.5">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleSaveDossier}
                      className="vp-btn-secondary min-h-[48px] px-4 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-2"
                    >
                      <BookmarkPlus className="w-4 h-4" />
                      Enregistrer dans le Carnet local
                    </button>
                    <button
                      type="button"
                      onClick={handleExportDossierHtml}
                      className="vp-btn-secondary min-h-[48px] px-4 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      Exporter dossier HTML imprimable
                    </button>
                  </div>
                  {savedBanner && (
                    <p role="status" className="text-xs font-medium text-[var(--vp-accent-ink)]">
                      {savedBanner}
                    </p>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* État initial sobre avant toute recherche */}
      {!hasAnyData && !entrepriseError && !boampError && !activeDetector && (
        <section className="vp-card rounded-xl p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold">1. Données publiques en direct</h3>
            <p className="text-xs sm:text-sm text-[var(--vp-text-muted)] leading-relaxed">
              Interrogez l’API Recherche d’Entreprises de l’État et le BOAMP sans quitter votre
              navigateur. Chaque fiche renvoie vers les registres officiels.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold">2. Cloisonnement strict</h3>
            <p className="text-xs sm:text-sm text-[var(--vp-text-muted)] leading-relaxed">
              Les faits sourcés restent séparés des pistes méthodologiques à vérifier. Zéro résultat
              fabriqué, zéro simulation en cas d’absence de clé IA.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold">3. Contrôle total & vie privée</h3>
            <p className="text-xs sm:text-sm text-[var(--vp-text-muted)] leading-relaxed">
              Votre carnet d’enquête, vos chronologies et votre éventuelle clé IA restent
              exclusivement dans votre navigateur, avec effacement instantané.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
