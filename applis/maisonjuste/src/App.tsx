import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Car, Home, Wrench, Zap } from 'lucide-react';
import { ModuleCarnet } from './components/ModuleCarnet';
import { ModuleEnergie } from './components/ModuleEnergie';
import { ModuleMaison } from './components/ModuleMaison';
import { ModuleReparer } from './components/ModuleReparer';
import { ModuleTrajets } from './components/ModuleTrajets';
import { OutilsAvances } from './components/OutilsAvances';
import { useAlphabetteTheme } from './hooks/useAlphabetteTheme';
import { useMaisonState } from './hooks/useMaisonState';
import { ActiveTab } from './types';

const NAV_TABS: { id: ActiveTab; label: string; Icon: typeof Zap }[] = [
  { id: 'energie', label: 'Énergie', Icon: Zap },
  { id: 'reparer', label: 'Réparer', Icon: Wrench },
  { id: 'maison', label: 'Maison', Icon: Home },
  { id: 'trajets', label: 'Trajets', Icon: Car },
  { id: 'carnet', label: 'Carnet', Icon: BookOpen },
];

export default function App() {
  useAlphabetteTheme();

  const { state, updateState, exportJson, importJson, resetAll } = useMaisonState();
  const [activeTab, setActiveTab] = useState<ActiveTab>('energie');
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col break-words" style={{ backgroundColor: 'var(--mj-bg)', color: 'var(--mj-text)' }}>
      {/* Conteneur principal avec dégagement supérieur propre sous la barre Alphabette */}
      <div className="w-full min-w-0 max-w-5xl mx-auto px-3 sm:px-6 pt-6 sm:pt-8 pb-28 md:pb-14 flex-1">
        {/* En-tête compact dans la page (aucune barre supérieure concurrente) */}
        <header className="space-y-2 mb-6">
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight"
            style={{ color: 'var(--mj-accent-text)', textWrap: 'balance' }}
          >
            MaisonJuste
          </h1>
          <p className="text-base sm:text-lg max-w-2xl" style={{ color: 'var(--mj-text-muted)' }}>
            Comprendre ses factures, faire durer ses appareils et éviter les dépenses inutiles, tout reste sur votre
            appareil.
          </p>
        </header>

        {/* Navigation horizontale sur ordinateur et tablette (>= 768 px) */}
        <nav
          aria-label="Outils MaisonJuste"
          className="hidden md:grid grid-cols-5 gap-2 p-1.5 rounded-2xl border mb-7 no-print"
          style={{ backgroundColor: 'var(--mj-surface)', borderColor: 'var(--mj-border)' }}
        >
          {NAV_TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectTab(id)}
                aria-current={active ? 'page' : undefined}
                className="min-h-[52px] rounded-xl font-semibold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap px-3"
                style={
                  active
                    ? { backgroundColor: 'var(--mj-accent)', color: 'var(--mj-on-accent)' }
                    : { backgroundColor: 'transparent', color: 'var(--mj-text)' }
                }
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Contenu principal sémantique pour accessibilité, BIG et synthèse vocale */}
        <main id="contenu-principal">
          {activeTab === 'energie' && <ModuleEnergie state={state} updateState={updateState} />}
          {activeTab === 'reparer' && <ModuleReparer />}
          {activeTab === 'maison' && <ModuleMaison state={state} updateState={updateState} onNotify={notify} />}
          {activeTab === 'trajets' && <ModuleTrajets state={state} updateState={updateState} />}
          {activeTab === 'carnet' && <ModuleCarnet state={state} updateState={updateState} onNotify={notify} />}
        </main>

        {/* Tiroir discret « Outils avancés » fermé par défaut */}
        <OutilsAvances
          state={state}
          updateState={updateState}
          onExport={exportJson}
          onImport={importJson}
          onResetAll={resetAll}
          onNotify={notify}
        />
      </div>

      {/* Navigation fixe en bas d'écran sur mobile (< 768 px), adaptée 360 px */}
      <nav
        aria-label="Navigation principale mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t no-print"
        style={{
          backgroundColor: 'var(--mj-surface)',
          borderColor: 'var(--mj-border)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        <div className="grid grid-cols-5">
          {NAV_TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectTab(id)}
                aria-current={active ? 'page' : undefined}
                className="min-h-[60px] min-w-0 flex flex-col items-center justify-center gap-1 px-1 cursor-pointer transition-colors"
                style={{
                  color: active ? 'var(--mj-accent-text)' : 'var(--mj-text-muted)',
                  backgroundColor: active ? 'var(--mj-accent-soft)' : 'transparent',
                }}
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="text-[11px] font-semibold leading-none whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Retour visuel doux et discret */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 max-w-[92vw] sm:max-w-md px-4 py-3 rounded-xl border shadow-lg text-sm font-semibold text-center"
          style={{
            backgroundColor: 'var(--mj-surface)',
            borderColor: 'var(--mj-accent-border)',
            color: 'var(--mj-text)',
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
