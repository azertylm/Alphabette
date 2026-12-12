import { useCallback, useEffect, useState } from 'react';
import {
  Calculator,
  CheckSquare,
  PhoneOff,
  Scale,
  Shield,
  SlidersHorizontal,
  Tag,
} from 'lucide-react';
import AdvancedDrawer from './components/AdvancedDrawer';
import ContratsModule from './components/ContratsModule';
import DemarchageModule from './components/DemarchageModule';
import MesDroitsModule from './components/MesDroitsModule';
import PetitesCasesModule from './components/PetitesCasesModule';
import PrintSheet from './components/PrintSheet';
import PromessesModule from './components/PromessesModule';
import type {
  AvoidedTrapEntry,
  CallLogEntry,
  OpenRouterConfig,
  PrintDocument,
  SavedSimulation,
  TabId,
} from './types';
import {
  clearAllLocalData,
  DEFAULT_OPENROUTER_MODEL,
  loadCalls,
  loadOpenRouterConfig,
  loadSimulations,
  loadTraps,
  saveCalls,
  saveOpenRouterConfig,
  saveSimulations,
  saveTraps,
} from './utils/storage';

const TABS: Array<{ id: TabId; label: string; shortLabel: string; icon: typeof PhoneOff }> = [
  { id: 'demarchage', label: 'Démarchage', shortLabel: 'Démarch.', icon: PhoneOff },
  { id: 'cases', label: 'Petites cases', shortLabel: 'Cases', icon: CheckSquare },
  { id: 'contrats', label: 'Contrats', shortLabel: 'Contrats', icon: Calculator },
  { id: 'promesses', label: 'Promesses', shortLabel: 'Promesses', icon: Tag },
  { id: 'droits', label: 'Mes droits', shortLabel: 'Droits', icon: Scale },
];

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('demarchage');
  const [theme, setTheme] = useState<'jour' | 'nuit'>('jour');
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const [calls, setCalls] = useState<CallLogEntry[]>(() => loadCalls());
  const [traps, setTraps] = useState<AvoidedTrapEntry[]>(() => loadTraps());
  const [simulations, setSimulations] = useState<SavedSimulation[]>(() => loadSimulations());
  const [openRouterConfig, setOpenRouterConfig] = useState<OpenRouterConfig>(() =>
    loadOpenRouterConfig()
  );

  const [printDoc, setPrintDoc] = useState<PrintDocument | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Synchronisation immédiate avec data-ab-theme et la classe .dark gérés par alphabette-barre.js
  useEffect(() => {
    const root = document.documentElement;
    if (root.getAttribute('data-accent') !== '#9F1239') {
      root.setAttribute('data-accent', '#9F1239');
    }

    const syncTheme = () => {
      const abTheme = root.getAttribute('data-ab-theme');
      const isNight =
        abTheme === 'nuit' || (abTheme !== 'jour' && root.classList.contains('dark'));
      setTheme(isNight ? 'nuit' : 'jour');
    };

    syncTheme();

    const observer = new MutationObserver(() => {
      syncTheme();
    });

    observer.observe(root, {
      attributes: true,
      attributeFilter: ['data-ab-theme', 'class'],
    });

    return () => observer.disconnect();
  }, []);

  // Persistance automatique dans localStorage
  useEffect(() => {
    saveCalls(calls);
  }, [calls]);

  useEffect(() => {
    saveTraps(traps);
  }, [traps]);

  useEffect(() => {
    saveSimulations(simulations);
  }, [simulations]);

  useEffect(() => {
    saveOpenRouterConfig(openRouterConfig);
  }, [openRouterConfig]);

  // Nettoyage après impression ciblée
  useEffect(() => {
    const handleAfterPrint = () => {
      document.body.removeAttribute('data-print-mode');
      setPrintDoc(null);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  const notify = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const handlePrint = useCallback((doc: PrintDocument) => {
    setPrintDoc(doc);
    document.body.setAttribute('data-print-mode', doc.mode);
    window.setTimeout(() => {
      window.print();
    }, 60);
  }, []);

  const handleTabChange = (id: TabId) => {
    setActiveTab(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <div
        className="min-h-dvh flex flex-col sp-no-print"
        data-theme-active={theme}
        style={{ backgroundColor: 'var(--sp-bg)', color: 'var(--sp-text)' }}
      >
        {/* Contenu principal avec marge supérieure confortable sous la barre Alphabette */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-3.5 sm:px-6 pt-5 sm:pt-7 pb-28 md:pb-12">
          {/* En-tête compact dans la page (sans barre supérieure concurrente) */}
          <header className="pb-5 sm:pb-6 border-b" style={{ borderColor: 'var(--sp-border)' }}>
            <div className="flex items-center gap-3">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: 'var(--sp-accent)', color: '#FFFFFF' }}
                aria-hidden="true"
              >
                <Shield className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
                  SansPiège
                </h1>
                <p className="mt-1 text-sm sm:text-base leading-snug" style={{ color: 'var(--sp-text-muted)' }}>
                  Repérer les pièges commerciaux, couper le démarchage et défendre ses droits simplement, tout reste sur votre appareil.
                </p>
              </div>
            </div>

            {/* Navigation principale sur tablette et ordinateur */}
            <nav
              aria-label="Outils de SansPiège"
              className="hidden md:grid grid-cols-5 gap-2 mt-6 sp-desktop-nav"
            >
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTabChange(tab.id)}
                    aria-current={active ? 'page' : undefined}
                    className="min-h-[50px] px-3 py-2.5 rounded-xl font-semibold text-sm lg:text-base border flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--sp-accent)',
                            color: '#FFFFFF',
                            borderColor: 'var(--sp-accent)',
                          }
                        : {
                            backgroundColor: 'var(--sp-surface)',
                            color: 'var(--sp-text)',
                            borderColor: 'var(--sp-border)',
                          }
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </header>

          {/* Module actif */}
          <div className="mt-6">
            {activeTab === 'demarchage' && (
              <DemarchageModule
                calls={calls}
                onAddCall={(entry) =>
                  setCalls((prev) => [{ ...entry, id: createId() }, ...prev])
                }
                onDeleteCall={(id) =>
                  setCalls((prev) => prev.filter((item) => item.id !== id))
                }
                onPrint={handlePrint}
                onNotify={notify}
              />
            )}

            {activeTab === 'cases' && (
              <PetitesCasesModule
                openRouterConfig={openRouterConfig}
                onOpenAdvanced={() => setAdvancedOpen(true)}
              />
            )}

            {activeTab === 'contrats' && (
              <ContratsModule
                simulations={simulations}
                onSaveSimulation={(sim) =>
                  setSimulations((prev) => [{ ...sim, id: createId() }, ...prev])
                }
                onDeleteSimulation={(id) =>
                  setSimulations((prev) => prev.filter((item) => item.id !== id))
                }
                onPrint={handlePrint}
                onNotify={notify}
              />
            )}

            {activeTab === 'promesses' && <PromessesModule />}

            {activeTab === 'droits' && (
              <MesDroitsModule
                traps={traps}
                onAddTrap={(entry) =>
                  setTraps((prev) => [{ ...entry, id: createId() }, ...prev])
                }
                onDeleteTrap={(id) =>
                  setTraps((prev) => prev.filter((item) => item.id !== id))
                }
                onPrint={handlePrint}
                onNotify={notify}
              />
            )}
          </div>

          {/* Pied de page sobre + bouton discret Outils avancés */}
          <footer
            className="mt-10 pt-6 border-t flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sp-advanced-trigger"
            style={{ borderColor: 'var(--sp-border)' }}
          >
            <p className="text-sm" style={{ color: 'var(--sp-text-muted)' }}>
              Vos saisies restent sur cet appareil. Aucun compte, aucune publicité.
            </p>
            <button
              type="button"
              onClick={() => setAdvancedOpen(true)}
              className="sp-btn-secondary text-sm shrink-0"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Outils avancés
            </button>
          </footer>
        </main>

        {/* Navigation fixe en bas sur mobile (optimisée 360 px, >= 48 px de hauteur) */}
        <nav
          aria-label="Navigation principale mobile"
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t sp-mobile-nav"
          style={{
            backgroundColor: 'var(--sp-surface)',
            borderColor: 'var(--sp-border)',
          }}
        >
          <div className="grid grid-cols-5">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={tab.label}
                  className="min-h-[58px] px-1 py-1.5 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
                  style={
                    active
                      ? {
                          color: 'var(--sp-accent-text)',
                          backgroundColor: 'var(--sp-accent-soft)',
                        }
                      : {
                          color: 'var(--sp-text-muted)',
                          backgroundColor: 'transparent',
                        }
                  }
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="sp-nav-label font-semibold leading-none whitespace-nowrap">
                    {tab.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Tiroir discret Outils avancés */}
        <AdvancedDrawer
          open={advancedOpen}
          onClose={() => setAdvancedOpen(false)}
          openRouterConfig={openRouterConfig}
          onSaveOpenRouter={(cfg) => setOpenRouterConfig(cfg)}
          calls={calls}
          traps={traps}
          simulations={simulations}
          onImportBackup={(data) => {
            setCalls(data.calls);
            setTraps(data.traps);
            setSimulations(data.simulations);
          }}
          onClearAll={() => {
            clearAllLocalData();
            setCalls([]);
            setTraps([]);
            setSimulations([]);
            setOpenRouterConfig({ apiKey: '', model: DEFAULT_OPENROUTER_MODEL });
          }}
          onNotify={notify}
        />

        {/* Retour visuel doux et immédiat */}
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[2100] w-max px-5 py-3 rounded-xl shadow-lg text-sm sm:text-base font-semibold max-w-[92vw] text-center"
            style={{
              backgroundColor: 'var(--sp-accent)',
              color: '#FFFFFF',
            }}
          >
            {toastMessage}
          </div>
        )}
      </div>

      {/* Feuille d'impression dédiée (Stop Pub ou courrier généré) */}
      <PrintSheet doc={printDoc} />
    </>
  );
}
