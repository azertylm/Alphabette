import React, { useCallback, useState } from 'react';
import { BookMarked, Compass, ListChecks, Wrench } from 'lucide-react';
import { useAlphabetteTheme } from './hooks/useAlphabetteTheme';
import { useLocalStorage } from './hooks/useLocalStorage';
import { DEFAULT_AI_CONFIG } from './services/aiClient';
import { SettingsDrawer } from './components/SettingsDrawer';
import { InvestigationModule } from './components/InvestigationModule';
import { DetectorsModule } from './components/DetectorsModule';
import { ToolboxModule } from './components/ToolboxModule';
import { NotebookModule } from './components/NotebookModule';
import { octet, parametre } from './utils/octet';
import type {
  AiConfig,
  DetectorItem,
  MainTab,
  NotebookData,
  SavedDossierNote,
  TransparencyLogEntry,
} from './types';

const EMPTY_NOTEBOOK: NotebookData = {
  dossiers: [],
  timeline: [],
  relations: [],
};

export default function App() {
  // Synchronisation thème jour / nuit exclusivement via MutationObserver sur data-ab-theme
  const theme = useAlphabetteTheme();

  const [activeTab, setActiveTab] = useState<MainTab>('enquete');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeDetector, setActiveDetector] = useState<DetectorItem | null>(null);

  const [aiConfig, setAiConfig] = useLocalStorage<AiConfig>(
    'vigie_publique_ai_config_v1',
    DEFAULT_AI_CONFIG
  );

  const [notebook, setNotebook] = useLocalStorage<NotebookData>(
    'vigie_publique_carnet_v1',
    EMPTY_NOTEBOOK
  );

  const [transparencyLog, setTransparencyLog] = useState<TransparencyLogEntry[]>([]);

  const handleLogEvent = useCallback(
    (source: string, detail: string, status: TransparencyLogEntry['status']) => {
      setTransparencyLog((prev) => [
        {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          source,
          detail,
          status,
        },
        ...prev.slice(0, 39),
      ]);
    },
    []
  );

  const handleApplyDetector = useCallback(
    (detector: DetectorItem) => {
      setActiveDetector(detector);
      setActiveTab('enquete');
      handleLogEvent(
        'Grille d’enquête',
        `Détecteur #${detector.id} (${detector.title}) appliqué au dossier en cours.`,
        'local'
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [handleLogEvent]
  );

  const handleSaveToNotebook = useCallback(
    (dossier: SavedDossierNote) => {
      setNotebook((prev) => ({
        ...prev,
        dossiers: [dossier, ...prev.dossiers],
      }));
      handleLogEvent('Carnet local', `Dossier « ${dossier.title} » enregistré en localStorage.`, 'local');
    },
    [setNotebook, handleLogEvent]
  );

  // Déontologie : à l'ouverture, Octet se tient à la balance près du titre (sans bulle : aucune fenêtre au démarrage).
  React.useEffect(() => {
    if (!parametre('q', 120)) octet({ type: 'deontology', silencieux: true });
  }, []);

  const tabs: { id: MainTab; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    {
      id: 'enquete',
      label: 'Enquête Open Data',
      shortLabel: 'Enquête',
      icon: <Compass className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'detecteurs',
      label: '50 Détecteurs',
      shortLabel: '50 Grilles',
      icon: <ListChecks className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'outils',
      label: 'Boîte à Outils',
      shortLabel: 'Outils',
      icon: <Wrench className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'carnet',
      label: `Carnet (${notebook.dossiers.length + notebook.timeline.length + notebook.relations.length})`,
      shortLabel: 'Carnet',
      icon: <BookMarked className="w-4 h-4 shrink-0" />,
    },
  ];

  return (
    <div
      data-vigie-theme={theme}
      className="min-h-screen w-full overflow-x-hidden"
    >
      <main className="max-w-6xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 space-y-6">
        {/* Titre éditorial sobre (aucune barre de navigation personnelle ni boutons jour/nuit/police/voix) */}
        <section className="border-b border-[var(--vp-border)] pb-5 space-y-2.5">
          <p className="text-xs font-medium text-[var(--vp-text-muted)]">
            Outil statique sans serveur · Données publiques françaises en direct · Présomption d’innocence
          </p>
          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight leading-tight text-[var(--vp-text)]">
            Vigie Publique
          </h1>
          <p className="text-sm sm:text-base text-[var(--vp-text-muted)] max-w-3xl leading-relaxed">
            Boussole d’enquête sur l’argent public, les marchés publics, les conflits d’intérêts et
            la finance opaque. Cet outil aide à formuler des{' '}
            <strong className="text-[var(--vp-text)]">pistes d’enquête documentées à vérifier</strong>
            , jamais des accusations.
          </p>
        </section>

        {/* Sélecteur des 4 modules de travail (zones tactiles >= 48px, mobile-first 360px) */}
        <div
          role="tablist"
          aria-label="Modules de Vigie Publique"
          className="grid grid-cols-2 md:grid-cols-4 gap-2 no-print"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  if (tab.id !== activeTab) octet({ type: 'idle' });
                  setActiveTab(tab.id);
                }}
                className={`min-h-[48px] px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 border whitespace-nowrap ${
                  active
                    ? 'vp-btn-primary border-transparent'
                    : 'vp-btn-secondary'
                }`}
              >
                {tab.icon}
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Module 5 : Tiroir repliable Réglages & Clé IA */}
        <div className="no-print">
          <SettingsDrawer
            open={settingsOpen}
            onToggle={() => setSettingsOpen((o) => !o)}
            config={aiConfig}
            onChangeConfig={setAiConfig}
            notebook={notebook}
            onImportNotebook={setNotebook}
            transparencyLog={transparencyLog}
            onLogEvent={handleLogEvent}
          />
        </div>

        {/* Vue active */}
        <div role="tabpanel">
          {activeTab === 'enquete' && (
            <InvestigationModule
              aiConfig={aiConfig}
              activeDetector={activeDetector}
              onClearDetector={() => setActiveDetector(null)}
              onOpenSettings={() => setSettingsOpen(true)}
              onSaveToNotebook={handleSaveToNotebook}
              onLogEvent={handleLogEvent}
            />
          )}

          {activeTab === 'detecteurs' && (
            <DetectorsModule
              activeDetectorId={activeDetector?.id ?? null}
              onApplyDetector={handleApplyDetector}
            />
          )}

          {activeTab === 'outils' && <ToolboxModule />}

          {activeTab === 'carnet' && (
            <NotebookModule notebook={notebook} onChangeNotebook={setNotebook} />
          )}
        </div>

        {/* Pied de page déontologique sobre */}
        <footer className="border-t border-[var(--vp-border)] pt-5 pb-6 text-xs text-[var(--vp-text-muted)] space-y-1.5">
          <p>
            <strong>Vigie Publique</strong> — Application 100 % statique, zéro cookie, zéro traceur,
            zéro serveur intermédiaire.
          </p>
          <p>
            Sources interrogées directement depuis votre navigateur : API Recherche d’Entreprises
            (DINUM / INSEE / DGFiP / INPI) et API BOAMP (DILA). Toute piste méthodologique requiert
            une vérification sur pièce officielle et le respect strict de la présomption d’innocence.
          </p>
        </footer>
      </main>
    </div>
  );
}
