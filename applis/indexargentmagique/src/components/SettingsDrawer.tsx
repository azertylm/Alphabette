import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  KeyRound,
  Loader2,
  ShieldAlert,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { AIProvider, AISettings } from '../types';
import { testAIConnection } from '../utils/aiCouncil';

interface SettingsDrawerProps {
  open: boolean;
  settings: AISettings;
  onClose: () => void;
  onSaveSettings: (next: AISettings) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => { ok: boolean; message: string };
  onWipeAllLocal: () => void;
}

export function SettingsDrawer({
  open,
  settings,
  onClose,
  onSaveSettings,
  onExportBackup,
  onImportBackup,
  onWipeAllLocal,
}: SettingsDrawerProps) {
  const [draft, setDraft] = useState<AISettings>(settings);
  const [modelsText, setModelsText] = useState(settings.openRouterModels.join('\n'));
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    statusCode?: number;
    latencyMs: number;
    message: string;
  } | null>(null);
  const [saveFeedback, setSaveFeedback] = useState('');
  const [importFeedback, setImportFeedback] = useState('');
  const [confirmWipe, setConfirmWipe] = useState(false);

  if (!open) return null;

  function buildUpdatedSettings(): AISettings {
    return {
      ...draft,
      openRouterModels: modelsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 4),
    };
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const updated = buildUpdatedSettings();
    onSaveSettings(updated);
    setSaveFeedback('Réglages enregistrés localement dans votre navigateur.');
    setTimeout(() => setSaveFeedback(''), 3000);
  }

  async function handleTestConnection() {
    const updated = buildUpdatedSettings();
    onSaveSettings(updated);
    setTesting(true);
    setTestResult(null);
    const res = await testAIConnection(updated);
    setTestResult(res);
    setTesting(false);
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const res = onImportBackup(reader.result);
        setImportFeedback(res.message);
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Réglages et Clé IA locale"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <div
        className="relative w-full max-w-md h-full overflow-y-auto p-5 sm:p-6 space-y-6 border-l"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderColor: 'var(--border-strong)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5" style={{ color: 'var(--accent-text)' }} />
            <h2 className="font-editorial text-xl font-bold">Réglages & Clé IA (BYOK)</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le tiroir des réglages"
            className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-md border cursor-pointer"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          100 % navigateur (zéro serveur). Votre clé API reste enregistrée uniquement dans le <code>localStorage</code> de cet appareil et n’est envoyée directement qu’au fournisseur que vous choisissez lors d’une analyse.
        </p>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-semibold block" htmlFor="ai-provider-select">
              Fournisseur IA
            </label>
            <select
              id="ai-provider-select"
              value={draft.provider}
              onChange={(e) => setDraft({ ...draft, provider: e.target.value as AIProvider })}
              className="app-input w-full px-3.5 py-2.5 rounded-md text-sm"
            >
              <option value="openrouter">OpenRouter (Recommandé — Conseil Multi-IA jusqu’à 4 modèles)</option>
              <option value="mistral">Mistral AI direct</option>
              <option value="gemini">Google Gemini direct</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold block" htmlFor="ai-key-input">
              Votre clé API personnelle (BYOK)
            </label>
            <input
              id="ai-key-input"
              type="password"
              value={draft.apiKey}
              onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
              placeholder={
                draft.provider === 'openrouter'
                  ? 'sk-or-v1-...'
                  : draft.provider === 'mistral'
                    ? 'Clé Mistral AI...'
                    : 'AIza...'
              }
              autoComplete="off"
              className="app-input w-full px-3.5 py-2.5 rounded-md text-sm font-mono-num"
            />
          </div>

          {draft.provider === 'openrouter' && (
            <div className="space-y-1.5">
              <label className="text-sm font-semibold block" htmlFor="or-models-input">
                Modèles OpenRouter en parallèle (1 par ligne, max 4)
              </label>
              <textarea
                id="or-models-input"
                rows={4}
                value={modelsText}
                onChange={(e) => setModelsText(e.target.value)}
                className="app-input w-full p-3 rounded-md text-xs font-mono-num"
              />
            </div>
          )}

          {draft.provider === 'mistral' && (
            <div className="space-y-1.5">
              <label className="text-sm font-semibold block" htmlFor="mistral-model-input">
                Modèle Mistral AI
              </label>
              <input
                id="mistral-model-input"
                type="text"
                value={draft.mistralModel}
                onChange={(e) => setDraft({ ...draft, mistralModel: e.target.value })}
                className="app-input w-full px-3.5 py-2.5 rounded-md text-sm font-mono-num"
              />
            </div>
          )}

          {draft.provider === 'gemini' && (
            <div className="space-y-1.5">
              <label className="text-sm font-semibold block" htmlFor="gemini-model-input">
                Modèle Google Gemini
              </label>
              <input
                id="gemini-model-input"
                type="text"
                value={draft.geminiModel}
                onChange={(e) => setDraft({ ...draft, geminiModel: e.target.value })}
                className="app-input w-full px-3.5 py-2.5 rounded-md text-sm font-mono-num"
              />
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="submit"
              className="app-btn-primary px-4 py-2.5 rounded-md text-sm font-semibold flex-1 cursor-pointer"
            >
              Enregistrer
            </button>
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={testing}
              className="app-btn-secondary px-4 py-2.5 rounded-md text-sm font-semibold inline-flex items-center justify-center gap-2 flex-1 cursor-pointer disabled:opacity-50"
            >
              {testing && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Tester la connexion</span>
            </button>
          </div>

          {saveFeedback && (
            <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent-text)' }}>
              <CheckCircle2 className="w-4 h-4" />
              <span>{saveFeedback}</span>
            </p>
          )}

          {testResult && (
            <div
              role="status"
              className="p-3 rounded-md border text-xs space-y-1"
              style={{
                backgroundColor: testResult.ok ? 'var(--bg-subtle)' : 'var(--accent-soft)',
                borderColor: testResult.ok ? 'var(--border-strong)' : 'var(--accent-border)',
                color: testResult.ok ? 'var(--text-primary)' : 'var(--accent-text)',
              }}
            >
              <p className="font-bold">
                {testResult.ok ? 'Connexion valide' : 'Échec du test'} ·{' '}
                <span className="font-mono-num">
                  {testResult.statusCode ? `HTTP ${testResult.statusCode} · ` : ''}
                  {testResult.latencyMs} ms
                </span>
              </p>
              <p>{testResult.message}</p>
            </div>
          )}
        </form>

        {/* Sauvegarde & Restauration JSON */}
        <div className="pt-5 border-t space-y-3" style={{ borderColor: 'var(--border-hairline)' }}>
          <h3 className="font-editorial text-lg font-bold">Sauvegarde & Restauration locale</h3>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Exportez vos fiches locales, carnets d’enquête, frises et graphes en fichier JSON (la clé API n’est jamais exportée par sécurité).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onExportBackup}
              className="app-btn-secondary px-3.5 py-2.5 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Sauvegarder JSON</span>
            </button>
            <label className="app-btn-secondary px-3.5 py-2.5 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Restaurer JSON</span>
              <input type="file" accept=".json,application/json" onChange={handleImportFile} className="sr-only" />
            </label>
          </div>
          {importFeedback && (
            <p className="text-xs font-medium" style={{ color: 'var(--accent-text)' }}>
              {importFeedback}
            </p>
          )}
        </div>

        {/* Effacement local total */}
        <div className="pt-5 border-t space-y-3" style={{ borderColor: 'var(--border-hairline)' }}>
          <h3 className="font-editorial text-lg font-bold flex items-center gap-2" style={{ color: 'var(--accent-text)' }}>
            <ShieldAlert className="w-4 h-4" />
            <span>Effacement total local</span>
          </h3>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Supprime immédiatement votre clé API, vos fiches personnelles et tous vos carnets d’enquête de ce navigateur.
          </p>
          {!confirmWipe ? (
            <button
              type="button"
              onClick={() => setConfirmWipe(true)}
              className="min-h-[48px] w-full px-4 py-2.5 rounded-md border text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-text)',
                borderColor: 'var(--accent-border)',
              }}
            >
              <Trash2 className="w-4 h-4" />
              <span>Effacer toutes mes données locales</span>
            </button>
          ) : (
            <div className="space-y-2 p-3 rounded-md border" style={{ borderColor: 'var(--accent-border)', backgroundColor: 'var(--accent-soft)' }}>
              <p className="text-xs font-bold" style={{ color: 'var(--accent-text)' }}>
                Confirmer l’effacement irréversible des données locales ?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onWipeAllLocal();
                    setDraft({ ...settings, apiKey: '' });
                    setConfirmWipe(false);
                    onClose();
                  }}
                  className="app-btn-primary px-3 py-2 rounded-md text-xs font-semibold flex-1 cursor-pointer"
                >
                  Oui, tout effacer
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmWipe(false)}
                  className="app-btn-secondary px-3 py-2 rounded-md text-xs font-semibold flex-1 cursor-pointer"
                >
                  Annuler
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
