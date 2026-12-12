import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Printer,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  evaluatePasswordLocally,
  generateFrenchPassphrase,
  type PassphraseOptions,
} from '../utils/passwordTools';

interface ModuleMotsDePasseProps {
  reflexChecked: Record<string, boolean>;
  onToggleReflex: (id: string) => void;
  onPrintSheet: () => void;
}

const PASSWORD_REFLEXES = [
  {
    id: 'reflex-mailbox',
    title: '1. Nettoyer sa boîte mail des anciens mots de passe',
    detail:
      'Dans la barre de recherche de votre messagerie, tapez tour à tour « mot de passe », « code », « IBAN » et « carte bancaire ». Supprimez les vieux messages sensibles (puis videz la corbeille).',
  },
  {
    id: 'reflex-2fa-mail',
    title: '2. Activer la double vérification sur votre boîte mail principale',
    detail:
      'Votre boîte mail sert à réinitialiser presque tous vos autres comptes. En activant la double vérification (un code unique en plus du mot de passe), personne ne peut y entrer même s’il devine votre mot de passe.',
  },
  {
    id: 'reflex-2fa-key',
    title: '3. Activer la double vérification sur la banque, les impôts et Ameli',
    detail:
      'Dans les réglages de sécurité de ces 3 comptes essentiels, vérifiez que votre numéro de téléphone est à jour et que la validation en deux étapes est bien active.',
  },
];

export function ModuleMotsDePasse({
  reflexChecked,
  onToggleReflex,
  onPrintSheet,
}: ModuleMotsDePasseProps) {
  const [options, setOptions] = useState<PassphraseOptions>({
    wordCount: 4,
    capitalize: true,
    addNumbers: true,
    separator: '-',
  });
  const [passphrase, setPassphrase] = useState<string>(() =>
    generateFrenchPassphrase({
      wordCount: 4,
      capitalize: true,
      addNumbers: true,
      separator: '-',
    }),
  );
  const [copied, setCopied] = useState(false);

  // Local strength tester
  const [testValue, setTestValue] = useState('');
  const [showTestValue, setShowTestValue] = useState(false);

  const evaluation = useMemo(() => {
    if (!testValue) return null;
    return evaluatePasswordLocally(testValue);
  }, [testValue]);

  const regenerate = (nextOptions: PassphraseOptions = options) => {
    setPassphrase(generateFrenchPassphrase(nextOptions));
    setCopied(false);
  };

  const handleOptionChange = <K extends keyof PassphraseOptions>(
    key: K,
    value: PassphraseOptions[K],
  ) => {
    const updated = { ...options, [key]: value };
    setOptions(updated);
    regenerate(updated);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(passphrase);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback copy if clipboard API unavailable
      const el = document.createElement('textarea');
      el.value = passphrase;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <section aria-labelledby="mdp-heading" className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* 1. French passphrase generator */}
        <div className="cs-card rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="space-y-1.5">
            <h2 id="mdp-heading" className="text-xl sm:text-2xl font-bold tracking-tight">
              Créer une phrase de passe facile à retenir
            </h2>
            <p className="text-[15px]" style={{ color: 'var(--cs-text-muted)' }}>
              Quatre mots français simples mis bout à bout sont beaucoup plus sûrs qu’un mot court compliqué — et bien
              plus faciles à retenir.
            </p>
          </div>

          {/* Generated passphrase display */}
          <div
            className="cs-subtle rounded-xl p-4 sm:p-5 text-center space-y-2"
            aria-live="polite"
          >
            <p className="font-mono-clear text-xl sm:text-2xl font-semibold break-all select-all">
              {passphrase}
            </p>
            <p className="text-sm" style={{ color: 'var(--cs-text-muted)' }}>
              {passphrase.length} caractères · Créé sur votre appareil sans internet
            </p>
          </div>

          {/* Primary actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="cs-focus min-h-[50px] px-4 rounded-xl text-base font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              style={{
                backgroundColor: copied ? 'var(--cs-safe-text)' : 'var(--cs-accent)',
              }}
            >
              {copied ? <Check className="w-5 h-5" aria-hidden="true" /> : <Copy className="w-5 h-5" aria-hidden="true" />}
              {copied ? 'Copié !' : 'Copier'}
            </button>
            <button
              type="button"
              onClick={() => regenerate()}
              className="cs-focus min-h-[50px] px-4 rounded-xl text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--cs-surface-subtle)',
                border: '1px solid var(--cs-border)',
                color: 'var(--cs-text)',
              }}
            >
              <RefreshCw className="w-5 h-5" aria-hidden="true" />
              Autre idée
            </button>
          </div>

          {/* Simple options */}
          <div className="pt-2 border-t space-y-4" style={{ borderColor: 'var(--cs-border)' }}>
            <div>
              <p className="text-sm font-semibold mb-2">Nombre de mots</p>
              <div className="grid grid-cols-3 gap-2">
                {([3, 4, 5] as const).map((count) => {
                  const active = options.wordCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => handleOptionChange('wordCount', count)}
                      aria-pressed={active}
                      className="cs-focus min-h-[48px] rounded-xl text-sm font-semibold cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--cs-accent-soft)' : 'var(--cs-surface-subtle)',
                        border: `1.5px solid ${active ? 'var(--cs-accent)' : 'var(--cs-border)'}`,
                        color: active ? 'var(--cs-accent-text)' : 'var(--cs-text)',
                      }}
                    >
                      {count} mots
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label
                className="cs-focus flex items-center gap-3 min-h-[48px] px-3.5 rounded-xl cursor-pointer"
                style={{
                  backgroundColor: 'var(--cs-surface-subtle)',
                  border: '1px solid var(--cs-border)',
                }}
              >
                <input
                  type="checkbox"
                  checked={options.capitalize}
                  onChange={(e) => handleOptionChange('capitalize', e.target.checked)}
                  className="w-5 h-5 accent-[#1D4ED8]"
                />
                <span className="text-sm font-medium">Majuscule à chaque mot</span>
              </label>

              <label
                className="cs-focus flex items-center gap-3 min-h-[48px] px-3.5 rounded-xl cursor-pointer"
                style={{
                  backgroundColor: 'var(--cs-surface-subtle)',
                  border: '1px solid var(--cs-border)',
                }}
              >
                <input
                  type="checkbox"
                  checked={options.addNumbers}
                  onChange={(e) => handleOptionChange('addNumbers', e.target.checked)}
                  className="w-5 h-5 accent-[#1D4ED8]"
                />
                <span className="text-sm font-medium">Ajouter 2 chiffres</span>
              </label>
            </div>
          </div>
        </div>

        {/* 2. Local password strength tester */}
        <div className="cs-card rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="space-y-1.5">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <KeyRound className="w-5 h-5 shrink-0" style={{ color: 'var(--cs-accent-text)' }} aria-hidden="true" />
              Tester la solidité d’un mot de passe
            </h3>
            <p className="text-[15px]" style={{ color: 'var(--cs-text-muted)' }}>
              Test 100 % local : ce que vous tapez ici n’est jamais enregistré ni envoyé sur Internet.
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="password-test-input" className="block text-sm font-semibold">
              Mot de passe à vérifier
            </label>
            <div className="flex gap-2">
              <input
                id="password-test-input"
                type={showTestValue ? 'text' : 'password'}
                value={testValue}
                onChange={(e) => setTestValue(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                placeholder="Tapez un mot de passe pour voir sa force…"
                className="cs-input flex-1 min-w-0 min-h-[50px] rounded-xl px-4 text-base font-mono-clear"
              />
              <button
                type="button"
                onClick={() => setShowTestValue((prev) => !prev)}
                aria-label={showTestValue ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                className="cs-focus min-h-[50px] min-w-[50px] rounded-xl inline-flex items-center justify-center shrink-0 cursor-pointer"
                style={{
                  backgroundColor: 'var(--cs-surface-subtle)',
                  border: '1px solid var(--cs-border)',
                  color: 'var(--cs-text)',
                }}
              >
                {showTestValue ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
              </button>
            </div>
          </div>

          {evaluation ? (
            <div aria-live="polite" className="space-y-4">
              {/* Progress bar + explicit text label */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium" style={{ color: 'var(--cs-text-muted)' }}>
                    Solidité estimée :
                  </span>
                  <span
                    className="text-base font-bold"
                    style={{
                      color:
                        evaluation.level === 'weak'
                          ? 'var(--cs-danger-text)'
                          : evaluation.level === 'medium'
                            ? 'var(--cs-warning-text)'
                            : 'var(--cs-safe-text)',
                    }}
                  >
                    {evaluation.label}
                  </span>
                </div>
                <div
                  className="h-3 w-full rounded-full overflow-hidden"
                  style={{ backgroundColor: 'var(--cs-surface-subtle)' }}
                  role="progressbar"
                  aria-valuenow={evaluation.scorePercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Solidité : ${evaluation.label}`}
                >
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{
                      width: `${evaluation.scorePercent}%`,
                      backgroundColor:
                        evaluation.level === 'weak'
                          ? '#DC2626'
                          : evaluation.level === 'medium'
                            ? '#D97706'
                            : '#059669',
                    }}
                  />
                </div>
              </div>

              <div className="cs-subtle rounded-xl p-4 space-y-2">
                <p className="text-sm font-semibold">
                  Ordre d’idée de résistance :
                </p>
                <p className="text-[15px]" style={{ color: 'var(--cs-text-muted)' }}>
                  {evaluation.resistanceEstimate}
                </p>
              </div>

              <ul className="list-disc pl-5 space-y-1.5 text-[15px]" style={{ color: 'var(--cs-text-muted)' }}>
                {evaluation.reasons.map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="cs-subtle rounded-xl p-4 text-[15px]" style={{ color: 'var(--cs-text-muted)' }}>
              Astuce : essayez par exemple une date de naissance, puis comparez avec la phrase de 4 mots proposée à
              gauche.
            </div>
          )}
        </div>
      </div>

      {/* 3. Workshop: 3 reflexes + printable backup sheet */}
      <div className="cs-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 shrink-0" style={{ color: 'var(--cs-accent-text)' }} aria-hidden="true" />
              Les 3 réflexes à faire en priorité
            </h3>
            <p className="text-[15px]" style={{ color: 'var(--cs-text-muted)' }}>
              Cochez ces vérifications au fur et à mesure. Vos cases restent mémorisées sur votre appareil.
            </p>
          </div>
          <button
            type="button"
            onClick={onPrintSheet}
            className="cs-focus min-h-[48px] px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            style={{
              backgroundColor: 'var(--cs-accent-soft)',
              border: '1.5px solid var(--cs-accent)',
              color: 'var(--cs-accent-text)',
            }}
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            Préparer ma fiche papier de secours
          </button>
        </div>

        <div className="space-y-3">
          {PASSWORD_REFLEXES.map((item) => {
            const checked = Boolean(reflexChecked[item.id]);
            return (
              <label
                key={item.id}
                className="cs-focus flex items-start gap-3.5 p-4 rounded-xl cursor-pointer min-h-[56px]"
                style={{
                  backgroundColor: checked ? 'var(--cs-safe-bg)' : 'var(--cs-surface-subtle)',
                  border: `1px solid ${checked ? 'var(--cs-safe-border)' : 'var(--cs-border)'}`,
                }}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleReflex(item.id)}
                  className="mt-1 w-5 h-5 accent-[#1D4ED8] shrink-0"
                />
                <span className="space-y-1">
                  <span className={`block font-semibold text-base ${checked ? 'line-through opacity-80' : ''}`}>
                    {item.title}
                  </span>
                  <span className="block text-[15px] leading-relaxed" style={{ color: 'var(--cs-text-muted)' }}>
                    {item.detail}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </section>
  );
}
