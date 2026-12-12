import { useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  Lock,
  Send,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import { MaisonJusteState } from '../types';

interface Props {
  state: MaisonJusteState;
  updateState: (updater: (prev: MaisonJusteState) => MaisonJusteState) => void;
  onExport: () => void;
  onImport: (text: string) => { ok: boolean; message: string };
  onResetAll: () => void;
  onNotify: (message: string) => void;
}

const SUGGESTED_MODELS = [
  { id: 'mistralai/mistral-small-2603', label: 'Mistral Small (recommandé)' },
  { id: 'mistralai/mistral-large-2512', label: 'Mistral Large' },
];

export function OutilsAvances({ state, updateState, onExport, onImport, onResetAll, onNotify }: Props) {
  const [open, setOpen] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hasApiKey = state.openRouterKey.trim().length > 0;

  const handleAskOpenRouter = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedQ = question.trim();
    const apiKey = state.openRouterKey.trim();
    const model = state.openRouterModel.trim() || 'mistralai/mistral-small-2603';

    if (!trimmedQ || !apiKey) return;

    setLoading(true);
    setErrorMsg(null);
    setAnswer(null);

    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'X-Title': 'MaisonJuste',
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'system',
              content:
                'Tu es un conseiller bricolage, entretien domestique et économies d’énergie bienveillant. Réponds en français simple, clair, structuré et sans jargon, adapté aux débutants et aux seniors. Rappelle systématiquement les règles de sécurité électrique ou mécanique (débrancher la prise, couper l’eau, ne jamais ouvrir un micro-ondes) et recommande un professionnel qualifié dès qu’une intervention présente un danger.',
            },
            {
              role: 'user',
              content: trimmedQ,
            },
          ],
          temperature: 0.4,
        }),
      });

      if (!response.ok) {
        let detail = `Erreur HTTP ${response.status}.`;
        try {
          const errJson = await response.json();
          if (errJson?.error?.message) {
            detail = errJson.error.message;
          }
        } catch {
          // Garder le message HTTP standard
        }
        if (response.status === 401 || response.status === 403) {
          setErrorMsg(`Votre clé OpenRouter a été refusée (${detail}). Vérifiez la clé collée ci-dessus. Les 5 outils restent gratuits et utilisables sans elle.`);
        } else if (response.status === 402 || response.status === 429) {
          setErrorMsg(`Crédit insuffisant ou limite atteinte sur votre compte OpenRouter (${detail}). Les 5 outils restent gratuits sans OpenRouter.`);
        } else {
          setErrorMsg(`OpenRouter n’a pas pu répondre (${detail}). Les 5 outils fonctionnent sans lui.`);
        }
        return;
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content === 'string' && content.trim()) {
        setAnswer(content.trim());
      } else {
        setErrorMsg('Réponse vide reçue du modèle choisi. Essayez un autre modèle OpenRouter.');
      }
    } catch {
      setErrorMsg(
        'Connexion impossible vers OpenRouter. Vérifiez votre accès internet ou réessayez plus tard. Les 5 outils fonctionnent gratuitement et hors ligne.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = onImport(text);
      onNotify(result.message);
    };
    reader.onerror = () => {
      onNotify('Erreur lors de la lecture du fichier sélectionné.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <section aria-labelledby="outils-avances-btn" className="mt-10 pt-6 border-t no-print" style={{ borderColor: 'var(--mj-border)' }}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm flex items-center gap-2" style={{ color: 'var(--mj-text-muted)' }}>
          <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
          Vos données de MaisonJuste restent sur votre appareil. Aucun suivi publicitaire.
        </p>

        <button
          id="outils-avances-btn"
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-controls="outils-avances-panel"
          className="mj-btn-secondary shrink-0"
        >
          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          <span>Outils avancés</span>
          {open ? <ChevronUp className="w-4 h-4" aria-hidden="true" /> : <ChevronDown className="w-4 h-4" aria-hidden="true" />}
        </button>
      </div>

      {open && (
        <div id="outils-avances-panel" className="mt-5 space-y-6">
          {/* 1. Conseiller bricolage & économies par IA (facultatif — clé OpenRouter) */}
          <article className="mj-card p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold">
                Conseiller bricolage et économies par IA (facultatif)
              </h2>
              <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                Les 5 outils de MaisonJuste fonctionnent gratuitement, les calculs se font sur votre appareil. Si vous avez une
                clé personnelle OpenRouter (un service payant qui donne accès à des modèles d’IA), vous pouvez poser ici une
                question libre : elle est alors envoyée à OpenRouter.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="openrouter-key" className="block text-sm font-semibold">
                  Votre clé API OpenRouter (mémorisée uniquement ici)
                </label>
                <div className="flex gap-2">
                  <input
                    id="openrouter-key"
                    type={showKey ? 'text' : 'password'}
                    autoComplete="off"
                    placeholder="sk-or-v1-..."
                    value={state.openRouterKey}
                    onChange={(e) => updateState((prev) => ({ ...prev, openRouterKey: e.target.value }))}
                    className="mj-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((prev) => !prev)}
                    aria-label={showKey ? 'Masquer la clé' : 'Afficher la clé'}
                    className="mj-btn-secondary !w-[48px] !p-0 shrink-0"
                  >
                    {showKey ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="openrouter-model" className="block text-sm font-semibold">
                  Modèle OpenRouter
                </label>
                <input
                  id="openrouter-model"
                  type="text"
                  value={state.openRouterModel}
                  onChange={(e) => updateState((prev) => ({ ...prev, openRouterModel: e.target.value }))}
                  className="mj-input"
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  {SUGGESTED_MODELS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => updateState((prev) => ({ ...prev, openRouterModel: m.id }))}
                      className="text-sm underline cursor-pointer min-h-[48px] px-2"
                      style={{ color: 'var(--mj-accent-text)' }}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {!hasApiKey ? (
              <div className="mj-surface-soft p-4 text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                Aucune clé OpenRouter n’est enregistrée. L’assistant libre reste désactivé tant que vous ne collez pas
                votre propre clé — les 5 outils de MaisonJuste fonctionnent 100 % gratuitement et hors ligne (une fois la page ouverte).
              </div>
            ) : (
              <form onSubmit={handleAskOpenRouter} className="space-y-3 pt-2">
                <label htmlFor="ai-question" className="block text-sm font-semibold">
                  Poser une question libre sur une panne ou une économie d’énergie
                </label>
                <textarea
                  id="ai-question"
                  rows={3}
                  placeholder="Ex. Mon lave-vaisselle laisse de l’eau au fond de la cuve, par quoi commencer sans risque ?"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  className="mj-input !min-h-[96px]"
                  maxLength={2000}
                  required
                />
                <div className="flex flex-wrap items-center gap-3">
                  <button type="submit" disabled={loading} className="mj-btn-primary disabled:opacity-60">
                    <Send className="w-4 h-4" aria-hidden="true" />
                    {loading ? 'Recherche de réponse…' : 'Poser ma question'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateState((prev) => ({ ...prev, openRouterKey: '' }));
                      setAnswer(null);
                      setErrorMsg(null);
                      onNotify('Clé OpenRouter effacée de cet appareil.');
                    }}
                    className="mj-btn-secondary"
                  >
                    Effacer la clé
                  </button>
                </div>
              </form>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="p-4 rounded-xl border flex items-start gap-2.5 text-sm"
                style={{
                  backgroundColor: 'var(--mj-alert-bg)',
                  borderColor: 'var(--mj-alert-border)',
                  color: 'var(--mj-alert-text)',
                }}
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <p>{errorMsg}</p>
              </div>
            )}

            {answer && (
              <div className="mj-surface-soft p-4 space-y-2">
                <p className="text-sm font-bold" style={{ color: 'var(--mj-accent-text)' }}>
                  Réponse du modèle ({state.openRouterModel})
                </p>
                <div className="text-sm whitespace-pre-line leading-relaxed">{answer}</div>
                <p className="text-xs pt-2 border-t" style={{ borderColor: 'var(--mj-border)', color: 'var(--mj-text-muted)' }}>
                  Vérifiez toujours les consignes de sécurité avant toute intervention et faites appel à un artisan
                  qualifié en cas de doute.
                </p>
              </div>
            )}
          </article>

          {/* 2. Sauvegarde et confidentialité */}
          <article className="mj-card p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold">Sauvegarde et confidentialité</h2>
              <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                Toutes vos données (carnet d’entretien, abonnements, relevés, boîte 48 h) sont enregistrées uniquement
                dans ce navigateur. Vous pouvez en garder une copie dans un fichier (votre clé personnelle n’y figure pas).
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  onExport();
                  onNotify('Sauvegarde JSON téléchargée sur votre appareil.');
                }}
                className="mj-btn-primary"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                Enregistrer une copie de mon carnet (fichier JSON)
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mj-btn-secondary"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                Reprendre une sauvegarde (fichier JSON)
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Choisir un fichier de sauvegarde JSON"
              />
            </div>

            <div className="pt-3 border-t space-y-3" style={{ borderColor: 'var(--mj-border)' }}>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="mj-btn-secondary"
                  style={{ color: 'var(--mj-alert-text)', borderColor: 'var(--mj-alert-border)' }}
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  Tout effacer sur cet appareil
                </button>
              ) : (
                <div
                  className="p-4 rounded-xl border space-y-3"
                  style={{
                    backgroundColor: 'var(--mj-alert-bg)',
                    borderColor: 'var(--mj-alert-border)',
                    color: 'var(--mj-alert-text)',
                  }}
                >
                  <p className="font-semibold text-sm">
                    Confirmer l’effacement complet ? Votre carnet d’entretien, vos abonnements, vos relevés et votre clé
                    facultative seront supprimés de cet appareil.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetAll();
                        setConfirmReset(false);
                        setAnswer(null);
                        setErrorMsg(null);
                        onNotify('Toutes les données enregistrées sur cet appareil ont été effacées.');
                      }}
                      className="mj-btn-primary"
                      style={{ backgroundColor: '#991B1B' }}
                    >
                      Oui, tout effacer maintenant
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="mj-btn-secondary"
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              )}
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
