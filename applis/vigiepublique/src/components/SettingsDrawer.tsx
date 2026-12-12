import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { PROVIDER_MODELS, testAiConnection } from '../services/aiClient';
import type { AiConfig, AiProvider, NotebookData, TransparencyLogEntry } from '../types';

interface SettingsDrawerProps {
  open: boolean;
  onToggle: () => void;
  config: AiConfig;
  onChangeConfig: (next: AiConfig) => void;
  notebook: NotebookData;
  onImportNotebook: (data: NotebookData) => void;
  transparencyLog: TransparencyLogEntry[];
  onLogEvent: (source: string, detail: string, status: TransparencyLogEntry['status']) => void;
}

const PROVIDER_LABELS: Record<AiProvider, { name: string; helper: string; docsUrl: string }> = {
  openrouter: {
    name: 'OpenRouter (recommandé — multi-IA)',
    helper: 'Une seule clé personnelle pour interroger Claude, Mistral, GPT ou Gemini en parallèle.',
    docsUrl: 'https://openrouter.ai/keys',
  },
  mistral: {
    name: 'Mistral AI (API directe)',
    helper: 'Modèles européens hébergés par Mistral. Idéal pour la synthèse juridique et financière en français.',
    docsUrl: 'https://console.mistral.ai/',
  },
  gemini: {
    name: 'Google Gemini (API directe)',
    helper: 'Appel direct depuis votre navigateur avec votre propre clé Google AI Studio.',
    docsUrl: 'https://aistudio.google.com/apikey',
  },
};

export function SettingsDrawer({
  open,
  onToggle,
  config,
  onChangeConfig,
  notebook,
  onImportNotebook,
  transparencyLog,
  onLogEvent,
}: SettingsDrawerProps) {
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [customModel, setCustomModel] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleProviderChange = (provider: AiProvider) => {
    const defaultModel = PROVIDER_MODELS[provider][0]?.id || '';
    setTestResult(null);
    setCustomModel(false);
    onChangeConfig({
      ...config,
      provider,
      model: defaultModel,
      multiAiEnabled: provider === 'openrouter' ? config.multiAiEnabled : false,
    });
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const result = await testAiConnection(config);
    setTestResult({ ok: result.ok, message: result.message });
    onLogEvent(
      `Test IA (${config.provider})`,
      result.ok ? `Connexion réussie (${result.latencyMs} ms)` : result.message,
      result.ok ? 'ok' : 'erreur'
    );
    setTesting(false);
  };

  const handleClearKey = () => {
    setTestResult(null);
    onChangeConfig({ ...config, apiKey: '' });
    onLogEvent('Clé API locale', 'Clé API supprimée du stockage local du navigateur.', 'local');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(notebook, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vigie-publique-carnet-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onLogEvent('Export JSON', 'Carnet local exporté sur votre appareil.', 'local');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<NotebookData>;
      if (!Array.isArray(parsed.dossiers) || !Array.isArray(parsed.timeline) || !Array.isArray(parsed.relations)) {
        throw new Error('Structure JSON non reconnue pour un carnet Vigie Publique.');
      }
      onImportNotebook({
        dossiers: parsed.dossiers,
        timeline: parsed.timeline,
        relations: parsed.relations,
      });
      setImportMessage(
        `Carnet importé : ${parsed.dossiers.length} fiches, ${parsed.timeline.length} jalons, ${parsed.relations.length} liens.`
      );
      onLogEvent('Import JSON', `Carnet local restauré depuis ${file.name}.`, 'local');
    } catch (err) {
      setImportMessage(err instanceof Error ? err.message : 'Impossible de lire ce fichier JSON.');
    }
    e.target.value = '';
  };

  const presetModels = PROVIDER_MODELS[config.provider];
  const isPreset = presetModels.some((m) => m.id === config.model);

  return (
    <section aria-label="Réglages et clé IA" className="mb-6">
      <div className="vp-card rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--vp-surface-muted)]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <KeyRound className="w-5 h-5 shrink-0 text-[var(--vp-accent-ink)]" aria-hidden="true" />
            <div className="min-w-0">
              <span className="font-semibold text-sm sm:text-base block truncate">
                Réglages & Clé IA (stockage local uniquement)
              </span>
              <span className="text-xs text-[var(--vp-text-muted)] block truncate">
                {config.apiKey.trim()
                  ? `Clé configurée · ${config.provider} · ${config.model}`
                  : 'Aucune clé IA enregistrée · Les recherches Open Data et la Boîte à Outils fonctionnent sans clé'}
              </span>
            </div>
          </div>
          <span className="shrink-0 text-[var(--vp-text-muted)] flex items-center gap-1 text-xs font-medium">
            <span className="hidden sm:inline">{open ? 'Replier' : 'Configurer'}</span>
            {open ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </span>
        </button>

        {open && (
          <div className="p-4 sm:p-6 border-t border-[var(--vp-border)] space-y-6">
            {/* Fournisseur BYOK */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold mb-2">
                    1. Fournisseur IA personnel (BYOK)
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {(['openrouter', 'mistral', 'gemini'] as AiProvider[]).map((prov) => (
                      <button
                        key={prov}
                        type="button"
                        onClick={() => handleProviderChange(prov)}
                        className={`min-h-[48px] px-3.5 py-2.5 rounded-lg text-left border text-sm ${
                          config.provider === prov
                            ? 'border-[var(--vp-accent-ink)] bg-[var(--vp-accent-soft)] font-semibold'
                            : 'border-[var(--vp-border)] bg-[var(--vp-surface)] hover:bg-[var(--vp-surface-muted)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span>{PROVIDER_LABELS[prov].name}</span>
                          {config.provider === prov && (
                            <span className="text-xs text-[var(--vp-accent-ink)]">Actif</span>
                          )}
                        </div>
                        <p className="text-xs font-normal text-[var(--vp-text-muted)] mt-0.5">
                          {PROVIDER_LABELS[prov].helper}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label htmlFor="vp-api-key" className="text-sm font-semibold">
                      2. Votre clé API ({config.provider})
                    </label>
                    <a
                      href={PROVIDER_LABELS[config.provider].docsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs underline text-[var(--vp-accent-ink)]"
                    >
                      Obtenir une clé
                    </a>
                  </div>
                  <div className="flex gap-2">
                    <input
                      id="vp-api-key"
                      type={showKey ? 'text' : 'password'}
                      value={config.apiKey}
                      onChange={(e) => {
                        setTestResult(null);
                        onChangeConfig({ ...config, apiKey: e.target.value });
                      }}
                      autoComplete="off"
                      spellCheck={false}
                      placeholder={
                        config.provider === 'openrouter'
                          ? 'sk-or-v1-...'
                          : config.provider === 'mistral'
                            ? 'Clé API Mistral...'
                            : 'AIza...'
                      }
                      className="vp-input flex-1 min-h-[48px] px-3 rounded-lg text-sm font-mono-data min-w-0"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((s) => !s)}
                      aria-label={showKey ? 'Masquer la clé API' : 'Afficher la clé API'}
                      className="vp-btn-secondary min-h-[48px] min-w-[48px] px-3 rounded-lg flex items-center justify-center"
                    >
                      {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-[var(--vp-text-muted)] mt-1.5">
                    Conservée uniquement dans le <code className="font-mono-data">localStorage</code> de cet
                    appareil. Zéro serveur intermédiaire, zéro cookie, zéro traceur.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleTest}
                    disabled={testing}
                    className="vp-btn-primary min-h-[48px] px-4 rounded-lg text-sm font-semibold disabled:opacity-60"
                  >
                    {testing ? 'Test en cours...' : 'Tester la connexion'}
                  </button>
                  {config.apiKey.trim() && (
                    <button
                      type="button"
                      onClick={handleClearKey}
                      className="vp-btn-secondary min-h-[48px] px-4 rounded-lg text-sm font-medium inline-flex items-center gap-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      Effacer la clé
                    </button>
                  )}
                </div>

                {testResult && (
                  <div
                    role="status"
                    className={`p-3 rounded-lg border text-xs sm:text-sm flex items-start gap-2.5 ${
                      testResult.ok
                        ? 'border-emerald-600/40 bg-emerald-500/10'
                        : 'border-red-600/40 bg-red-500/10'
                    }`}
                  >
                    {testResult.ok ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700 dark:text-emerald-400" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700 dark:text-red-400" />
                    )}
                    <span>{testResult.message}</span>
                  </div>
                )}
              </div>

              {/* Modèle & Conseil multi-IA */}
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label htmlFor="vp-model-select" className="text-sm font-semibold">
                      3. Modèle principal réel
                    </label>
                    <button
                      type="button"
                      onClick={() => setCustomModel((v) => !v)}
                      className="text-xs underline text-[var(--vp-accent-ink)] min-h-[32px]"
                    >
                      {customModel || !isPreset ? 'Liste suggérée' : 'Saisir un ID libre'}
                    </button>
                  </div>
                  {!customModel && isPreset ? (
                    <select
                      id="vp-model-select"
                      value={config.model}
                      onChange={(e) => onChangeConfig({ ...config, model: e.target.value })}
                      className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm"
                    >
                      {presetModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label} ({m.id})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id="vp-model-select"
                      type="text"
                      value={config.model}
                      onChange={(e) => onChangeConfig({ ...config, model: e.target.value })}
                      placeholder="Identifiant exact du modèle..."
                      className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm font-mono-data"
                    />
                  )}
                </div>

                {config.provider === 'openrouter' && (
                  <div className="vp-surface-muted p-4 rounded-lg space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold">Conseil multi-IA réel (OpenRouter)</p>
                        <p className="text-xs text-[var(--vp-text-muted)] mt-0.5">
                          Envoie le même dossier factuel en parallèle à 2 ou 3 modèles distincts pour
                          confronter les angles sans aucune simulation.
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 min-h-[44px] cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={config.multiAiEnabled}
                          onChange={(e) =>
                            onChangeConfig({ ...config, multiAiEnabled: e.target.checked })
                          }
                          className="w-5 h-5 accent-[#1E3A8A]"
                        />
                        <span className="text-xs font-semibold">Activer</span>
                      </label>
                    </div>

                    <div className="space-y-2.5">
                      {config.multiAiSlots.map((slot, index) => (
                        <div
                          key={slot.id}
                          className="p-2.5 rounded-lg bg-[var(--vp-surface)] border border-[var(--vp-border)] space-y-1.5"
                        >
                          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={slot.enabled}
                              onChange={(e) => {
                                const nextSlots = [...config.multiAiSlots];
                                nextSlots[index] = { ...slot, enabled: e.target.checked };
                                onChangeConfig({ ...config, multiAiSlots: nextSlots });
                              }}
                              className="w-4 h-4 accent-[#1E3A8A]"
                            />
                            <span>{slot.angle}</span>
                          </label>
                          <input
                            type="text"
                            value={slot.model}
                            onChange={(e) => {
                              const nextSlots = [...config.multiAiSlots];
                              nextSlots[index] = { ...slot, model: e.target.value };
                              onChangeConfig({ ...config, multiAiSlots: nextSlots });
                            }}
                            aria-label={`Modèle OpenRouter pour ${slot.angle}`}
                            className="vp-input w-full min-h-[40px] px-2.5 rounded text-xs font-mono-data"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sauvegarde Carnet */}
                <div className="vp-surface-muted p-4 rounded-lg space-y-2.5">
                  <p className="text-sm font-semibold">Sauvegarde / Restauration du Carnet local</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="vp-btn-secondary min-h-[48px] px-3.5 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      Exporter JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="vp-btn-secondary min-h-[48px] px-3.5 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-2"
                    >
                      <Upload className="w-4 h-4" />
                      Importer JSON
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImportJson}
                      className="hidden"
                    />
                  </div>
                  {importMessage && (
                    <p className="text-xs text-[var(--vp-text-muted)]">{importMessage}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Bandeau déontologique & Journal de transparence (Détecteur #50) */}
            <div className="border-t border-[var(--vp-border)] pt-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="vp-surface-muted p-4 rounded-lg space-y-2">
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <ShieldCheck className="w-4 h-4 text-[var(--vp-accent-ink)] shrink-0" />
                  <span>Charte déontologique & limites de l’outil</span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--vp-text-muted)]">
                  Vigie Publique interroge directement depuis votre navigateur des registres publics
                  officiels (API Recherche d’Entreprises DINUM/INSEE/INPI et flux BOAMP de la DILA).
                  Aucune donnée n’est collectée par l’éditeur. Une anomalie chiffrée, un mandat croisé
                  ou un marché attribué ne prouve jamais une infraction : chaque piste doit faire
                  l’objet d’une vérification sur pièce originale et d’un contradictoire loyal dans le
                  respect strict de la présomption d’innocence.
                </p>
              </div>

              <div className="vp-surface-muted p-4 rounded-lg space-y-2">
                <p className="font-semibold text-sm">
                  Journal de transparence des sources ({transparencyLog.length})
                </p>
                {transparencyLog.length === 0 ? (
                  <p className="text-xs text-[var(--vp-text-muted)]">
                    Aucune requête externe effectuée durant cette session.
                  </p>
                ) : (
                  <ul className="space-y-1.5 max-h-36 overflow-y-auto text-xs">
                    {transparencyLog.slice(0, 12).map((entry) => (
                      <li
                        key={entry.id}
                        className="flex items-baseline justify-between gap-2 border-b border-[var(--vp-border)] pb-1 last:border-b-0"
                      >
                        <span className="truncate">
                          <span className="font-semibold">{entry.source}</span> · {entry.detail}
                        </span>
                        <span className="font-mono-data text-[11px] text-[var(--vp-text-muted)] shrink-0">
                          {entry.status.toUpperCase()} ·{' '}
                          {new Date(entry.timestamp).toLocaleTimeString('fr-FR', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
