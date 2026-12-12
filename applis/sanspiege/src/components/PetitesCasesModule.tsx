import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  FileSearch,
  Info,
  Loader2,
  ShieldCheck,
  ShoppingBasket,
  Square,
  Wallet,
} from 'lucide-react';
import type { OpenRouterConfig } from '../types';
import { analyzeClauseLocally, CLAUSE_EXAMPLES } from '../utils/clauseAnalyzer';
import { formatEuros } from '../utils/storage';

interface PetitesCasesModuleProps {
  openRouterConfig: OpenRouterConfig;
  onOpenAdvanced: () => void;
}

interface ProfileSignal {
  id: string;
  group: 'caddie' | 'enligne';
  label: string;
  deduction: string;
  valueMin: number;
  valueMax: number;
}

const PROFILE_SIGNALS: ProfileSignal[] = [
  {
    id: 'bebe',
    group: 'caddie',
    label: 'Produits bébé ou maternité',
    deduction:
      'Détection très précoce d’une naissance au foyer : moment clé où les habitudes d’achat changent pour des années.',
    valueMin: 25,
    valueMax: 60,
  },
  {
    id: 'arret-festif',
    group: 'caddie',
    label: 'Arrêt soudain d’achats festifs ou alcool',
    deduction:
      'Les algorithmes de caisse y voient un possible changement de santé, une grossesse ou un resserrement de budget.',
    valueMin: 8,
    valueMax: 20,
  },
  {
    id: 'hygiene-senior',
    group: 'caddie',
    label: 'Produits d’hygiène spécifiques ou seniors',
    deduction:
      'Permet d’estimer l’âge et les besoins de confort ou de santé, très recherchés par les assureurs et complémentaires.',
    valueMin: 18,
    valueMax: 45,
  },
  {
    id: 'complements',
    group: 'caddie',
    label: 'Compléments alimentaires ou produits sans sucre',
    deduction:
      'Indique une préoccupation santé précise (sommeil, articulations, régime) qui oriente les bons de réduction.',
    valueMin: 10,
    valueMax: 25,
  },
  {
    id: 'animaux',
    group: 'caddie',
    label: 'Croquettes ou litière pour animal',
    deduction:
      'Confirme la présence d’un animal de compagnie, avec des achats récurrents prévisibles sur 10 à 15 ans.',
    valueMin: 8,
    valueMax: 18,
  },
  {
    id: 'bricolage',
    group: 'caddie',
    label: 'Bricolage, jardinage ou peinture',
    deduction:
      'Signale souvent un déménagement, un jardin ou un projet de travaux : cible prioritaire pour la rénovation.',
    valueMin: 15,
    valueMax: 40,
  },
  {
    id: 'age',
    group: 'enligne',
    label: 'Âge ou tranche d’âge précise',
    deduction:
      'Base de toute segmentation tarifaire (mutuelle, voyages, retraite, placements).',
    valueMin: 10,
    valueMax: 25,
  },
  {
    id: 'logement',
    group: 'enligne',
    label: 'Statut propriétaire ou locataire',
    deduction:
      'Un contact de propriétaire de maison individuelle se vend beaucoup plus cher dans les fichiers travaux et énergie.',
    valueMin: 20,
    valueMax: 55,
  },
  {
    id: 'famille',
    group: 'enligne',
    label: 'Composition du foyer (enfants, conjoint)',
    deduction:
      'Permet de prédire les dépenses scolaires, vacances, forfaits familiaux et besoins d’assurance.',
    valueMin: 12,
    valueMax: 30,
  },
  {
    id: 'passions',
    group: 'enligne',
    label: 'Passions, voyages ou abonnements',
    deduction:
      'Dévoile votre rythme de vie et les moments où vous êtes le plus prêt à dépenser.',
    valueMin: 8,
    valueMax: 20,
  },
  {
    id: 'epargne',
    group: 'enligne',
    label: 'Indice d’épargne ou projet immobilier',
    deduction:
      'C’est l’une des catégories les mieux payées par les courtiers en données pour le démarchage financier.',
    valueMin: 35,
    valueMax: 95,
  },
  {
    id: 'portable',
    group: 'enligne',
    label: 'Numéro de portable vérifié',
    deduction:
      'Permet de relier entre eux vos comptes, cartes de fidélité et fichiers de prospection téléphonique.',
    valueMin: 15,
    valueMax: 35,
  },
];

export default function PetitesCasesModule({
  openRouterConfig,
  onOpenAdvanced,
}: PetitesCasesModuleProps) {
  const [clauseText, setClauseText] = useState(CLAUSE_EXAMPLES[0].text);
  const [selectedSignals, setSelectedSignals] = useState<string[]>([
    'hygiene-senior',
    'logement',
    'portable',
  ]);

  // Calculateur carte de fidélité
  const [monthlyGrocery, setMonthlyGrocery] = useState<string>('450');
  const [monthlyCashback, setMonthlyCashback] = useState<string>('8');
  const [monthlyBonusSpend, setMonthlyBonusSpend] = useState<string>('15');

  // Analyse IA OpenRouter facultative
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<string | null>(null);

  const analysis = useMemo(() => {
    if (!clauseText.trim()) return null;
    return analyzeClauseLocally(clauseText);
  }, [clauseText]);

  const toggleSignal = (id: string) => {
    setSelectedSignals((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const activeSignals = useMemo(
    () => PROFILE_SIGNALS.filter((s) => selectedSignals.includes(s.id)),
    [selectedSignals]
  );

  const profileValue = useMemo(() => {
    // Prime de croisement réaliste : plus il y a d'indices combinés, plus le profil est ciblé
    const baseMin = activeSignals.reduce((acc, s) => acc + s.valueMin, 0);
    const baseMax = activeSignals.reduce((acc, s) => acc + s.valueMax, 0);
    const crossFactor = activeSignals.length >= 4 ? 1.15 : 1;
    return {
      min: Math.round(baseMin * crossFactor),
      max: Math.round(baseMax * crossFactor),
    };
  }, [activeSignals]);

  const loyaltyStats = useMemo(() => {
    const budget = Math.max(0, Number(monthlyGrocery) || 0);
    const cashback = Math.max(0, Number(monthlyCashback) || 0);
    const bonusSpend = Math.max(0, Number(monthlyBonusSpend) || 0);

    const annualBudget = budget * 12;
    const annualCashback = cashback * 12;
    const annualBonusSpend = bonusSpend * 12;
    const annualNet = annualCashback - annualBonusSpend;
    const realPercent = annualBudget > 0 ? (annualNet / annualBudget) * 100 : 0;

    return {
      annualBudget,
      annualCashback,
      annualBonusSpend,
      annualNet,
      realPercent,
    };
  }, [monthlyGrocery, monthlyCashback, monthlyBonusSpend]);

  const hasOpenRouterKey = openRouterConfig.apiKey.trim().length > 0;

  const handleAskOpenRouter = async () => {
    if (!clauseText.trim()) return;
    if (!hasOpenRouterKey) {
      setAiResult(null);
      setAiError(
        'Aucune clé OpenRouter n’est enregistrée : aucun texte n’a été envoyé. Les 5 modules de SansPiège fonctionnent gratuitement et hors connexion ; le verdict ci-dessus est déjà calculé sur votre appareil.'
      );
      return;
    }
    setAiLoading(true);
    setAiError(null);
    setAiResult(null);

    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openRouterConfig.apiKey.trim()}`,
          'HTTP-Referer': window.location.origin,
          'X-Title': 'SansPiege (Alphabette)',
        },
        body: JSON.stringify({
          model: openRouterConfig.model,
          messages: [
            {
              role: 'system',
              content:
                "Tu es un assistant pédagogique de défense des consommateurs en France. Explique en français simple, direct et sans jargon le texte commercial ou juridique collé par l'utilisateur. Donne : 1) Ce que ça engage concrètement, 2) Les points de vigilance ou pièges éventuels, 3) L'action conseillée (cocher, laisser vide, refuser, demander une précision). Reste bref, factuel et neutre.",
            },
            {
              role: 'user',
              content: `Voici l'extrait à décrypter :\n\n${clauseText.trim()}`,
            },
          ],
        }),
      });

      if (!response.ok) {
        let serverMsg = `Erreur du service (${response.status}).`;
        try {
          const errJson = (await response.json()) as { error?: { message?: string } };
          if (errJson.error?.message) {
            serverMsg = `OpenRouter a renvoyé une erreur (${response.status}) : ${errJson.error.message}`;
          }
        } catch {
          // Ignore JSON parse error
        }
        throw new Error(serverMsg);
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data.choices?.[0]?.message?.content?.trim();
      if (!content) {
        throw new Error('La réponse reçue est vide. Vérifiez le modèle choisi dans Outils avancés.');
      }
      setAiResult(content);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Impossible de joindre OpenRouter. Vérifiez votre connexion et votre clé API.';
      setAiError(`${msg} Les 5 modules de SansPiège fonctionnent gratuitement et hors connexion.`);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. Traducteur de petites cases */}
      <section aria-labelledby="titre-traducteur-cases" className="sp-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--sp-accent-soft)', color: 'var(--sp-accent-text)' }}
            aria-hidden="true"
          >
            <FileSearch className="h-5 w-5" />
          </div>
          <div>
            <h2 id="titre-traducteur-cases" className="text-xl sm:text-2xl font-bold leading-snug">
              Traducteur de « petites cases » et clauses piégées
            </h2>
            <p className="mt-1 text-base" style={{ color: 'var(--sp-text-muted)' }}>
              Collez la phrase d’une case à cocher ou un extrait de conditions générales : l’analyse se fait aussitôt sur votre appareil.
            </p>
          </div>
        </div>

        <div className="mt-5">
          <p className="text-sm font-semibold mb-2" style={{ color: 'var(--sp-text-muted)' }}>
            Tester un exemple réaliste en un geste :
          </p>
          <div className="flex flex-wrap gap-2">
            {CLAUSE_EXAMPLES.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => {
                  setClauseText(ex.text);
                  setAiResult(null);
                  setAiError(null);
                }}
                className="sp-btn-secondary text-sm !py-2 !px-3.5"
              >
                {ex.title}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="clause-input" className="block text-base font-semibold mb-1.5">
            Phrase ou extrait à vérifier
          </label>
          <textarea
            id="clause-input"
            rows={4}
            value={clauseText}
            onChange={(e) => {
              setClauseText(e.target.value);
              setAiResult(null);
              setAiError(null);
            }}
            placeholder="Collez ici la phrase d'une case à cocher ou d'un contrat..."
            className="sp-input text-base leading-relaxed"
          />
          {clauseText.trim().length > 0 && (
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setClauseText('');
                  setAiResult(null);
                  setAiError(null);
                }}
                className="text-sm font-semibold underline min-h-[48px] px-2 cursor-pointer"
                style={{ color: 'var(--sp-text-muted)' }}
              >
                Effacer le texte
              </button>
            </div>
          )}
        </div>

        {analysis && (
          <div className="mt-4 space-y-4">
            {/* Verdict clair */}
            <div
              className="rounded-xl p-4 sm:p-5 border"
              style={
                analysis.verdict === 'cocher_pour_refuser'
                  ? {
                      backgroundColor: 'var(--sp-warn-bg)',
                      borderColor: 'var(--sp-warn-border)',
                    }
                  : analysis.verdict === 'laisser_vide_pour_refuser' ||
                      analysis.verdict === 'decocher_pour_refuser'
                    ? {
                        backgroundColor: 'var(--sp-accent-soft)',
                        borderColor: 'var(--sp-accent-border)',
                      }
                    : {
                        backgroundColor: 'var(--sp-surface-muted)',
                        borderColor: 'var(--sp-border-strong)',
                      }
              }
            >
              <div className="flex items-start gap-3">
                {analysis.verdict === 'cocher_pour_refuser' ? (
                  <CheckSquare
                    className="h-6 w-6 shrink-0 mt-0.5"
                    style={{ color: 'var(--sp-warn-text)' }}
                    aria-hidden="true"
                  />
                ) : analysis.verdict === 'laisser_vide_pour_refuser' ||
                  analysis.verdict === 'decocher_pour_refuser' ? (
                  <Square
                    className="h-6 w-6 shrink-0 mt-0.5"
                    style={{ color: 'var(--sp-accent-text)' }}
                    aria-hidden="true"
                  />
                ) : (
                  <AlertTriangle
                    className="h-6 w-6 shrink-0 mt-0.5"
                    style={{ color: 'var(--sp-accent-text)' }}
                    aria-hidden="true"
                  />
                )}
                <div>
                  <p className="text-lg sm:text-xl font-bold tracking-tight">
                    {analysis.verdictTitle}
                  </p>
                  <p className="mt-1 text-base">{analysis.verdictDetail}</p>
                </div>
              </div>
            </div>

            {/* Texte surligné */}
            <div className="sp-surface-muted p-4 sm:p-5">
              <p className="text-sm font-semibold mb-2" style={{ color: 'var(--sp-text-muted)' }}>
                Expressions sensibles repérées dans le texte :
              </p>
              <p className="text-base leading-relaxed">
                {analysis.highlightedSegments.map((seg, idx) =>
                  seg.highlighted ? (
                    <mark key={idx} className="sp-highlight">
                      {seg.text}
                    </mark>
                  ) : (
                    <span key={idx}>{seg.text}</span>
                  )
                )}
              </p>

              {analysis.matches.length > 0 ? (
                <ul className="mt-4 pt-4 border-t space-y-3" style={{ borderColor: 'var(--sp-border)' }}>
                  {analysis.matches.map((m) => (
                    <li key={m.id} className="text-sm sm:text-base">
                      <span className="font-bold" style={{ color: 'var(--sp-accent-text)' }}>
                        {m.label}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>{m.explanation}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p
                  className="mt-3 pt-3 border-t text-sm sm:text-base flex items-center gap-2"
                  style={{ borderColor: 'var(--sp-border)', color: 'var(--sp-safe-text)' }}
                >
                  <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
                  Aucune expression piège habituelle n’a été repérée dans cet extrait court.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Option IA OpenRouter facultative */}
        <div className="mt-6 pt-5 border-t" style={{ borderColor: 'var(--sp-border)' }}>
          <div className="space-y-3">
            <p className="text-sm" style={{ color: 'var(--sp-text-muted)' }}>
              Facultatif, avec votre propre clé OpenRouter. Avant tout envoi, retirez vos nom, prénom, adresse, téléphone et coordonnées bancaires.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleAskOpenRouter}
                disabled={aiLoading || !clauseText.trim()}
                className="sp-btn-primary disabled:opacity-50"
              >
                {aiLoading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    Décryptage en cours...
                  </>
                ) : (
                  'Demander un décryptage détaillé par IA'
                )}
              </button>
              {!hasOpenRouterKey && (
                <button type="button" onClick={onOpenAdvanced} className="sp-btn-secondary">
                  Ajouter ma clé
                </button>
              )}
            </div>

            {aiError && (
              <div
                role="alert"
                className="rounded-xl p-4 border text-sm sm:text-base"
                style={{
                  backgroundColor: 'var(--sp-danger-bg)',
                  borderColor: 'var(--sp-danger-border)',
                  color: 'var(--sp-danger-text)',
                }}
              >
                {aiError}
              </div>
            )}

            {aiResult && (
              <div className="sp-surface-muted p-4 sm:p-5">
                <p className="text-sm font-semibold mb-2" style={{ color: 'var(--sp-accent-text)' }}>
                  Décryptage IA (via votre clé OpenRouter · {openRouterConfig.model})
                </p>
                <div className="text-base leading-relaxed whitespace-pre-wrap break-words">{aiResult}</div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. Miroir de mon caddie & valeur de mon profil */}
      <section aria-labelledby="titre-miroir-caddie" className="sp-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--sp-accent-soft)', color: 'var(--sp-accent-text)' }}
            aria-hidden="true"
          >
            <ShoppingBasket className="h-5 w-5" />
          </div>
          <div>
            <h2 id="titre-miroir-caddie" className="text-xl sm:text-2xl font-bold leading-snug">
              Miroir de mon caddie et valeur de mon profil
            </h2>
            <p className="mt-1 text-base" style={{ color: 'var(--sp-text-muted)' }}>
              Cochez des éléments de vie courante pour voir ce que les algorithmes de caisse et les courtiers en données déduisent de votre intimité.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <h3 className="font-bold text-base mb-2.5">Indices dans le caddie (carte de fidélité)</h3>
            <div className="space-y-2">
              {PROFILE_SIGNALS.filter((s) => s.group === 'caddie').map((signal) => {
                const checked = selectedSignals.includes(signal.id);
                return (
                  <button
                    key={signal.id}
                    type="button"
                    onClick={() => toggleSignal(signal.id)}
                    aria-pressed={checked}
                    className="w-full min-h-[50px] px-4 py-3 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer"
                    style={
                      checked
                        ? {
                            backgroundColor: 'var(--sp-accent-soft)',
                            borderColor: 'var(--sp-accent)',
                            color: 'var(--sp-text)',
                          }
                        : {
                            backgroundColor: 'var(--sp-surface)',
                            borderColor: 'var(--sp-border-strong)',
                            color: 'var(--sp-text)',
                          }
                    }
                  >
                    {checked ? (
                      <CheckSquare
                        className="h-5 w-5 shrink-0"
                        style={{ color: 'var(--sp-accent-text)' }}
                        aria-hidden="true"
                      />
                    ) : (
                      <Square
                        className="h-5 w-5 shrink-0"
                        style={{ color: 'var(--sp-text-muted)' }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="text-sm sm:text-base font-medium">{signal.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="font-bold text-base mb-2.5">Informations laissées en ligne</h3>
            <div className="space-y-2">
              {PROFILE_SIGNALS.filter((s) => s.group === 'enligne').map((signal) => {
                const checked = selectedSignals.includes(signal.id);
                return (
                  <button
                    key={signal.id}
                    type="button"
                    onClick={() => toggleSignal(signal.id)}
                    aria-pressed={checked}
                    className="w-full min-h-[50px] px-4 py-3 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer"
                    style={
                      checked
                        ? {
                            backgroundColor: 'var(--sp-accent-soft)',
                            borderColor: 'var(--sp-accent)',
                            color: 'var(--sp-text)',
                          }
                        : {
                            backgroundColor: 'var(--sp-surface)',
                            borderColor: 'var(--sp-border-strong)',
                            color: 'var(--sp-text)',
                          }
                    }
                  >
                    {checked ? (
                      <CheckSquare
                        className="h-5 w-5 shrink-0"
                        style={{ color: 'var(--sp-accent-text)' }}
                        aria-hidden="true"
                      />
                    ) : (
                      <Square
                        className="h-5 w-5 shrink-0"
                        style={{ color: 'var(--sp-text-muted)' }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="text-sm sm:text-base font-medium">{signal.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Synthèse de la valeur marchande pédagogique */}
        <div className="mt-6 sp-surface-muted p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 pb-4 border-b" style={{ borderColor: 'var(--sp-border)' }}>
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--sp-text-muted)' }}>
                Ordre de grandeur fictif, pour l’exemple
              </p>
              <p className="text-2xl sm:text-3xl font-bold sp-tabular mt-1" style={{ color: 'var(--sp-accent-text)' }}>
                {activeSignals.length === 0
                  ? '0 €'
                  : `${formatEuros(profileValue.min)} à ${formatEuros(profileValue.max)} / an`}
              </p>
            </div>
            <p className="text-sm sp-tabular" style={{ color: 'var(--sp-text-muted)' }}>
              {activeSignals.length} indice{activeSignals.length > 1 ? 's' : ''} sélectionné{activeSignals.length > 1 ? 's' : ''}
            </p>
          </div>

          {activeSignals.length > 0 ? (
            <ul className="mt-4 space-y-2.5 text-sm sm:text-base">
              {activeSignals.map((sig) => (
                <li key={sig.id}>
                  <span className="font-semibold">{sig.label}</span>
                  <span aria-hidden="true"> · </span>
                  <span style={{ color: 'var(--sp-text-muted)' }}>{sig.deduction}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-base" style={{ color: 'var(--sp-text-muted)' }}>
              Cochez un ou plusieurs éléments ci-dessus pour voir ce qu’un profil commercial révèle.
            </p>
          )}

          <p className="mt-4 pt-3 border-t text-xs sm:text-sm flex items-start gap-2" style={{ borderColor: 'var(--sp-border)', color: 'var(--sp-text-muted)' }}>
            <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Ces montants sont des exemples inventés pour faire comprendre le principe : ils ne viennent d’aucune étude et ne disent pas ce que vaut réellement votre profil.
            </span>
          </p>
        </div>
      </section>

      {/* 3. Calculateur Carte de fidélité */}
      <section aria-labelledby="titre-carte-fidelite" className="sp-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--sp-accent-soft)', color: 'var(--sp-accent-text)' }}
            aria-hidden="true"
          >
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <h2 id="titre-carte-fidelite" className="text-xl sm:text-2xl font-bold leading-snug">
              Carte de fidélité : vraiment rentable ?
            </h2>
            <p className="mt-1 text-base" style={{ color: 'var(--sp-text-muted)' }}>
              Comparez ce que la carte vous rapporte vraiment avec les achats supplémentaires déclenchés par les bons ciblés.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="fid-budget" className="block text-sm font-semibold mb-1.5">
              Budget courses mensuel (€)
            </label>
            <input
              id="fid-budget"
              type="number"
              min="0"
              step="10"
              value={monthlyGrocery}
              onChange={(e) => setMonthlyGrocery(e.target.value)}
              className="sp-input sp-tabular"
            />
          </div>
          <div>
            <label htmlFor="fid-gain" className="block text-sm font-semibold mb-1.5">
              Euros récupérés / mois (€)
            </label>
            <input
              id="fid-gain"
              type="number"
              min="0"
              step="1"
              value={monthlyCashback}
              onChange={(e) => setMonthlyCashback(e.target.value)}
              className="sp-input sp-tabular"
            />
          </div>
          <div>
            <label htmlFor="fid-bonus" className="block text-sm font-semibold mb-1.5">
              Achats « bonus » par coupons / mois (€)
            </label>
            <input
              id="fid-bonus"
              type="number"
              min="0"
              step="1"
              value={monthlyBonusSpend}
              onChange={(e) => setMonthlyBonusSpend(e.target.value)}
              className="sp-input sp-tabular"
            />
          </div>
        </div>

        <div
          className="mt-5 rounded-xl p-4 sm:p-5 border"
          style={
            loyaltyStats.annualNet >= 0
              ? {
                  backgroundColor: 'var(--sp-safe-bg)',
                  borderColor: 'var(--sp-safe-border)',
                }
              : {
                  backgroundColor: 'var(--sp-danger-bg)',
                  borderColor: 'var(--sp-danger-border)',
                }
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sp-tabular">
            <div>
              <p className="text-sm" style={{ color: 'var(--sp-text-muted)' }}>
                Cagnotte sur 1 an
              </p>
              <p className="text-xl font-bold">{formatEuros(loyaltyStats.annualCashback)}</p>
            </div>
            <div>
              <p className="text-sm" style={{ color: 'var(--sp-text-muted)' }}>
                Achats déclenchés sur 1 an
              </p>
              <p className="text-xl font-bold">{formatEuros(loyaltyStats.annualBonusSpend)}</p>
            </div>
            <div>
              <p className="text-sm" style={{ color: 'var(--sp-text-muted)' }}>
                Bilan net réel sur 1 an
              </p>
              <p
                className="text-2xl font-bold"
                style={{
                  color:
                    loyaltyStats.annualNet >= 0
                      ? 'var(--sp-safe-text)'
                      : 'var(--sp-danger-text)',
                }}
              >
                {loyaltyStats.annualNet >= 0 ? '+' : ''}
                {formatEuros(loyaltyStats.annualNet)}
              </p>
            </div>
          </div>

          <p className="mt-3 pt-3 border-t text-base" style={{ borderColor: 'var(--sp-border)' }}>
            {loyaltyStats.annualNet > 0 ? (
              <>
                <strong>Bilan positif :</strong> la carte vous fait gagner réellement{' '}
                <strong className="sp-tabular">{formatEuros(loyaltyStats.annualNet)}</strong> par an (soit{' '}
                <strong className="sp-tabular">{loyaltyStats.realPercent.toFixed(1)} %</strong> de votre budget courses), à condition de ne pas céder aux coupons sur des produits non prévus.
              </>
            ) : loyaltyStats.annualNet === 0 ? (
              <>
                <strong>Bilan neutre :</strong> vos achats supplémentaires annulent exactement vos euros cagnottés, tout en laissant un suivi complet de votre caddie.
              </>
            ) : (
              <>
                <strong>Bilan négatif :</strong> les achats déclenchés par les promotions ciblées vous coûtent{' '}
                <strong className="sp-tabular">{formatEuros(Math.abs(loyaltyStats.annualNet))}</strong> de plus par an que ce que la carte vous reverse.
              </>
            )}
          </p>
        </div>
      </section>
    </div>
  );
}
