import { useState } from 'react';
import { Check, ExternalLink, LifeBuoy, PhoneCall, RotateCcw } from 'lucide-react';
import { EMERGENCY_PLANS, OFFICIAL_RESOURCES, type EmergencyPlan } from '../data/emergencyPlans';

interface ModuleUrgenceProps {
  checkedMap: Record<string, boolean>;
  onToggleStep: (stepId: string) => void;
  onResetPlan: (stepIds: string[]) => void;
}

export function ModuleUrgence({ checkedMap, onToggleStep, onResetPlan }: ModuleUrgenceProps) {
  const [selectedPlanId, setSelectedPlanId] = useState<EmergencyPlan['id']>('clicked');

  const activePlan = EMERGENCY_PLANS.find((p) => p.id === selectedPlanId) ?? EMERGENCY_PLANS[0];
  const completedCount = activePlan.steps.filter((s) => checkedMap[s.id]).length;

  return (
    <section aria-labelledby="urgence-heading" className="space-y-6">
      {/* Situation selector */}
      <div className="cs-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="space-y-1.5">
          <h2 id="urgence-heading" className="text-xl sm:text-2xl font-bold tracking-tight">
            SOS « J’ai cliqué ! » — Réagir dans le bon ordre
          </h2>
          <p className="text-[15px] sm:text-base" style={{ color: 'var(--cs-text-muted)' }}>
            Pas de panique et aucun jugement : ces pièges trompent tout le monde. Choisissez ce qui correspond à votre
            situation pour suivre les bonnes étapes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3" role="group" aria-label="Choisir votre situation">
          {EMERGENCY_PLANS.map((plan) => {
            const isSelected = plan.id === activePlan.id;
            return (
              <button
                key={plan.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedPlanId(plan.id)}
                className="cs-focus min-h-[60px] p-4 rounded-xl text-left transition-colors cursor-pointer flex items-start gap-3"
                style={{
                  backgroundColor: isSelected ? 'var(--cs-accent-soft)' : 'var(--cs-surface-subtle)',
                  border: `1.5px solid ${isSelected ? 'var(--cs-accent)' : 'var(--cs-border)'}`,
                  color: 'var(--cs-text)',
                }}
              >
                <span
                  className="mt-1 w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    border: `2px solid ${isSelected ? 'var(--cs-accent)' : 'var(--cs-border-strong)'}`,
                    backgroundColor: isSelected ? 'var(--cs-accent)' : 'transparent',
                  }}
                  aria-hidden="true"
                >
                  {isSelected && <span className="w-2 h-2 rounded-full bg-white" />}
                </span>
                <span className="text-[15px] sm:text-base font-semibold leading-snug">
                  {plan.questionLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Action Plan */}
      <article className="cs-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-sm font-semibold" style={{ color: 'var(--cs-accent-text)' }}>
              Plan d’action · {completedCount} sur {activePlan.steps.length} étapes cochées
            </p>
            <h3 className="text-lg sm:text-xl font-bold">{activePlan.shortTitle}</h3>
          </div>
          {completedCount > 0 && (
            <button
              type="button"
              onClick={() => onResetPlan(activePlan.steps.map((s) => s.id))}
              className="cs-focus inline-flex items-center gap-2 min-h-[48px] px-3.5 rounded-xl text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--cs-surface-subtle)',
                border: '1px solid var(--cs-border)',
                color: 'var(--cs-text)',
              }}
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Décocher cette liste
            </button>
          )}
        </div>

        <div
          className="rounded-xl p-4 text-[15px] leading-relaxed"
          style={{
            backgroundColor: 'var(--cs-safe-bg)',
            border: '1px solid var(--cs-safe-border)',
            color: 'var(--cs-safe-text)',
          }}
        >
          {activePlan.reassurance}
        </div>

        <ol className="space-y-3">
          {activePlan.steps.map((step, index) => {
            const isChecked = Boolean(checkedMap[step.id]);
            return (
              <li key={step.id}>
                <label
                  className="cs-focus flex items-start gap-3.5 p-4 rounded-xl cursor-pointer transition-colors min-h-[60px]"
                  style={{
                    backgroundColor: isChecked ? 'var(--cs-safe-bg)' : 'var(--cs-surface-subtle)',
                    border: `1px solid ${isChecked ? 'var(--cs-safe-border)' : 'var(--cs-border)'}`,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => onToggleStep(step.id)}
                    className="sr-only"
                  />
                  <span
                    className="mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 font-bold text-sm"
                    style={{
                      backgroundColor: isChecked ? 'var(--cs-safe-text)' : 'var(--cs-surface)',
                      color: isChecked ? '#FFFFFF' : 'var(--cs-accent-text)',
                      border: isChecked ? 'none' : '1.5px solid var(--cs-border-strong)',
                    }}
                    aria-hidden="true"
                  >
                    {isChecked ? <Check className="w-4 h-4" /> : index + 1}
                  </span>
                  <span className="space-y-1 min-w-0">
                    <span
                      className={`block font-semibold text-base ${isChecked ? 'line-through opacity-80' : ''}`}
                    >
                      {step.title}
                    </span>
                    <span
                      className="block text-[15px] leading-relaxed"
                      style={{ color: 'var(--cs-text-muted)' }}
                    >
                      {step.detail}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ol>
      </article>

      {/* Official French resources */}
      <div className="cs-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <LifeBuoy className="w-5 h-5 shrink-0" style={{ color: 'var(--cs-accent-text)' }} aria-hidden="true" />
          <h3 className="text-lg sm:text-xl font-bold">Numéros et guichets officiels gratuits en France</h3>
        </div>

        <div
          className="rounded-xl p-4 flex items-start gap-3 text-[15px]"
          style={{
            backgroundColor: 'var(--cs-warning-bg)',
            border: '1px solid var(--cs-warning-border)',
            color: 'var(--cs-warning-text)',
          }}
        >
          <PhoneCall className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
          <p>
            <strong>Rappel essentiel :</strong> ne rappelez jamais un numéro communiqué dans un SMS ou un mail suspect.
            Pour joindre votre banque, utilisez toujours le numéro inscrit au dos de votre carte bancaire.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {OFFICIAL_RESOURCES.map((res) => (
            <div key={res.name} className="cs-subtle rounded-xl p-4 flex flex-col justify-between gap-2.5">
              <div className="space-y-1">
                <h4 className="text-base font-bold">{res.name}</h4>
                <p className="text-[15px]" style={{ color: 'var(--cs-text-muted)' }}>
                  {res.role}
                </p>
              </div>
              <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-clear text-sm font-semibold" style={{ color: 'var(--cs-accent-text)' }}>
                  {res.contact}
                </span>
                {res.url && (
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cs-focus inline-flex items-center gap-1.5 min-h-[48px] px-3 rounded-lg text-sm font-semibold underline underline-offset-2"
                    style={{ color: 'var(--cs-accent-text)' }}
                  >
                    Site officiel
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
