import { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  KeyRound,
  LifeBuoy,
  SearchCheck,
  Shield,
  SlidersHorizontal,
  Smartphone,
} from 'lucide-react';
import { AdvancedDrawer } from './components/AdvancedDrawer';
import { ModuleMotsDePasse } from './components/ModuleMotsDePasse';
import { ModulePhotosTraces } from './components/ModulePhotosTraces';
import { ModuleTelephone } from './components/ModuleTelephone';
import { ModuleUrgence } from './components/ModuleUrgence';
import { ModuleVerifier } from './components/ModuleVerifier';
import { PrintableBackupSheet } from './components/PrintableBackupSheet';
import { useAlphabetteTheme } from './hooks/useAlphabetteTheme';
import type { ClicSurStorage, OpenRouterConfig, TabId } from './types';
import {
  clearAllStorage,
  DEFAULT_STORAGE,
  loadStorage,
  saveStorage,
} from './utils/storage';

interface NavTab {
  id: TabId;
  label: string;
  mobileLabel: string;
  icon: typeof SearchCheck;
}

const NAV_TABS: NavTab[] = [
  { id: 'verifier', label: 'Vérifier', mobileLabel: 'Vérifier', icon: SearchCheck },
  { id: 'urgence', label: 'Urgence', mobileLabel: 'Urgence', icon: LifeBuoy },
  { id: 'motsdepasse', label: 'Mots de passe', mobileLabel: 'Mots passe', icon: KeyRound },
  { id: 'telephone', label: 'Téléphone', mobileLabel: 'Téléphone', icon: Smartphone },
  { id: 'photos', label: 'Photos & Traces', mobileLabel: 'Photos', icon: Camera },
];

export default function App() {
  // Synchronize with Alphabette bar's data-ab-theme ("jour" | "nuit")
  useAlphabetteTheme();

  const [activeTab, setActiveTab] = useState<TabId>('verifier');
  const [storage, setStorage] = useState<ClicSurStorage>(() => loadStorage());
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const closeAdvanced = useCallback(() => setAdvancedOpen(false), []);

  useEffect(() => {
    saveStorage(storage);
  }, [storage]);

  const handleTabChange = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleMapItem = (
    key: 'emergencyChecked' | 'passwordReflexChecked' | 'phonePreInstallChecked' | 'tracesChecked',
    itemId: string,
  ) => {
    setStorage((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [itemId]: !prev[key][itemId],
      },
    }));
  };

  const handleResetEmergencyPlan = (stepIds: string[]) => {
    setStorage((prev) => {
      const next = { ...prev.emergencyChecked };
      for (const id of stepIds) delete next[id];
      return { ...prev, emergencyChecked: next };
    });
  };

  const handleUpdateOpenRouter = (config: OpenRouterConfig) => {
    setStorage((prev) => ({
      ...prev,
      openRouter: config,
    }));
  };

  // La fiche de secours ne s'imprime que sur demande ; « Imprimer » (menu de la barre) garde la page affichée.
  const printSheet = () => {
    const html = document.documentElement;
    html.dataset.csPrint = 'fiche';
    window.addEventListener('afterprint', () => delete html.dataset.csPrint, { once: true });
    window.print();
  };

  const handleResetAll = () => {
    clearAllStorage();
    setStorage({ ...DEFAULT_STORAGE });
  };

  return (
    <>
      <div className="flex flex-col no-print pb-24 md:pb-12">
        {/* Top breathing space below the Alphabette bar (managed exclusively by alphabette-barre.js) */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-6">
          {/* Compact in-page app identity */}
          <header className="space-y-2">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
                style={{ backgroundColor: 'var(--cs-accent)' }}
                aria-hidden="true"
              >
                <Shield className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
                  ClicSûr
                </h1>
              </div>
            </div>
            <p className="text-base sm:text-[17px] max-w-3xl leading-relaxed" style={{ color: 'var(--cs-text-muted)' }}>
              Vérifier un message, réagir sans paniquer et protéger sa vie privée, tout reste sur votre appareil.
            </p>
          </header>

          {/* Desktop horizontal tab navigation */}
          <nav
            aria-label="Outils ClicSûr"
            className="hidden md:grid grid-cols-5 gap-2 p-1.5 rounded-2xl"
            style={{
              backgroundColor: 'var(--cs-surface)',
              border: '1px solid var(--cs-border)',
            }}
          >
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  aria-current={active ? 'page' : undefined}
                  className="cs-focus min-h-[50px] px-3 rounded-xl flex items-center justify-center gap-2 text-[15px] font-semibold whitespace-nowrap transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--cs-accent)' : 'transparent',
                    color: active ? '#FFFFFF' : 'var(--cs-text)',
                  }}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Module */}
          <div>
            {activeTab === 'verifier' && (
              <ModuleVerifier
                openRouter={storage.openRouter}
                onOpenAdvanced={() => setAdvancedOpen(true)}
                onOpenUrgence={() => handleTabChange('urgence')}
              />
            )}

            {activeTab === 'urgence' && (
              <ModuleUrgence
                checkedMap={storage.emergencyChecked}
                onToggleStep={(id) => toggleMapItem('emergencyChecked', id)}
                onResetPlan={handleResetEmergencyPlan}
              />
            )}

            {activeTab === 'motsdepasse' && (
              <ModuleMotsDePasse
                reflexChecked={storage.passwordReflexChecked}
                onToggleReflex={(id) => toggleMapItem('passwordReflexChecked', id)}
                onPrintSheet={printSheet}
              />
            )}

            {activeTab === 'telephone' && (
              <ModuleTelephone
                preInstallChecked={storage.phonePreInstallChecked}
                onTogglePreInstall={(id) => toggleMapItem('phonePreInstallChecked', id)}
              />
            )}

            {activeTab === 'photos' && (
              <ModulePhotosTraces
                tracesChecked={storage.tracesChecked}
                onToggleTrace={(id) => toggleMapItem('tracesChecked', id)}
                familySecretHint={storage.familySecretHint}
                onChangeFamilySecretHint={(value) =>
                  setStorage((prev) => ({ ...prev, familySecretHint: value }))
                }
              />
            )}
          </div>

          {/* Discreet footer with Advanced Tools drawer trigger */}
          <footer
            className="pt-6 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            style={{ borderColor: 'var(--cs-border)' }}
          >
            <p className="text-sm leading-relaxed" style={{ color: 'var(--cs-text-muted)' }}>
              Vos messages, mots de passe et photos sont examinés sur votre appareil, sans traceur.
            </p>
            <button
              type="button"
              onClick={() => setAdvancedOpen(true)}
              className="cs-focus min-h-[48px] px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
              style={{
                backgroundColor: 'var(--cs-surface)',
                border: '1px solid var(--cs-border)',
                color: 'var(--cs-text)',
              }}
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              Outils avancés
            </button>
          </footer>
        </main>

        {/* Mobile fixed bottom navigation bar (360px friendly, >= 48px targets) */}
        <nav
          aria-label="Navigation principale ClicSûr"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe"
          style={{
            backgroundColor: 'var(--cs-surface)',
            borderTop: '1px solid var(--cs-border)',
          }}
        >
          <div className="grid grid-cols-5">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={tab.label}
                  className="cs-focus min-h-[58px] min-w-0 px-0.5 py-2 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
                  style={{
                    color: active ? 'var(--cs-accent-text)' : 'var(--cs-text-muted)',
                    backgroundColor: active ? 'var(--cs-accent-soft)' : 'transparent',
                  }}
                >
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span className="cs-tab-label font-semibold leading-none whitespace-nowrap">
                    {tab.mobileLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Discreet Advanced Tools Drawer (closed by default) */}
      <AdvancedDrawer
        isOpen={advancedOpen}
        onClose={closeAdvanced}
        storage={storage}
        onUpdateOpenRouter={handleUpdateOpenRouter}
        onImportBackup={(restored) => setStorage(restored)}
        onResetAll={handleResetAll}
      />

      {/* Dedicated printable paper backup sheet */}
      <PrintableBackupSheet />
    </>
  );
}
