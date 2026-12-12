import { useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  Compass,
  FolderKanban,
  Search,
  Settings,
  Users,
  Wrench,
} from 'lucide-react';
import { INITIAL_CASES } from './data/cases';
import { DETECTORS } from './data/detectors';
import type {
  AISettings,
  AppTab,
  CaseItem,
  DetectorItem,
  EntityType,
  GraphEdge,
  GraphNode,
  InvestigationDossier,
  ProfileRole,
} from './types';
import {
  clearAllLocalData,
  createDefaultDossier,
  DEFAULT_AI_SETTINGS,
  exportLocalBackupJSON,
  loadActiveDossierId,
  loadAISettings,
  loadDossiers,
  loadLocalCases,
  loadProfile,
  saveActiveDossierId,
  saveAISettings,
  saveDossiers,
  saveLocalCases,
  saveProfile,
} from './utils/storage';
import { WallOfNames } from './components/WallOfNames';
import { CaseDetail } from './components/CaseDetail';
import { LiveSearchTab } from './components/LiveSearchTab';
import { DetectorsTab } from './components/DetectorsTab';
import { ToolboxTab } from './components/ToolboxTab';
import { NotebookTab } from './components/NotebookTab';
import { SettingsDrawer } from './components/SettingsDrawer';
import { octet, parametre } from './utils/octet';

const PROFILES: ProfileRole[] = ['Citoyen', 'Journaliste', 'Police financière', 'Parlementaire'];

function mapCategoryToEntityType(cat: CaseItem['categorie']): EntityType {
  switch (cat) {
    case 'Personnes':
      return 'Personne';
    case 'Entreprises & Fonds':
      return 'Entreprise / Fonds';
    case 'Organismes & Systèmes':
      return 'Organisme public';
    case 'Détournements & Affaires':
      return 'Affaire';
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('noms');
  const [profile, setProfile] = useState<ProfileRole>(() => loadProfile());
  const [localCases, setLocalCases] = useState<CaseItem[]>(() => loadLocalCases());
  // Lien direct depuis Vigie Publique : ?entite=<identifiant de fiche>, accepté seulement s'il existe.
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(() => {
    const slug = parametre('entite', 80);
    return /^[a-z0-9-]+$/.test(slug) && INITIAL_CASES.some((c) => c.id === slug) ? slug : null;
  });

  const [aiSettings, setAiSettings] = useState<AISettings>(() => loadAISettings());
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [dossiers, setDossiers] = useState<InvestigationDossier[]>(() => loadDossiers());
  const [activeDossierId, setActiveDossierId] = useState<string>(() =>
    loadActiveDossierId(loadDossiers()),
  );

  // Cross-tab context state
  const [liveInitialQuery, setLiveInitialQuery] = useState('');
  const [liveInitialDetectors, setLiveInitialDetectors] = useState<number[]>([]);
  const [liveInitialContext, setLiveInitialContext] = useState('');
  const [highlightedDetectorId, setHighlightedDetectorId] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  // Synchronize exclusively with data-ab-theme ("jour" | "nuit") via MutationObserver
  useEffect(() => {
    const root = document.documentElement;
    if (!root.getAttribute('data-accent')) {
      root.setAttribute('data-accent', '#991B1B');
    }

    const syncTheme = () => {
      const raw = root.getAttribute('data-ab-theme');
      const normalized = raw === 'nuit' ? 'nuit' : 'jour';
      if (raw !== 'jour' && raw !== 'nuit') {
        root.setAttribute('data-ab-theme', 'jour');
      }
      if (normalized === 'nuit') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    syncTheme();
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.attributeName === 'data-ab-theme') {
          syncTheme();
        }
      }
    });
    observer.observe(root, { attributes: true, attributeFilter: ['data-ab-theme'] });
    return () => observer.disconnect();
  }, []);

  // Persist states locally
  useEffect(() => saveLocalCases(localCases), [localCases]);
  useEffect(() => saveAISettings(aiSettings), [aiSettings]);
  useEffect(() => saveDossiers(dossiers), [dossiers]);
  useEffect(() => saveActiveDossierId(activeDossierId), [activeDossierId]);
  useEffect(() => saveProfile(profile), [profile]);

  const allCases = useMemo(() => [...localCases, ...INITIAL_CASES], [localCases]);

  const selectedCase = useMemo(
    () => (selectedCaseId ? allCases.find((c) => c.id === selectedCaseId) ?? null : null),
    [allCases, selectedCaseId],
  );

  const activeDossier = useMemo(
    () => dossiers.find((d) => d.id === activeDossierId) ?? dossiers[0],
    [dossiers, activeDossierId],
  );

  function notify(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  }

  function handleUpdateActiveDossier(updated: InvestigationDossier) {
    setDossiers((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
  }

  function handleSeedCaseIntoGraph(item: CaseItem) {
    const existingNodes = [...activeDossier.nodes];
    const existingEdges = [...activeDossier.edges];

    const ensureNode = (label: string, type: EntityType, caseId?: string): GraphNode => {
      const found = existingNodes.find((n) => n.label.toLowerCase() === label.toLowerCase());
      if (found) return found;
      const created: GraphNode = {
        id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        label,
        type,
        caseId,
      };
      existingNodes.push(created);
      return created;
    };

    const mainNode = ensureNode(item.nom, mapCategoryToEntityType(item.categorie), item.id);

    for (const linkedName of item.nomsLies) {
      const linkedCase = allCases.find((c) => c.nom === linkedName);
      const linkedType: EntityType = linkedCase
        ? mapCategoryToEntityType(linkedCase.categorie)
        : 'Entreprise / Fonds';
      const targetNode = ensureNode(linkedName, linkedType, linkedCase?.id);

      const alreadyEdge = existingEdges.some(
        (e) =>
          (e.sourceId === mainNode.id && e.targetId === targetNode.id) ||
          (e.sourceId === targetNode.id && e.targetId === mainNode.id),
      );
      if (!alreadyEdge && mainNode.id !== targetNode.id) {
        const edge: GraphEdge = {
          id: `e_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          sourceId: mainNode.id,
          targetId: targetNode.id,
          relation: 'CJIP / Affaire',
        };
        existingEdges.push(edge);
      }
    }

    const pinnedCaseIds = activeDossier.pinnedCaseIds.includes(item.id)
      ? activeDossier.pinnedCaseIds
      : [...activeDossier.pinnedCaseIds, item.id];

    handleUpdateActiveDossier({
      ...activeDossier,
      pinnedCaseIds,
      nodes: existingNodes,
      edges: existingEdges,
    });
    notify(`« ${item.nom} » et ses liens ont été ajoutés au dossier « ${activeDossier.nom} ».`);
  }

  function handleSelectCaseByName(name: string) {
    const found = allCases.find((c) => c.nom.toLowerCase() === name.toLowerCase());
    if (found) {
      setSelectedCaseId(found.id);
      setActiveTab('noms');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setLiveInitialQuery(name);
      setActiveTab('live');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function handleOpenDetector(detectorId: number) {
    setHighlightedDetectorId(detectorId);
    setActiveTab('mecanismes');
  }

  function handleLaunchLiveApi(query: string) {
    setLiveInitialQuery(query);
    setActiveTab('live');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleLaunchMultiAI(item: CaseItem) {
    setLiveInitialQuery(item.requeteApi);
    setLiveInitialDetectors(item.mecanismesIds);
    setLiveInitialContext(
      `Dossier de référence : ${item.nom} (${item.statut}). ${item.resume30s}`,
    );
    setActiveTab('live');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleApplyDetectorToAI(det: DetectorItem) {
    setLiveInitialDetectors((prev) => (prev.includes(det.id) ? prev : [...prev, det.id]));
    setActiveTab('live');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    notify(`Détecteur #${det.id} ajouté à votre enquête Live / Multi-IA.`);
  }

  function handleAddDetectorChecklist(det: DetectorItem) {
    const newLeads = det.questionsCles.map((q, idx) => ({
      id: `l_det_${det.id}_${idx}_${Date.now()}`,
      texte: q,
      statut: 'À vérifier' as const,
      origine: `Détecteur #${det.id} — ${det.titre}`,
      dateAjout: new Date().toLocaleDateString('fr-FR'),
    }));
    handleUpdateActiveDossier({
      ...activeDossier,
      leads: [...newLeads, ...activeDossier.leads],
    });
    notify(`Check-list du détecteur #${det.id} ajoutée au Carnet (« ${activeDossier.nom} »).`);
  }

  function handleAddFactToNotebook(texte: string, source: string, provenance: string) {
    handleUpdateActiveDossier({
      ...activeDossier,
      facts: [
        {
          id: `f_live_${Date.now()}`,
          texte,
          source,
          provenance,
          dateAjout: new Date().toLocaleDateString('fr-FR'),
        },
        ...activeDossier.facts,
      ],
    });
    notify(`Fait sourcé enregistré dans « ${activeDossier.nom} ».`);
  }

  function handleExportBackup() {
    const json = exportLocalBackupJSON(localCases, dossiers, profile);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `index-argent-magique-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function handleImportBackup(jsonText: string): { ok: boolean; message: string } {
    try {
      const parsed = JSON.parse(jsonText);
      const liste = (v: unknown): v is unknown[] => Array.isArray(v);
      const casValides = liste(parsed.localCases)
        ? (parsed.localCases as CaseItem[]).filter(
            (c) => c && typeof c.id === 'string' && typeof c.nom === 'string' && liste(c.etapes) && liste(c.sources) && liste(c.nomsLies) && liste(c.mecanismesIds),
          )
        : [];
      const dossiersValides = liste(parsed.dossiers)
        ? (parsed.dossiers as InvestigationDossier[]).filter(
            (d) => d && typeof d.id === 'string' && [d.pinnedCaseIds, d.facts, d.leads, d.timeline, d.nodes, d.edges].every(liste),
          )
        : [];
      if (casValides.length === 0 && dossiersValides.length === 0) {
        return { ok: false, message: 'Ce fichier n’est pas une sauvegarde de cette application : rien n’a été modifié.' };
      }
      if (liste(parsed.localCases)) setLocalCases(casValides);
      if (dossiersValides.length > 0) {
        setDossiers(dossiersValides);
        setActiveDossierId(dossiersValides[0].id);
      }
      if (PROFILES.includes(parsed.profile)) {
        setProfile(parsed.profile);
      }
      return { ok: true, message: 'Sauvegarde locale restaurée avec succès.' };
    } catch {
      return { ok: false, message: 'Fichier JSON invalide : restauration annulée.' };
    }
  }

  function handleWipeAllLocal() {
    clearAllLocalData();
    const fresh = createDefaultDossier();
    setLocalCases([]);
    setAiSettings({ ...DEFAULT_AI_SETTINGS });
    setDossiers([fresh]);
    setActiveDossierId(fresh.id);
    setSelectedCaseId(null);
    notify('Toutes les données locales de votre navigateur ont été effacées.');
  }

  const TABS: { id: AppTab; label: string; shortLabel: string; icon: typeof Users }[] = [
    { id: 'noms', label: 'Les Noms', shortLabel: 'Les Noms', icon: Users },
    { id: 'live', label: 'Chercher un nom (Live)', shortLabel: 'Chercher', icon: Search },
    { id: 'mecanismes', label: '50 Mécanismes', shortLabel: '50 clés', icon: Compass },
    { id: 'outils', label: 'Boîte à outils', shortLabel: 'Outils', icon: Wrench },
    { id: 'carnet', label: 'Carnet & Graphe', shortLabel: 'Carnet', icon: FolderKanban },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Compact Application Header below Alphabette Global Bar */}
      <header
        className="border-b no-print"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
      >
        <div className="max-w-6xl mx-auto px-4 py-4 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <h1 className="font-editorial text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
                L’Index de l’Argent Magique
              </h1>
              <p className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
                Qui profite, et comment ? · Enquête & transparence sur l’argent public en France
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-2 text-xs font-semibold">
                <span style={{ color: 'var(--text-muted)' }}>Profil :</span>
                <select
                  value={profile}
                  onChange={(e) => setProfile(e.target.value as ProfileRole)}
                  aria-label="Sélectionner votre profil d'enquêteur"
                  className="app-input px-3 py-2 rounded-md text-sm font-semibold cursor-pointer"
                >
                  {PROFILES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="app-btn-secondary px-4 py-2 rounded-md text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Settings className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-text)' }} />
                <span>Réglages & Clé IA</span>
              </button>
            </div>
          </div>

          {/* 5 Touch-Friendly Navigation Tabs (>= 48px) */}
          <nav
            aria-label="Navigation principale"
            className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    octet({ type: 'idle' });
                    setActiveTab(tab.id);
                    if (tab.id === 'noms') setSelectedCaseId(null);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className="min-h-[48px] px-3.5 py-2.5 rounded-md text-sm font-semibold border inline-flex items-center justify-center sm:justify-start gap-2 transition-colors cursor-pointer"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent)',
                          color: '#FFFFFF',
                          borderColor: 'var(--accent)',
                        }
                      : {
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-primary)',
                          borderColor: 'var(--border-hairline)',
                        }
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Subtle Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-md z-40 p-3.5 rounded-md border shadow-md text-sm font-semibold flex items-center gap-2 no-print"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--accent-text)',
            color: 'var(--text-primary)',
          }}
        >
          <BookMarked className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-text)' }} />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 sm:py-8">
        {activeTab === 'noms' &&
          (selectedCase ? (
            <CaseDetail
              item={selectedCase}
              allCases={allCases}
              detectors={DETECTORS}
              profile={profile}
              isPinned={activeDossier.pinnedCaseIds.includes(selectedCase.id)}
              onBack={() => setSelectedCaseId(null)}
              onSelectCaseByName={handleSelectCaseByName}
              onOpenDetector={handleOpenDetector}
              onLaunchLiveApi={handleLaunchLiveApi}
              onLaunchMultiAI={handleLaunchMultiAI}
              onPinToNotebook={handleSeedCaseIntoGraph}
            />
          ) : (
            <WallOfNames
              cases={allCases}
              onSelectCase={(item) => {
                setSelectedCaseId(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onAddLocalCase={(item) => {
                setLocalCases((prev) => [item, ...prev]);
                notify(`Fiche locale « ${item.nom} » ajoutée au Mur des Noms.`);
              }}
              onDeleteLocalCase={(id) => {
                setLocalCases((prev) => prev.filter((c) => c.id !== id));
                notify('Fiche locale supprimée.');
              }}
            />
          ))}

        {activeTab === 'live' && (
          <LiveSearchTab
            initialQuery={liveInitialQuery}
            initialDetectorIds={liveInitialDetectors}
            initialContext={liveInitialContext}
            detectors={DETECTORS}
            profile={profile}
            aiSettings={aiSettings}
            onOpenSettings={() => setSettingsOpen(true)}
            onTransformToLocalCase={(item) => {
              setLocalCases((prev) => [item, ...prev]);
            }}
            onAddFactToNotebook={handleAddFactToNotebook}
          />
        )}

        {activeTab === 'mecanismes' && (
          <DetectorsTab
            detectors={DETECTORS}
            cases={allCases}
            highlightedDetectorId={highlightedDetectorId}
            onSelectCase={(item) => {
              setSelectedCaseId(item.id);
              setActiveTab('noms');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onApplyToAI={handleApplyDetectorToAI}
            onAddChecklistToNotebook={handleAddDetectorChecklist}
          />
        )}

        {activeTab === 'outils' && (
          <ToolboxTab
            onLookupSiren={(siren) => {
              setLiveInitialQuery(siren);
              setActiveTab('live');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'carnet' && (
          <NotebookTab
            dossiers={dossiers}
            activeDossier={activeDossier}
            allCases={allCases}
            onSelectDossier={(id) => setActiveDossierId(id)}
            onCreateDossier={(name) => {
              const created = createDefaultDossier(name);
              setDossiers((prev) => [...prev, created]);
              setActiveDossierId(created.id);
              notify(`Dossier « ${name} » créé localement.`);
            }}
            onDeleteDossier={(id) => {
              const remaining = dossiers.filter((d) => d.id !== id);
              if (remaining.length > 0) {
                setDossiers(remaining);
                setActiveDossierId(remaining[0].id);
              }
            }}
            onUpdateDossier={handleUpdateActiveDossier}
            onSelectCase={(item) => {
              setSelectedCaseId(item.id);
              setActiveTab('noms');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSeedCaseIntoGraph={handleSeedCaseIntoGraph}
          />
        )}
      </main>

      {/* Quiet Editorial & Legal Footer */}
      <footer
        className="border-t py-6 px-4 text-xs leading-relaxed no-print"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-muted)',
        }}
      >
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="max-w-3xl">
            <strong>Rigueur juridique & déontologie :</strong> Application 100 % statique, zéro serveur, zéro cookie et zéro traceur. Chaque dossier distingue strictement les condamnations définitives, les CJIP sans aveu de culpabilité, les rapports officiels, les mécanismes légaux et les enquêtes en cours (présomption d’innocence — article 9-1 du Code civil).
          </p>
          <p className="font-mono-num shrink-0">
            28 histoires · 50 détecteurs · 20 fiches anti-jargon
          </p>
        </div>
      </footer>

      {/* Collapsible Settings & BYOK AI Drawer */}
      <SettingsDrawer
        open={settingsOpen}
        settings={aiSettings}
        onClose={() => setSettingsOpen(false)}
        onSaveSettings={(next) => setAiSettings(next)}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onWipeAllLocal={handleWipeAllLocal}
      />
    </div>
  );
}
