import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AvoidedTrapEntry,
  CallLogEntry,
  OpenRouterConfig,
  SavedSimulation,
} from '../types';
import {
  buildBackupPayload,
  DEFAULT_OPENROUTER_MODEL,
  parseBackupPayload,
} from '../utils/storage';

interface AdvancedDrawerProps {
  open: boolean;
  onClose: () => void;
  openRouterConfig: OpenRouterConfig;
  onSaveOpenRouter: (config: OpenRouterConfig) => void;
  calls: CallLogEntry[];
  traps: AvoidedTrapEntry[];
  simulations: SavedSimulation[];
  onImportBackup: (data: {
    calls: CallLogEntry[];
    traps: AvoidedTrapEntry[];
    simulations: SavedSimulation[];
  }) => void;
  onClearAll: () => void;
  onNotify: (message: string) => void;
}

const SUGGESTED_MODELS = [
  { id: 'mistralai/mistral-small-latest', label: 'Mistral Small (recommandé)' },
  { id: 'mistralai/mistral-medium-3', label: 'Mistral Medium' },
];

export default function AdvancedDrawer({
  open,
  onClose,
  openRouterConfig,
  onSaveOpenRouter,
  calls,
  traps,
  simulations,
  onImportBackup,
  onClearAll,
  onNotify,
}: AdvancedDrawerProps) {
  const [apiKeyDraft, setApiKeyDraft] = useState(openRouterConfig.apiKey);
  const [modelDraft, setModelDraft] = useState(openRouterConfig.model);
  const [showKey, setShowKey] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setApiKeyDraft(openRouterConfig.apiKey);
      setModelDraft(openRouterConfig.model || DEFAULT_OPENROUTER_MODEL);
      setConfirmReset(false);
      setImportError(null);
    }
  }, [open, openRouterConfig]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSaveAi = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveOpenRouter({
      apiKey: apiKeyDraft.trim(),
      model: modelDraft.trim() || DEFAULT_OPENROUTER_MODEL,
    });
    onNotify(
      apiKeyDraft.trim()
        ? 'Clé OpenRouter enregistrée sur cet appareil.'
        : 'Clé OpenRouter retirée.'
    );
  };

  const handleExportJson = () => {
    const payload = buildBackupPayload(calls, traps, simulations);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sanspiege-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('Sauvegarde locale téléchargée (JSON).');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseBackupPayload(text);
      if (!parsed) {
        setImportError(
          'Ce fichier ne correspond pas à une sauvegarde SansPiège valide (format JSON attendu).'
        );
        return;
      }
      onImportBackup({
        calls: parsed.calls,
        traps: parsed.traps,
        simulations: parsed.simulations,
      });
      onNotify(
        `Sauvegarde importée (${parsed.calls.length} appels, ${parsed.traps.length} pièges évités).`
      );
    };
    reader.onerror = () => {
      setImportError('Impossible de lire ce fichier sur votre appareil.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-[2000] flex justify-end sp-no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titre-outils-avances"
    >
      {/* Voile d'arrière-plan */}
      <button
        type="button"
        aria-label="Fermer le tiroir Outils avancés"
        onClick={onClose}
        className="fixed inset-0 bg-black/50 cursor-pointer"
      />

      {/* Panneau latéral */}
      <div
        className="relative z-10 w-full max-w-lg h-full overflow-y-auto p-5 sm:p-7 flex flex-col gap-6 border-l"
        style={{
          backgroundColor: 'var(--sp-bg)',
          borderColor: 'var(--sp-border)',
        }}
      >
        <div className="flex items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--sp-border)' }}>
          <h2 id="titre-outils-avances" className="text-xl font-bold">
            Outils avancés
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer Outils avancés"
            className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border cursor-pointer"
            style={{
              backgroundColor: 'var(--sp-surface)',
              borderColor: 'var(--sp-border-strong)',
            }}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* 1. Analyse libre par IA (OpenRouter facultatif) */}
        <section className="sp-card p-5 space-y-4" aria-labelledby="titre-ia-openrouter">
          <div className="flex items-start gap-3">
            <KeyRound
              className="h-5 w-5 shrink-0 mt-0.5"
              style={{ color: 'var(--sp-accent-text)' }}
              aria-hidden="true"
            />
            <div>
              <h3 id="titre-ia-openrouter" className="text-lg font-bold">
                Analyse libre d’un texte par IA (facultative)
              </h3>
              <p className="text-sm mt-1" style={{ color: 'var(--sp-text-muted)' }}>
                Les 5 modules de SansPiège fonctionnent déjà à 100 % gratuitement et hors connexion. Si vous possédez une clé personnelle OpenRouter, vous pouvez l’ajouter ici pour activer un bouton de décryptage détaillé dans l’onglet « Petites cases ».
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveAi} className="space-y-3">
            <div>
              <label htmlFor="or-key" className="block text-sm font-semibold mb-1">
                Votre clé OpenRouter (stockée uniquement sur cet appareil)
              </label>
              <div className="flex gap-2">
                <input
                  id="or-key"
                  type={showKey ? 'text' : 'password'}
                  value={apiKeyDraft}
                  onChange={(e) => setApiKeyDraft(e.target.value)}
                  placeholder="sk-or-v1-..."
                  autoComplete="off"
                  className="sp-input"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  aria-label={showKey ? 'Masquer la clé' : 'Afficher la clé'}
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border cursor-pointer shrink-0"
                  style={{
                    backgroundColor: 'var(--sp-surface)',
                    borderColor: 'var(--sp-border-strong)',
                  }}
                >
                  {showKey ? (
                    <EyeOff className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="or-model" className="block text-sm font-semibold mb-1">
                Modèle OpenRouter (modifiable)
              </label>
              <input
                id="or-model"
                type="text"
                value={modelDraft}
                onChange={(e) => setModelDraft(e.target.value)}
                className="sp-input text-sm"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {SUGGESTED_MODELS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setModelDraft(m.id)}
                    className="min-h-[48px] px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--sp-surface-muted)',
                      borderColor: 'var(--sp-border-strong)',
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="rounded-xl p-3.5 border text-sm"
              style={{
                backgroundColor: 'var(--sp-warn-bg)',
                borderColor: 'var(--sp-warn-border)',
                color: 'var(--sp-warn-text)',
              }}
            >
              Rappel de prudence : retirez toujours vos nom, prénom, adresse, téléphone et numéro de contrat avant d’envoyer un extrait à un service externe.
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button type="submit" className="sp-btn-primary">
                Enregistrer
              </button>
              {openRouterConfig.apiKey && (
                <button
                  type="button"
                  onClick={() => {
                    setApiKeyDraft('');
                    onSaveOpenRouter({ apiKey: '', model: modelDraft });
                    onNotify('Clé OpenRouter supprimée de cet appareil.');
                  }}
                  className="sp-btn-secondary"
                >
                  Retirer la clé
                </button>
              )}
            </div>
          </form>
        </section>

        {/* 2. Sauvegarde et confidentialité */}
        <section className="sp-card p-5 space-y-4" aria-labelledby="titre-sauvegarde">
          <div className="flex items-start gap-3">
            <Lock
              className="h-5 w-5 shrink-0 mt-0.5"
              style={{ color: 'var(--sp-accent-text)' }}
              aria-hidden="true"
            />
            <div>
              <h3 id="titre-sauvegarde" className="text-lg font-bold">
                Sauvegarde et confidentialité
              </h3>
              <p className="text-sm mt-1" style={{ color: 'var(--sp-text-muted)' }}>
                Vos saisies restent sur cet appareil. Seul le décryptage IA, si vous le demandez, envoie le texte à OpenRouter.
              </p>
            </div>
          </div>

          <p className="text-sm sp-tabular" style={{ color: 'var(--sp-text-muted)' }}>
            Enregistré actuellement sur cet appareil : {calls.length} appel{calls.length > 1 ? 's' : ''} · {traps.length} piège{traps.length > 1 ? 's' : ''} évité{traps.length > 1 ? 's' : ''} · {simulations.length} simulation{simulations.length > 1 ? 's' : ''}
          </p>

          <div className="flex flex-col gap-2.5">
            <button type="button" onClick={handleExportJson} className="sp-btn-secondary w-full justify-start">
              <Download className="h-5 w-5 shrink-0" aria-hidden="true" />
              Exporter mes données locales (JSON)
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="sp-btn-secondary w-full justify-start"
            >
              <Upload className="h-5 w-5 shrink-0" aria-hidden="true" />
              Importer une sauvegarde (JSON)
            </button>

            {importError && (
              <p
                role="alert"
                className="rounded-xl p-3 border text-sm"
                style={{
                  backgroundColor: 'var(--sp-danger-bg)',
                  borderColor: 'var(--sp-danger-border)',
                  color: 'var(--sp-danger-text)',
                }}
              >
                {importError}
              </p>
            )}
          </div>

          <div className="pt-4 border-t" style={{ borderColor: 'var(--sp-border)' }}>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[48px] px-4 py-2.5 rounded-xl border w-full font-semibold flex items-center justify-center gap-2 cursor-pointer"
                style={{
                  borderColor: 'var(--sp-danger-border)',
                  backgroundColor: 'var(--sp-danger-bg)',
                  color: 'var(--sp-danger-text)',
                }}
              >
                <Trash2 className="h-5 w-5" aria-hidden="true" />
                Tout effacer sur cet appareil
              </button>
            ) : (
              <div
                className="rounded-xl p-4 border space-y-3"
                style={{
                  backgroundColor: 'var(--sp-danger-bg)',
                  borderColor: 'var(--sp-danger-border)',
                }}
              >
                <p className="font-bold text-sm flex items-start gap-2" style={{ color: 'var(--sp-danger-text)' }}>
                  <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
                  Confirmer la suppression définitive de votre journal d’appels, de vos pièges évités, de vos simulations et de votre clé OpenRouter ?
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmReset(false);
                      onNotify('Toutes vos données locales ont été effacées.');
                    }}
                    className="sp-btn-primary"
                  >
                    Oui, tout effacer
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="sp-btn-secondary"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
