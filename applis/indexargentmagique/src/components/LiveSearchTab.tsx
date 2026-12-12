import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BookmarkPlus,
  Building2,
  ExternalLink,
  FileText,
  GitBranch,
  Loader2,
  Search,
  Settings,
  Sparkles,
} from 'lucide-react';
import type {
  AIModelResult,
  AISettings,
  BoampRecord,
  CaseItem,
  CompanyResult,
  DetectorItem,
  ProfileRole,
} from '../types';
import {
  buildOfficialGateways,
  detectCompanySignals,
  formatEuros,
  getLatestFinances,
  searchBoampLive,
  searchEntreprisesLive,
  translateEffectif,
} from '../utils/openData';
import { runRealAICouncil } from '../utils/aiCouncil';

interface LiveSearchTabProps {
  initialQuery: string;
  initialDetectorIds: number[];
  initialContext: string;
  detectors: DetectorItem[];
  profile: ProfileRole;
  aiSettings: AISettings;
  onOpenSettings: () => void;
  onTransformToLocalCase: (item: CaseItem) => void;
  onAddFactToNotebook: (texte: string, source: string, provenance: string) => void;
}

import { octet, useOctetTap } from '../utils/octet';

export function LiveSearchTab({
  initialQuery,
  initialDetectorIds,
  initialContext,
  detectors,
  profile,
  aiSettings,
  onOpenSettings,
  onTransformToLocalCase,
  onAddFactToNotebook,
}: LiveSearchTabProps) {
  const [query, setQuery] = useState(initialQuery);
  const [cascadeTrail, setCascadeTrail] = useState<string[]>([]);
  const [loadingApi, setLoadingApi] = useState(false);
  const [companies, setCompanies] = useState<CompanyResult[]>([]);
  const [companiesTotal, setCompaniesTotal] = useState(0);
  const [companiesError, setCompaniesError] = useState('');

  const [boamp, setBoamp] = useState<BoampRecord[]>([]);
  const [boampTotal, setBoampTotal] = useState(0);
  const [boampError, setBoampError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  // Multi-IA state
  const [extraContext, setExtraContext] = useState(initialContext);
  const [selectedDetectorIds, setSelectedDetectorIds] = useState<number[]>(initialDetectorIds);
  const [showDetectorPicker, setShowDetectorPicker] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiResults, setAiResults] = useState<AIModelResult[]>([]);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  useEffect(() => {
    if (initialQuery.trim()) {
      setQuery(initialQuery);
      void runLiveSearch(initialQuery, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  useEffect(() => {
    if (initialDetectorIds.length > 0) {
      setSelectedDetectorIds(initialDetectorIds);
    }
  }, [initialDetectorIds]);

  useEffect(() => {
    if (initialContext) {
      setExtraContext(initialContext);
    }
  }, [initialContext]);

  useOctetTap(() => ({
    term: 'Recherche en direct',
    plainText: 'Les réponses viennent des API publiques de l’État. Les pistes restent à vérifier et ne prouvent rien.',
  }));

  async function runLiveSearch(term: string, addToCascade = false) {
    const clean = term.trim();
    if (!clean) return;
    setLoadingApi(true);
    octet({ type: 'loading', label: clean, source: 'API publiques' });
    setHasSearched(true);
    setCompaniesError('');
    setBoampError('');
    if (addToCascade) {
      setCascadeTrail((prev) => (prev[prev.length - 1] === clean ? prev : [...prev, clean]));
    } else {
      setCascadeTrail([clean]);
    }

    const [entRes, boampRes] = await Promise.all([
      searchEntreprisesLive(clean),
      searchBoampLive(clean),
    ]);

    setCompanies(entRes.results);
    setCompaniesTotal(entRes.total);
    if (entRes.error) setCompaniesError(entRes.error);

    setBoamp(boampRes.records);
    setBoampTotal(boampRes.total);
    if (boampRes.error) setBoampError(boampRes.error);

    setLoadingApi(false);
    if (entRes.error || boampRes.error)
      octet({ type: 'empty-or-error', message: 'Au moins une source publique n’a pas répondu : rien n’est inventé.' });
    else if (entRes.results.length + boampRes.records.length === 0)
      octet({ type: 'empty-or-error', message: 'Les sources publiques n’ont rien renvoyé pour ce nom.' });
    else octet({ type: 'idle' });
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runLiveSearch(query, false);
  }

  function handleCascadeClick(parentNameOrSiren: string) {
    setQuery(parentNameOrSiren);
    void runLiveSearch(parentNameOrSiren, true);
  }

  function toggleDetector(id: number) {
    setSelectedDetectorIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function handleRunMultiAI() {
    const subject = query.trim() || 'Entité ou document fourni';
    octet({ type: 'loading', label: 'Conseil multi-IA', source: 'IA' });
    setLoadingAI(true);
    setAiResults([]);
    const activeDets = detectors.filter((d) => selectedDetectorIds.includes(d.id));
    const results = await runRealAICouncil({
      settings: aiSettings,
      subject,
      profile,
      companies,
      boamp,
      extraContext,
      selectedDetectors: activeDets,
    });
    setAiResults(results);
    if (results.every((r) => !r.ok))
      octet({ type: 'empty-or-error', message: 'Aucune réponse d’IA : clé absente ou appel en échec, je n’invente rien.' });
    else octet({ type: 'idle' });
    setLoadingAI(false);
  }

  function handleConvertToLocalCard() {
    const subject = query.trim() || companies[0]?.nom_complet || 'Nouvelle enquête locale';
    const topCompany = companies[0];
    const latestFin = topCompany ? getLatestFinances(topCompany) : null;
    const firstOkAI = aiResults.find((r) => r.ok && r.content);

    const newItem: CaseItem = {
      id: `local_live_${Date.now()}`,
      nom: subject,
      categorie: 'Entreprises & Fonds',
      statut: "Procès ou enquête en cours (présomption d'innocence)",
      periode: new Date().getFullYear().toString(),
      chiffreCle: latestFin?.ca
        ? `CA ${latestFin.year} : ${formatEuros(latestFin.ca)} (API Entreprises)`
        : `${boampTotal} avis BOAMP · Enquête locale`,
      accroche:
        topCompany
          ? `Fiche générée depuis les registres officiels (SIREN ${topCompany.siren}) et vérifications locales en cours.`
          : `Enquête locale créée depuis la recherche Open Data (${boampTotal} avis BOAMP repérés).`,
      resume30s: firstOkAI?.content
        ? firstOkAI.content.slice(0, 500)
        : `Enquête ouverte sur ${subject}. ${
            topCompany
              ? `SIREN ${topCompany.siren}, effectif : ${translateEffectif(topCompany.tranche_effectif_salarie)}.`
              : ''
          } Pistes à vérifier dans le respect de la présomption d'innocence.`,
      etapes: [
        {
          titre: 'Données publiques collectées (API DINUM & BOAMP)',
          detail: topCompany
            ? `${topCompany.nom_complet} (SIREN ${topCompany.siren}), créée le ${topCompany.date_creation ?? 'NC'}, ${boampTotal} avis BOAMP trouvés.`
            : `${boampTotal} avis BOAMP relevés pour la requête « ${subject} ».`,
        },
        {
          titre: 'Pistes et vérifications à poursuivre',
          detail:
            firstOkAI?.content?.slice(0, 400) ||
            'Consulter les actes au RNE/INPI, vérifier les bénéficiaires effectifs et recouper avec la HATVP.',
        },
      ],
      faitsOfficiels: [
        topCompany
          ? `API Recherche d'Entreprises (DINUM) : ${topCompany.nom_complet} — SIREN ${topCompany.siren}.`
          : `Requête Open Data effectuée le ${new Date().toLocaleDateString('fr-FR')} sur « ${subject} ».`,
        `API BOAMP : ${boampTotal} avis correspondants recensés au moment de la recherche.`,
      ],
      mecanismesIds: selectedDetectorIds.length > 0 ? selectedDetectorIds : [25, 39, 44],
      nomsLies: [],
      conseilsEnquete: {
        journaliste: 'Vérifier les comptes au RNE/INPI, les marchés au BOAMP et adresser un contradictoire.',
        police: 'Tracer les dirigeants personnes morales (cascade de holdings) et les bénéficiaires effectifs.',
        parlementaire: 'Croiser les marchés publics et aides perçues avec les engagements annoncés.',
        citoyen: 'Utiliser le générateur CADA pour demander les contrats ou conventions publiques.',
      },
      questionsAudition: [
        `Qui sont les bénéficiaires effectifs ultimes derrière ${subject} ?`,
        'Les comptes annuels complets sont-ils publiés au Registre National des Entreprises ?',
        'Quels marchés publics ou aides publiques ont été attribués au cours des 3 dernières années ?',
      ],
      sources: [
        {
          label: 'Annuaire des Entreprises (DINUM)',
          url: topCompany
            ? `https://annuaire-entreprises.data.gouv.fr/entreprise/${topCompany.siren}`
            : `https://annuaire-entreprises.data.gouv.fr/rechercher?terme=${encodeURIComponent(subject)}`,
        },
        { label: 'BOAMP — Marchés publics', url: 'https://www.boamp.fr/' },
      ],
      requeteApi: topCompany?.siren || subject,
      isLocal: true,
      createdAt: new Date().toISOString(),
    };

    onTransformToLocalCase(newItem);
    setFeedbackMsg(`« ${newItem.nom} » a été ajouté à votre Mur des Noms (Fiche locale personnelle).`);
    setTimeout(() => setFeedbackMsg(''), 5000);
  }

  const gateways = buildOfficialGateways(query || 'France', companies[0]?.siren);

  return (
    <section aria-label="Chercher un nom en direct" className="space-y-8">
      {/* Header + Search form */}
      <div className="space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent-text)' }}>
            Open Data de l’État français en direct + Conseil Multi-IA (BYOK)
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold">
            Chercher n’importe quel nom en direct
          </h2>
          <p className="text-sm sm:text-base max-w-3xl" style={{ color: 'var(--text-secondary)' }}>
            Interrogez directement depuis votre navigateur les API officielles de la DINUM (Entreprises & dirigeants) et de la DILA (marchés publics BOAMP). Les faits officiels restent strictement séparés des pistes d’enquête.
          </p>
        </div>

        <form onSubmit={handleFormSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nom d'entreprise, holding, SIREN, dirigeant, ministère ou objet de marché..."
              aria-label="Rechercher une entreprise ou un marché public"
              className="app-input w-full pl-11 pr-4 py-3 rounded-md text-base"
            />
          </div>
          <button
            type="submit"
            disabled={loadingApi || !query.trim()}
            className="app-btn-primary px-6 py-3 rounded-md font-semibold text-sm inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-50"
          >
            {loadingApi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>Interroger les API de l’État</span>
          </button>
        </form>

        {/* Quick examples */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
            Exemples rapides :
          </span>
          {['BPIFRANCE', 'MCKINSEY', 'AIRBUS', 'EMEIS', 'FINANCIERE AGACHE', 'VINCI AUTOROUTES'].map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => {
                setQuery(ex);
                void runLiveSearch(ex, false);
              }}
              className="min-h-[48px] px-3 py-1.5 rounded-sm border font-mono-num text-xs font-medium cursor-pointer hover:border-[var(--accent-text)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              {ex}
            </button>
          ))}
        </div>

        {/* Holding Cascade Breadcrumb */}
        {cascadeTrail.length > 1 && (
          <div
            className="p-3 rounded-md border flex flex-wrap items-center gap-2 text-xs"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
          >
            <GitBranch className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-text)' }} />
            <span className="font-semibold">Cascade remontée :</span>
            {cascadeTrail.map((step, i) => (
              <span key={`${step}-${i}`} className="inline-flex items-center gap-1.5">
                {i > 0 && <span aria-hidden="true">→</span>}
                <button
                  type="button"
                  onClick={() => {
                    setQuery(step);
                    void runLiveSearch(step, false);
                  }}
                  className="underline font-semibold cursor-pointer min-h-[48px] px-1"
                  style={{ color: 'var(--accent-text)' }}
                >
                  {step}
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* SECTION A — FAITS PUBLICS SOURCÉS (API ENTREPRISES + BOAMP) */}
      <div className="space-y-6">
        <div className="pb-2 border-b flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-strong)' }}>
          <h3 className="font-editorial text-xl font-bold">
            1. Faits publics sourcés (Registres officiels de l’État)
          </h3>
          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Temps réel
          </span>
        </div>

        {/* Entreprises DINUM */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-base font-bold flex items-center gap-2">
              <Building2 className="w-4 h-4" style={{ color: 'var(--accent-text)' }} />
              <span>API Recherche d’Entreprises (DINUM)</span>
            </h4>
            {hasSearched && !loadingApi && (
              <span className="font-mono-num text-xs" style={{ color: 'var(--text-muted)' }}>
                {companies.length} affichée(s) / {companiesTotal.toLocaleString('fr-FR')} résultat(s)
              </span>
            )}
          </div>

          {companiesError && (
            <div
              role="alert"
              className="p-4 rounded-md border text-sm"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-text)',
                borderColor: 'var(--accent-border)',
              }}
            >
              {companiesError}
            </div>
          )}

          {loadingApi ? (
            <div className="app-surface border rounded-md p-6 flex items-center gap-3 text-sm">
              <Loader2 className="w-5 h-5 animate-spin" style={{ color: 'var(--accent-text)' }} />
              <span>Interrogation directe de recherche-entreprises.api.gouv.fr et du BOAMP...</span>
            </div>
          ) : companies.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {companies.map((c) => {
                const fin = getLatestFinances(c);
                const signals = detectCompanySignals(c);
                return (
                  <div key={c.siren} className="app-surface border rounded-md p-4 sm:p-5 space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h5 className="font-editorial text-lg font-bold leading-snug">{c.nom_complet}</h5>
                        <p className="font-mono-num text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                          SIREN {c.siren} · Création : {c.date_creation ?? 'NC'} ·{' '}
                          {c.nombre_etablissements_ouverts ?? c.nombre_etablissements ?? 0} étab.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onAddFactToNotebook(
                            `${c.nom_complet} (SIREN ${c.siren}) — Création : ${c.date_creation ?? 'NC'}, Effectif : ${translateEffectif(c.tranche_effectif_salarie)}${fin?.ca ? `, CA ${fin.year} : ${formatEuros(fin.ca)}` : ''}.`,
                            `https://annuaire-entreprises.data.gouv.fr/entreprise/${c.siren}`,
                            'API Recherche Entreprises (DINUM)',
                          )
                        }
                        className="min-h-[48px] px-3 py-1.5 rounded-sm border text-xs font-semibold shrink-0 cursor-pointer hover:border-[var(--accent-text)]"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-hairline)',
                        }}
                        title="Ajouter ce fait sourcé au Carnet"
                      >
                        + Carnet
                      </button>
                    </div>

                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                      <div>
                        <dt style={{ color: 'var(--text-muted)' }}>Siège</dt>
                        <dd className="font-medium">
                          {c.siege?.libelle_commune
                            ? `${c.siege.code_postal ?? ''} ${c.siege.libelle_commune}`.trim()
                            : 'Non renseigné'}
                        </dd>
                      </div>
                      <div>
                        <dt style={{ color: 'var(--text-muted)' }}>Effectif</dt>
                        <dd className="font-medium">{translateEffectif(c.tranche_effectif_salarie)}</dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt style={{ color: 'var(--text-muted)' }}>Finances publiées (API)</dt>
                        <dd className="font-mono-num font-semibold">
                          {fin ? (
                            <>
                              {fin.year} : CA {formatEuros(fin.ca)} · Résultat net {formatEuros(fin.resultat_net)}
                              {fin.marginPct !== null
                                ? ` · Marge ${fin.marginPct.toFixed(1).replace('.', ',')} %`
                                : ''}
                            </>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>Aucun bilan publié dans l’API</span>
                          )}
                        </dd>
                      </div>
                    </dl>

                    {/* Complements */}
                    {(c.complements?.est_ess || c.complements?.est_service_public || c.complements?.est_association) && (
                      <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                        Compléments :{' '}
                        {[
                          c.complements.est_service_public && 'Service public',
                          c.complements.est_ess && 'Économie sociale et solidaire (ESS)',
                          c.complements.est_association && 'Association',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}

                    {/* Dirigeants + Remonter la cascade */}
                    {c.dirigeants && c.dirigeants.length > 0 && (
                      <div className="space-y-2 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                          Dirigeants ({c.dirigeants.length})
                        </p>
                        <ul className="space-y-2">
                          {c.dirigeants.slice(0, 6).map((d, idx) => {
                            const isMoral = d.type_dirigeant === 'personne morale' || Boolean(d.denomination);
                            const label = isMoral
                              ? d.denomination || 'Personne morale'
                              : `${d.prenoms ?? ''} ${d.nom ?? ''}`.trim() || 'Dirigeant';
                            return (
                              <li
                                key={idx}
                                className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
                              >
                                <span>
                                  <strong>{label}</strong>{' '}
                                  <span style={{ color: 'var(--text-muted)' }}>
                                    ({d.qualite ?? 'Dirigeant'}
                                    {d.siren ? ` · SIREN ${d.siren}` : ''})
                                  </span>
                                </span>
                                {isMoral && (
                                  <button
                                    type="button"
                                    onClick={() => handleCascadeClick(d.siren || d.denomination || label)}
                                    className="min-h-[48px] px-3 py-1 rounded-sm border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                    style={{
                                      backgroundColor: 'var(--accent-soft)',
                                      color: 'var(--accent-text)',
                                      borderColor: 'var(--accent-border)',
                                    }}
                                  >
                                    <GitBranch className="w-3.5 h-3.5" />
                                    <span>Remonter la cascade</span>
                                  </button>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}

                    {/* Automatic factual signals */}
                    {signals.length > 0 && (
                      <div
                        className="p-3 rounded-sm border space-y-1.5 text-xs leading-relaxed"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-strong)',
                        }}
                      >
                        <p className="font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent-text)' }}>
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Signaux factuels automatiques (à vérifier)</span>
                        </p>
                        {signals.map((sig, i) => (
                          <p key={i} style={{ color: 'var(--text-secondary)' }}>
                            • {sig}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : hasSearched ? (
            <p className="text-sm app-surface border rounded-md p-4" style={{ color: 'var(--text-muted)' }}>
              Aucune entreprise trouvée pour « {query} » dans l’API DINUM. Essayez la raison sociale exacte ou un numéro SIREN à 9 chiffres.
            </p>
          ) : (
            <p className="text-sm app-surface border rounded-md p-4" style={{ color: 'var(--text-muted)' }}>
              Saisissez un nom ou cliquez sur un exemple rapide ci-dessus pour interroger l’API Recherche d’Entreprises et le BOAMP en temps réel.
            </p>
          )}
        </div>

        {/* BOAMP Marchés publics */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-base font-bold flex items-center gap-2">
              <FileText className="w-4 h-4" style={{ color: 'var(--accent-text)' }} />
              <span>API BOAMP — Marchés publics (DILA)</span>
            </h4>
            {hasSearched && !loadingApi && (
              <span className="font-mono-num text-xs" style={{ color: 'var(--text-muted)' }}>
                {boamp.length} affichés / {boampTotal.toLocaleString('fr-FR')} avis recensés
              </span>
            )}
          </div>

          {boampError && (
            <div
              role="alert"
              className="p-4 rounded-md border text-sm"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-text)',
                borderColor: 'var(--accent-border)',
              }}
            >
              {boampError}
            </div>
          )}

          {!loadingApi && boamp.length > 0 && (
            <div className="space-y-2.5">
              {boamp.map((rec, idx) => {
                const url =
                  rec.url_avis ||
                  (rec.idweb ? `https://www.boamp.fr/pages/avis/?q=idweb:%22${encodeURIComponent(rec.idweb)}%22` : 'https://www.boamp.fr/');
                return (
                  <div
                    key={rec.idweb ?? idx}
                    className="app-surface border rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                        <span className="font-mono-num font-semibold">{rec.dateparution ?? 'Date NC'}</span>
                        <span>·</span>
                        <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {rec.nomacheteur ?? 'Acheteur non précisé'}
                        </span>
                        {rec.nature_libelle && (
                          <>
                            <span>·</span>
                            <span>{rec.nature_libelle}</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm leading-snug">{rec.objet ?? 'Objet non renseigné'}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onAddFactToNotebook(
                            `Avis BOAMP (${rec.dateparution ?? 'NC'}) — Acheteur : ${rec.nomacheteur ?? 'NC'} — Objet : ${(rec.objet ?? '').slice(0, 180)}`,
                            url,
                            'API BOAMP (DILA)',
                          )
                        }
                        className="min-h-[48px] px-3 py-1.5 rounded-sm border text-xs font-semibold cursor-pointer"
                        style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
                      >
                        + Carnet
                      </button>
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[48px] px-3 py-1.5 rounded-sm border text-xs font-semibold inline-flex items-center gap-1"
                        style={{
                          borderColor: 'var(--accent-border)',
                          color: 'var(--accent-text)',
                          backgroundColor: 'var(--accent-soft)',
                        }}
                      >
                        <span>BOAMP</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!loadingApi && hasSearched && boamp.length === 0 && !boampError && (
            <p className="text-sm app-surface border rounded-md p-4" style={{ color: 'var(--text-muted)' }}>
              Aucun avis de marché public BOAMP ne correspond directement à « {query} ».
            </p>
          )}
        </div>

        {/* Official 1-click Gateways */}
        <div className="space-y-3 pt-2">
          <h4 className="text-base font-bold">Passerelles directes en 1 clic vers les registres officiels</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {gateways.map((gw) => (
              <a
                key={gw.label}
                href={gw.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] app-surface border rounded-md p-3.5 flex items-start justify-between gap-2 transition-colors hover:border-[var(--accent-text)]"
              >
                <div className="space-y-0.5">
                  <span className="text-sm font-semibold block">{gw.label}</span>
                  <span className="text-xs block" style={{ color: 'var(--text-muted)' }}>
                    {gw.description}
                  </span>
                </div>
                <ArrowUpRight className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent-text)' }} />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION B — PISTES D'ENQUÊTE & CONSEIL MULTI-IA RÉEL (BYOK) */}
      <div className="app-surface border rounded-md p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent-text)' }}>
              2. Pistes d’enquête à vérifier · Zéro simulation
            </p>
            <h3 className="font-editorial text-2xl font-bold">
              Conseil Multi-IA réel (BYOK)
            </h3>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Injecte automatiquement les données officielles DINUM/BOAMP ci-dessus, vos détecteurs choisis et votre profil actif (<strong>{profile}</strong>). Aucune réponse n’est simulée si aucune clé n’est enregistrée.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="app-btn-secondary px-4 py-2.5 rounded-md text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            <span>
              {aiSettings.apiKey ? `Clé ${aiSettings.provider.toUpperCase()} prête` : 'Configurer ma clé IA'}
            </span>
          </button>
        </div>

        {/* Optional pasted text */}
        <label className="block space-y-1.5">
          <span className="text-sm font-semibold">
            Texte ou extrait complémentaire à analyser (facultatif)
          </span>
          <textarea
            rows={3}
            value={extraContext}
            onChange={(e) => setExtraContext(e.target.value)}
            placeholder="Collez un extrait de rapport, une délibération, un extrait de bilan ou un article à croiser avec les API officielles..."
            className="app-input w-full px-3.5 py-2.5 rounded-md text-sm"
          />
        </label>

        {/* Selected detectors */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">
              Détecteurs activés ({selectedDetectorIds.length} / 50)
            </span>
            <button
              type="button"
              onClick={() => setShowDetectorPicker((v) => !v)}
              className="min-h-[48px] px-3 py-1.5 rounded-sm border text-xs font-semibold cursor-pointer"
              style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-subtle)' }}
            >
              {showDetectorPicker ? 'Masquer la liste des 50 détecteurs' : 'Choisir parmi les 50 détecteurs'}
            </button>
          </div>

          {selectedDetectorIds.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedDetectorIds.map((id) => {
                const d = detectors.find((x) => x.id === id);
                if (!d) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleDetector(id)}
                    className="min-h-[48px] px-3 py-1 rounded-sm border text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-text)',
                      borderColor: 'var(--accent-border)',
                    }}
                  >
                    #{d.id} {d.titre} ×
                  </button>
                );
              })}
            </div>
          )}

          {showDetectorPicker && (
            <div
              className="max-h-60 overflow-y-auto p-3 rounded-md border grid grid-cols-1 sm:grid-cols-2 gap-1.5"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
            >
              {detectors.map((d) => {
                const checked = selectedDetectorIds.includes(d.id);
                return (
                  <label
                    key={d.id}
                    className="min-h-[48px] flex items-center gap-2.5 px-2.5 py-1.5 rounded-sm text-xs cursor-pointer hover:bg-[var(--bg-surface)]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDetector(d.id)}
                      className="w-4 h-4 shrink-0 accent-[#991B1B]"
                    />
                    <span>
                      <strong className="font-mono-num">#{d.id}</strong> {d.titre}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleRunMultiAI}
            disabled={loadingAI}
            className="app-btn-primary px-5 py-3 rounded-md font-semibold text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loadingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>Générer des pistes d’enquête sur ce nom</span>
          </button>

          {(hasSearched || aiResults.length > 0) && (
            <button
              type="button"
              onClick={handleConvertToLocalCard}
              className="app-btn-secondary px-4 py-3 rounded-md font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <BookmarkPlus className="w-4 h-4" style={{ color: 'var(--accent-text)' }} />
              <span>Transformer cette enquête en Fiche Locale dans le Mur des Noms</span>
            </button>
          )}
        </div>

        {feedbackMsg && (
          <div
            role="status"
            className="p-3 rounded-md border text-sm font-medium"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-text)',
              borderColor: 'var(--accent-border)',
            }}
          >
            {feedbackMsg}
          </div>
        )}

        {/* Real AI Results */}
        {aiResults.length > 0 && (
          <div className="space-y-4 pt-3">
            <div
              className="p-3 rounded-sm border text-xs leading-relaxed"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)' }}
            >
              <strong>Séparation stricte Faits / Pistes :</strong> Les analyses IA ci-dessous sont des <em>pistes d’enquête à vérifier</em> sur sources primaires, et non des preuves judiciaires. Toute personne non condamnée définitivement reste présumée innocente.
            </div>

            <div className="grid grid-cols-1 gap-4">
              {aiResults.map((res, idx) => (
                <div
                  key={`${res.model}-${idx}`}
                  className="border rounded-md p-4 sm:p-5 space-y-3"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: res.ok ? 'var(--border-strong)' : 'var(--accent-border)',
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
                        Angle : {res.angle}
                      </span>
                      <h4 className="font-mono-num text-sm font-bold">{res.model}</h4>
                    </div>
                    <div className="font-mono-num text-xs" style={{ color: 'var(--text-muted)' }}>
                      {res.statusCode ? `HTTP ${res.statusCode} · ` : ''}
                      {res.latencyMs} ms
                    </div>
                  </div>

                  {res.ok && res.content ? (
                    <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                      {res.content}
                    </div>
                  ) : (
                    <div
                      role="alert"
                      className="text-sm font-medium"
                      style={{ color: 'var(--accent-text)' }}
                    >
                      Erreur réelle : {res.error}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
