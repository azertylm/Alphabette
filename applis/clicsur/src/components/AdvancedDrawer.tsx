import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  EyeOff,
  Lock,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ClicSurStorage, OpenRouterConfig } from '../types';
import { DEFAULT_OPENROUTER_MODEL, parseImportedBackup } from '../utils/storage';

interface AdvancedDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  storage: ClicSurStorage;
  onUpdateOpenRouter: (config: OpenRouterConfig) => void;
  onImportBackup: (data: ClicSurStorage) => void;
  onResetAll: () => void;
}

export function AdvancedDrawer({
  isOpen,
  onClose,
  storage,
  onUpdateOpenRouter,
  onImportBackup,
  onResetAll,
}: AdvancedDrawerProps) {
  const importInputRef = useRef<HTMLInputElement>(null);
  const [apiKeyDraft, setApiKeyDraft] = useState(storage.openRouter.apiKey);
  const [modelDraft, setModelDraft] = useState(storage.openRouter.model || DEFAULT_OPENROUTER_MODEL);
  const [showKey, setShowKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const [importMessage, setImportMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setApiKeyDraft(storage.openRouter.apiKey);
    setModelDraft(storage.openRouter.model || DEFAULT_OPENROUTER_MODEL);
  }, [storage.openRouter.apiKey, storage.openRouter.model, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const previous = document.activeElement as HTMLElement | null;
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    document.getElementById('cs-drawer-close')?.focus();
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
      previous?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSaveOpenRouter = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateOpenRouter({
      apiKey: apiKeyDraft.trim(),
      model: modelDraft.trim() || DEFAULT_OPENROUTER_MODEL,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleExportJson = () => {
    const payload = {
      application: 'ClicSûr',
      exportedAt: new Date().toISOString(),
      // La clé personnelle n'est jamais écrite dans le fichier de sauvegarde.
      data: { ...storage, openRouter: { apiKey: '', model: storage.openRouter.model } },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clicsur-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImportFile = async (file: File | null) => {
    if (!file) return;
    setImportMessage(null);
    try {
      const text = await file.text();
      const parsed = parseImportedBackup(text);
      if (parsed.ok) {
        onImportBackup({
          ...parsed.data,
          openRouter: { ...parsed.data.openRouter, apiKey: parsed.data.openRouter.apiKey || storage.openRouter.apiKey },
        });
        setImportMessage({ type: 'ok', text: 'Sauvegarde restaurée sur cet appareil.' });
      } else {
        setImportMessage({ type: 'err', text: parsed.error });
      }
    } catch {
      setImportMessage({ type: 'err', text: 'Impossible de lire ce fichier.' });
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  const handleConfirmReset = () => {
    onResetAll();
    setConfirmReset(false);
    setImportMessage({ type: 'ok', text: 'Toutes les données locales de ClicSûr ont été effacées.' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 no-print"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.58)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="advanced-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full sm:max-w-xl cs-drawer overflow-y-auto rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 space-y-6"
        style={{
          backgroundColor: 'var(--cs-surface)',
          border: '1px solid var(--cs-border)',
          color: 'var(--cs-text)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: 'var(--cs-border)' }}>
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-5 h-5" style={{ color: 'var(--cs-accent-text)' }} aria-hidden="true" />
            <h2 id="advanced-drawer-title" className="text-xl font-bold">
              Outils avancés
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            id="cs-drawer-close"
            aria-label="Fermer les outils avancés"
            className="cs-focus min-h-[48px] min-w-[48px] rounded-xl inline-flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: 'var(--cs-surface-subtle)',
              border: '1px solid var(--cs-border)',
              color: 'var(--cs-text)',
            }}
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* 1. Optional OpenRouter AI second opinion */}
        <form onSubmit={handleSaveOpenRouter} className="space-y-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold">Second avis par IA (facultatif — clé OpenRouter personnelle)</h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--cs-text-muted)' }}>
              Toute l’analyse de ClicSûr fonctionne déjà gratuitement et hors ligne. Si vous possédez votre propre clé
              OpenRouter, vous pouvez l’enregistrer ici (sur votre appareil uniquement) pour activer le bouton
              « Demander un second avis par IA » dans l’onglet <strong>Vérifier</strong>.
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="openrouter-key" className="block text-sm font-semibold">
              Votre clé OpenRouter (laisser vide pour désactiver)
            </label>
            <div className="flex gap-2">
              <input
                id="openrouter-key"
                type={showKey ? 'text' : 'password'}
                value={apiKeyDraft}
                onChange={(e) => setApiKeyDraft(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                placeholder="sk-or-v1-..."
                className="cs-input flex-1 min-w-0 min-h-[48px] rounded-xl px-3.5 text-sm font-mono-clear"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? 'Masquer la clé' : 'Afficher la clé'}
                className="cs-focus min-h-[48px] min-w-[48px] rounded-xl inline-flex items-center justify-center shrink-0 cursor-pointer"
                style={{
                  backgroundColor: 'var(--cs-surface-subtle)',
                  border: '1px solid var(--cs-border)',
                  color: 'var(--cs-text)',
                }}
              >
                {showKey ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="openrouter-model" className="block text-sm font-semibold">
              Modèle OpenRouter (modifiable)
            </label>
            <input
              id="openrouter-model"
              type="text"
              value={modelDraft}
              onChange={(e) => setModelDraft(e.target.value)}
              className="cs-input w-full min-h-[48px] rounded-xl px-3.5 text-sm font-mono-clear"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="cs-focus min-h-[48px] px-4 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
              style={{ backgroundColor: 'var(--cs-accent)' }}
            >
              {savedNotice ? <Check className="w-4 h-4" aria-hidden="true" /> : null}
              {savedNotice ? 'Enregistré sur cet appareil' : 'Enregistrer'}
            </button>
            {storage.openRouter.apiKey && (
              <button
                type="button"
                onClick={() => {
                  setApiKeyDraft('');
                  onUpdateOpenRouter({ apiKey: '', model: modelDraft.trim() || DEFAULT_OPENROUTER_MODEL });
                }}
                className="cs-focus min-h-[48px] px-4 rounded-xl text-sm font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--cs-surface-subtle)',
                  border: '1px solid var(--cs-border)',
                  color: 'var(--cs-text)',
                }}
              >
                Retirer la clé
              </button>
            )}
          </div>
        </form>

        <hr style={{ borderColor: 'var(--cs-border)' }} />

        {/* 2. Backup & Privacy */}
        <div className="space-y-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold">Sauvegarde et confidentialité</h3>
            <p className="text-sm" style={{ color: 'var(--cs-text-muted)' }}>
              Vos cases cochées et réglages sont stockés uniquement dans ce navigateur.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleExportJson}
              className="cs-focus min-h-[48px] px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              style={{
                backgroundColor: 'var(--cs-surface-subtle)',
                border: '1px solid var(--cs-border)',
                color: 'var(--cs-text)',
              }}
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Exporter mes réglages (fichier JSON)
            </button>

            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(e) => handleImportFile(e.target.files?.[0] ?? null)}
            />
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="cs-focus min-h-[48px] px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              style={{
                backgroundColor: 'var(--cs-surface-subtle)',
                border: '1px solid var(--cs-border)',
                color: 'var(--cs-text)',
              }}
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              Reprendre une sauvegarde (JSON)
            </button>
          </div>

          {importMessage && (
            <div
              role="status"
              className="rounded-xl p-3.5 text-sm font-medium"
              style={{
                backgroundColor: importMessage.type === 'ok' ? 'var(--cs-safe-bg)' : 'var(--cs-danger-bg)',
                border: `1px solid ${importMessage.type === 'ok' ? 'var(--cs-safe-border)' : 'var(--cs-danger-border)'}`,
                color: importMessage.type === 'ok' ? 'var(--cs-safe-text)' : 'var(--cs-danger-text)',
              }}
            >
              {importMessage.text}
            </div>
          )}

          {/* Reset all data with explicit confirmation */}
          <div className="pt-1">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="cs-focus min-h-[48px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                style={{
                  backgroundColor: 'var(--cs-danger-bg)',
                  border: '1px solid var(--cs-danger-border)',
                  color: 'var(--cs-danger-text)',
                }}
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                Tout effacer sur cet appareil
              </button>
            ) : (
              <div
                className="rounded-xl p-4 space-y-3"
                style={{
                  backgroundColor: 'var(--cs-danger-bg)',
                  border: '1px solid var(--cs-danger-border)',
                  color: 'var(--cs-danger-text)',
                }}
              >
                <p className="text-sm font-semibold">
                  Confirmer l’effacement ? Toutes les cases cochées, le mémo familial et la clé OpenRouter éventuelle
                  seront supprimés de cet appareil.
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    className="cs-focus min-h-[48px] px-4 rounded-xl text-sm font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: '#B91C1C' }}
                  >
                    Oui, tout effacer
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="cs-focus min-h-[48px] px-4 rounded-xl text-sm font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--cs-surface)',
                      border: '1px solid var(--cs-border)',
                      color: 'var(--cs-text)',
                    }}
                  >
                    Annuler
                  </button>
                </div>
              </div>
            )}
          </div>

          <p className="text-sm flex items-center gap-2 pt-2" style={{ color: 'var(--cs-text-muted)' }}>
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>La clé n’est jamais copiée dans la sauvegarde.</span>
          </p>
        </div>
      </div>
    </div>
  );
}
