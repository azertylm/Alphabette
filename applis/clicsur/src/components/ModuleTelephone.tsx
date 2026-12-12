import { useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  XCircle,
} from 'lucide-react';
import { APP_PERMISSION_CATEGORIES, PRE_INSTALL_CHECKLIST } from '../data/appPermissions';
import { ANTI_PARANOIA_QUIZ } from '../data/antiParanoiaQuiz';

interface ModuleTelephoneProps {
  preInstallChecked: Record<string, boolean>;
  onTogglePreInstall: (id: string) => void;
}

export function ModuleTelephone({
  preInstallChecked,
  onTogglePreInstall,
}: ModuleTelephoneProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState(APP_PERMISSION_CATEGORIES[0].id);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, boolean>>({});

  const activeCategory =
    APP_PERMISSION_CATEGORIES.find((c) => c.id === selectedCategoryId) ?? APP_PERMISSION_CATEGORIES[0];

  const answeredCount = Object.keys(quizAnswers).length;
  const correctCount = ANTI_PARANOIA_QUIZ.filter(
    (q) => q.id in quizAnswers && quizAnswers[q.id] === q.answer,
  ).length;

  return (
    <section aria-labelledby="telephone-heading" className="space-y-6">
      {/* 1. App Permission Inspector */}
      <div className="cs-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="space-y-1.5">
          <h2 id="telephone-heading" className="text-xl sm:text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <Smartphone className="w-6 h-6 shrink-0" style={{ color: 'var(--cs-accent-text)' }} aria-hidden="true" />
            Inspecteur d’autorisations d’applications
          </h2>
          <p className="text-[15px] sm:text-base" style={{ color: 'var(--cs-text-muted)' }}>
            Choisissez un type d’application pour savoir immédiatement ce qu’elle a le droit de demander — et ce que
            vous pouvez refuser sans crainte.
          </p>
        </div>

        {/* 12 Category buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2" role="group" aria-label="Catégories d'applications">
          {APP_PERMISSION_CATEGORIES.map((cat) => {
            const active = cat.id === activeCategory.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCategoryId(cat.id)}
                className="cs-focus min-h-[48px] px-3 py-2 rounded-xl text-sm font-semibold text-left transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--cs-accent)' : 'var(--cs-surface-subtle)',
                  color: active ? '#FFFFFF' : 'var(--cs-text)',
                  border: `1px solid ${active ? 'var(--cs-accent)' : 'var(--cs-border)'}`,
                }}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {/* Selected Category 2-column comparison */}
        <div className="pt-2 space-y-4">
          <p className="text-[15px]" style={{ color: 'var(--cs-text-muted)' }}>
            <strong style={{ color: 'var(--cs-text)' }}>{activeCategory.name} :</strong> {activeCategory.shortNeed}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Normal permissions */}
            <div
              className="rounded-xl p-4 sm:p-5 space-y-3"
              style={{
                backgroundColor: 'var(--cs-safe-bg)',
                border: '1px solid var(--cs-safe-border)',
              }}
            >
              <h3 className="font-bold text-base flex items-center gap-2" style={{ color: 'var(--cs-safe-text)' }}>
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                Autorisations normales
              </h3>
              <ul className="space-y-2 text-[15px]" style={{ color: 'var(--cs-text)' }}>
                {activeCategory.normal.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span aria-hidden="true">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Suspicious permissions */}
            <div
              className="rounded-xl p-4 sm:p-5 space-y-3"
              style={{
                backgroundColor: 'var(--cs-danger-bg)',
                border: '1px solid var(--cs-danger-border)',
              }}
            >
              <h3 className="font-bold text-base flex items-center gap-2" style={{ color: 'var(--cs-danger-text)' }}>
                <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                Autorisations suspectes à refuser
              </h3>
              <ul className="space-y-2 text-[15px]" style={{ color: 'var(--cs-text)' }}>
                {activeCategory.suspicious.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span aria-hidden="true">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Pre-install 6-point checklist + Anti-malicious ads guide */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 cs-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <h3 className="text-xl font-bold">6 vérifications avant d’installer une appli</h3>
            <p className="text-[15px]" style={{ color: 'var(--cs-text-muted)' }}>
              Quelques secondes sur la fiche du magasin suffisent pour éviter les fausses applications.
            </p>
          </div>
          <div className="space-y-2.5">
            {PRE_INSTALL_CHECKLIST.map((item) => {
              const checked = Boolean(preInstallChecked[item.id]);
              return (
                <label
                  key={item.id}
                  className="cs-focus flex items-start gap-3 p-3.5 rounded-xl cursor-pointer min-h-[52px]"
                  style={{
                    backgroundColor: checked ? 'var(--cs-safe-bg)' : 'var(--cs-surface-subtle)',
                    border: `1px solid ${checked ? 'var(--cs-safe-border)' : 'var(--cs-border)'}`,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onTogglePreInstall(item.id)}
                    className="mt-1 w-5 h-5 accent-[#1D4ED8] shrink-0"
                  />
                  <span className="space-y-0.5">
                    <span className={`block font-semibold text-[15px] ${checked ? 'line-through opacity-80' : ''}`}>
                      {item.label}
                    </span>
                    <span className="block text-sm" style={{ color: 'var(--cs-text-muted)' }}>
                      {item.detail}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 cs-card rounded-2xl p-5 sm:p-6 space-y-4">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 shrink-0" style={{ color: 'var(--cs-accent-text)' }} aria-hidden="true" />
            Éviter les publicités piégées
          </h3>
          <div className="space-y-3 text-[15px]">
            <div className="cs-subtle rounded-xl p-4 space-y-1">
              <p className="font-semibold">Faux bandeau « Votre téléphone a 5 virus ! »</p>
              <p style={{ color: 'var(--cs-text-muted)' }}>
                Ne cliquez ni sur « Nettoyer » ni sur la fausse croix dans l’image : fermez simplement l’onglet de
                votre navigateur. Aucun site ne peut analyser votre téléphone.
              </p>
            </div>
            <div className="cs-subtle rounded-xl p-4 space-y-1">
              <p className="font-semibold">Choisir un navigateur plus tranquille</p>
              <p style={{ color: 'var(--cs-text-muted)' }}>
                Des navigateurs gratuits qui bloquent les publicités et les pisteurs (ou l’ajout d’un bloqueur de pubs
                recommandé) suppriment la majorité des faux boutons « Télécharger » et bandeaux trompeurs.
              </p>
            </div>
            <div className="cs-subtle rounded-xl p-4 space-y-1">
              <p className="font-semibold">Notifications de sites web envahissantes</p>
              <p style={{ color: 'var(--cs-text-muted)' }}>
                Quand un site inconnu demande « Autoriser les notifications ? », cliquez toujours sur{' '}
                <strong>Bloquer</strong> ou <strong>Refuser</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Anti-Paranoia True/False Quiz */}
      <div className="cs-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <HelpCircle className="w-5 h-5 shrink-0" style={{ color: 'var(--cs-accent-text)' }} aria-hidden="true" />
              Vrai ou Faux — Démêler les vrais risques des fausses peurs
            </h3>
            <p className="text-[15px]" style={{ color: 'var(--cs-text-muted)' }}>
              8 idées reçues expliquées simplement ({answeredCount} / {ANTI_PARANOIA_QUIZ.length} réponses
              {answeredCount > 0 ? ` · ${correctCount} bonne${correctCount > 1 ? 's' : ''} réponse${correctCount > 1 ? 's' : ''}` : ''}).
            </p>
          </div>
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={() => setQuizAnswers({})}
              className="cs-focus inline-flex items-center gap-2 min-h-[48px] px-4 rounded-xl text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--cs-surface-subtle)',
                border: '1px solid var(--cs-border)',
                color: 'var(--cs-text)',
              }}
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Recommencer le quiz
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ANTI_PARANOIA_QUIZ.map((q, index) => {
            const hasAnswered = q.id in quizAnswers;
            const userChoice = quizAnswers[q.id];
            const isCorrect = hasAnswered && userChoice === q.answer;

            return (
              <article key={q.id} className="cs-subtle rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <p className="text-sm font-semibold" style={{ color: 'var(--cs-accent-text)' }}>
                    Question {index + 1} sur {ANTI_PARANOIA_QUIZ.length}
                  </p>
                  <p className="text-base font-semibold leading-snug">{q.statement}</p>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { label: 'Vrai', value: true },
                      { label: 'Faux', value: false },
                    ].map((opt) => {
                      const chosen = hasAnswered && userChoice === opt.value;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setQuizAnswers((prev) => (q.id in prev ? prev : { ...prev, [q.id]: opt.value }))}
                          aria-disabled={hasAnswered}
                          aria-pressed={chosen}
                          className="cs-focus min-h-[48px] rounded-xl text-sm font-semibold transition-colors cursor-pointer"
                          style={{
                            backgroundColor: chosen ? 'var(--cs-accent)' : 'var(--cs-surface)',
                            color: chosen ? '#FFFFFF' : 'var(--cs-text)',
                            border: `1.5px solid ${chosen ? 'var(--cs-accent)' : 'var(--cs-border)'}`,
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {hasAnswered && (
                    <div
                      aria-live="polite"
                      className="rounded-xl p-3.5 text-sm sm:text-[15px] leading-relaxed"
                      style={{
                        backgroundColor: isCorrect ? 'var(--cs-safe-bg)' : 'var(--cs-warning-bg)',
                        border: `1px solid ${isCorrect ? 'var(--cs-safe-border)' : 'var(--cs-warning-border)'}`,
                        color: isCorrect ? 'var(--cs-safe-text)' : 'var(--cs-warning-text)',
                      }}
                    >
                      <p className="font-bold mb-1">
                        {isCorrect ? 'Exact !' : `Pas tout à fait — la réponse est : ${q.answer ? 'Vrai' : 'Faux'}.`}
                      </p>
                      <p style={{ color: 'var(--cs-text)' }}>{q.explanation}</p>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
