import { useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Eraser,
  ExternalLink,
  Link2,
  PhoneOff,
  SearchCheck,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { OpenRouterConfig } from '../types';
import { analyzeMessageLocally, EXAMPLE_MESSAGES } from '../utils/messageAnalyzer';

interface ModuleVerifierProps {
  openRouter: OpenRouterConfig;
  onOpenAdvanced: () => void;
  onOpenUrgence: () => void;
}

export function ModuleVerifier({ openRouter, onOpenAdvanced, onOpenUrgence }: ModuleVerifierProps) {
  const [messageText, setMessageText] = useState('');
  const [showBankMemo, setShowBankMemo] = useState(false);

  // Optional OpenRouter second opinion state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [aiConfirmStep, setAiConfirmStep] = useState(false);

  const [showNoKey, setShowNoKey] = useState(false);
  // Une réponse arrivée après un changement de texte est ignorée.
  const askedText = useRef('');

  const analysis = useMemo(() => {
    if (messageText.trim().length < 3) return null;
    return analyzeMessageLocally(messageText);
  }, [messageText]);

  const hasApiKey = openRouter.apiKey.trim().length > 0;

  const handleLoadExample = (text: string) => {
    setMessageText(text);
    askedText.current = '';
    setAiResponse(null);
    setAiError(null);
    setAiConfirmStep(false);
  };

  const handleClear = () => {
    setMessageText('');
    askedText.current = '';
    setAiResponse(null);
    setAiError(null);
    setAiConfirmStep(false);
  };

  const handleAskOpenRouter = async () => {
    if (!hasApiKey || messageText.trim().length < 3) return;
    setAiLoading(true);
    setAiError(null);
    setAiResponse(null);
    const sent = messageText.trim();
    askedText.current = sent;

    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openRouter.apiKey.trim()}`,
          'HTTP-Referer': window.location.origin,
          'X-Title': 'ClicSur Alphabette',
        },
        body: JSON.stringify({
          model: openRouter.model || 'mistralai/mistral-small-3.2-24b-instruct',
          messages: [
            {
              role: 'system',
              content:
                "Tu es un assistant calme et bienveillant de prévention contre les arnaques numériques destiné au grand public et aux seniors. Analyse le message fourni en français très simple, sans jargon technique. Donne : 1) Ton avis global clair, 2) Les 2 ou 3 indices concrets qui posent question ou rassurent, 3) Le bon réflexe à adopter. Reste concis (120 mots maximum).",
            },
            {
              role: 'user',
              content: `Peux-tu donner un second avis sur ce message ou lien reçu ?\n\n${sent}`,
            },
          ],
        }),
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error(
            'Clé OpenRouter refusée ou invalide. Vérifiez votre clé dans « Outils avancés ».',
          );
        }
        if (response.status === 402) {
          throw new Error('Crédit insuffisant sur votre compte OpenRouter pour utiliser ce modèle.');
        }
        throw new Error(`OpenRouter a renvoyé une erreur (${response.status}). Réessayez plus tard.`);
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data.choices?.[0]?.message?.content?.trim();
      if (!content) {
        throw new Error('La réponse reçue était vide. Aucune analyse supplémentaire disponible.');
      }
      if (askedText.current !== sent) return;
      setAiResponse(content);
      setAiConfirmStep(false);
    } catch (err) {
      if (err instanceof TypeError) {
        setAiError(
          "Impossible de joindre OpenRouter (vérifiez votre connexion internet). L'analyse locale ci-dessus reste entièrement fonctionnelle.",
        );
      } else {
        setAiError(err instanceof Error ? err.message : 'Erreur lors de la demande à OpenRouter.');
      }
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <section aria-labelledby="verifier-heading" className="space-y-6">
      <div className="cs-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-1.5 mb-4">
          <h2 id="verifier-heading" className="text-xl sm:text-2xl font-bold tracking-tight">
            Vérifier un message, un lien ou un fichier
          </h2>
          <p className="text-[15px] sm:text-base" style={{ color: 'var(--cs-text-muted)' }}>
            Collez ici un SMS, un mail ou une adresse internet douteuse sans cliquer dessus. L’examen se fait
            immédiatement sur votre appareil.
          </p>
        </div>

        {/* Example quick-test buttons */}
        <div className="mb-4">
          <p className="text-sm font-semibold mb-2" style={{ color: 'var(--cs-text-muted)' }}>
            Essayer un exemple fréquent :
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {EXAMPLE_MESSAGES.map((example) => (
              <button
                key={example.id}
                type="button"
                onClick={() => handleLoadExample(example.text)}
                className="cs-focus min-h-[48px] px-3.5 py-2.5 rounded-xl text-left text-sm font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--cs-surface-subtle)',
                  border: '1px solid var(--cs-border)',
                  color: 'var(--cs-text)',
                }}
              >
                {example.label}
              </button>
            ))}
          </div>
        </div>

        {/* Text input */}
        <div className="space-y-3">
          <label htmlFor="message-input" className="block text-sm font-semibold">
            Texte du message, lien internet ou nom de pièce jointe
          </label>
          <textarea
            id="message-input"
            value={messageText}
            onChange={(e) => {
              setMessageText(e.target.value);
              askedText.current = '';
              setAiConfirmStep(false);
              setAiResponse(null);
              setAiError(null);
            }}
            rows={5}
            placeholder="Exemple : collez ici un SMS reçu, un lien internet ou le nom d'une pièce jointe comme facture.zip..."
            className="cs-input w-full rounded-xl p-4 text-base leading-relaxed resize-y"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm" style={{ color: 'var(--cs-text-muted)' }}>
              Analyse 100 % locale : le texte collé ne quitte pas votre appareil.
            </p>
            {messageText.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="cs-focus inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--cs-surface-subtle)',
                  border: '1px solid var(--cs-border)',
                  color: 'var(--cs-text)',
                }}
              >
                <Eraser className="w-4 h-4" aria-hidden="true" />
                Effacer le texte
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Analysis Result */}
      {analysis && (
        <article aria-live="polite" className="space-y-5">
          {/* Verdict Banner */}
          <div
            className="rounded-2xl p-5 sm:p-6"
            style={{
              backgroundColor:
                analysis.level === 'high'
                  ? 'var(--cs-danger-bg)'
                  : analysis.level === 'medium'
                    ? 'var(--cs-warning-bg)'
                    : 'var(--cs-safe-bg)',
              border: `1.5px solid ${
                analysis.level === 'high'
                  ? 'var(--cs-danger-border)'
                  : analysis.level === 'medium'
                    ? 'var(--cs-warning-border)'
                    : 'var(--cs-safe-border)'
              }`,
              color:
                analysis.level === 'high'
                  ? 'var(--cs-danger-text)'
                  : analysis.level === 'medium'
                    ? 'var(--cs-warning-text)'
                    : 'var(--cs-safe-text)',
            }}
          >
            <div className="flex items-start gap-3.5">
              <div className="mt-0.5 shrink-0" aria-hidden="true">
                {analysis.level === 'high' ? (
                  <AlertOctagon className="w-7 h-7" />
                ) : analysis.level === 'medium' ? (
                  <AlertTriangle className="w-7 h-7" />
                ) : (
                  <ShieldCheck className="w-7 h-7" />
                )}
              </div>
              <div className="space-y-2 min-w-0">
                <h3 className="text-xl font-bold leading-snug">{analysis.headline}</h3>
                <p className="text-base leading-relaxed">{analysis.summary}</p>
                <p className="text-sm sm:text-[15px] font-semibold pt-1">
                  Bon réflexe : {analysis.recommendedAction}
                </p>
              </div>
            </div>
          </div>

          {/* Loupe à liens (URL breakdown) */}
          {analysis.links.length > 0 && (
            <div className="cs-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <Link2 className="w-5 h-5 shrink-0" style={{ color: 'var(--cs-accent-text)' }} aria-hidden="true" />
                <h3 className="text-lg font-bold">Loupe à liens ({analysis.links.length})</h3>
              </div>
              <p className="text-sm sm:text-[15px]" style={{ color: 'var(--cs-text-muted)' }}>
                Dans une adresse internet, le <strong>vrai propriétaire du site</strong> se lit toujours juste avant la
                première barre oblique (<code>/</code>). Les mots placés avant servent souvent à vous tromper.
              </p>

              <div className="space-y-4">
                {analysis.links.map((link, index) => (
                  <div
                    key={`${link.raw}-${index}`}
                    className="cs-subtle rounded-xl p-4 space-y-3"
                  >
                    <div className="font-mono-clear text-sm sm:text-base break-all leading-relaxed flex flex-wrap items-baseline gap-x-1 gap-y-1">
                      <span
                        className="px-1.5 py-0.5 rounded font-semibold"
                        style={{
                          backgroundColor: link.isInsecureHttp ? 'var(--cs-danger-bg)' : 'var(--cs-surface)',
                          color: link.isInsecureHttp ? 'var(--cs-danger-text)' : 'var(--cs-text-muted)',
                          border: '1px solid var(--cs-border)',
                        }}
                      >
                        {link.protocol === 'non précisé' ? 'sans http://' : `${link.protocol}://`}
                      </span>
                      {link.subdomain && (
                        <span style={{ color: 'var(--cs-text-muted)' }}>{link.subdomain}.</span>
                      )}
                      <span
                        className="px-2 py-0.5 rounded font-bold text-base sm:text-lg"
                        style={{
                          backgroundColor:
                            link.impersonatedBrand || link.suspiciousTld || link.isShortener || link.isRawIp
                              ? 'var(--cs-danger-bg)'
                              : 'var(--cs-accent-soft)',
                          color:
                            link.impersonatedBrand || link.suspiciousTld || link.isShortener || link.isRawIp
                              ? 'var(--cs-danger-text)'
                              : 'var(--cs-accent-text)',
                        }}
                      >
                        {link.rootDomain}
                      </span>
                      {link.path && (
                        <span style={{ color: 'var(--cs-text-muted)' }}>{link.path}</span>
                      )}
                    </div>

                    <div className="text-sm space-y-1">
                      <p>
                        <span style={{ color: 'var(--cs-text-muted)' }}>Vrai nom du site : </span>
                        <strong className="font-mono-clear">{link.rootDomain}</strong>
                        {link.subdomain && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span style={{ color: 'var(--cs-text-muted)' }}>
                              Préfixe ajouté devant : <span className="font-mono-clear">{link.subdomain}</span>
                            </span>
                          </>
                        )}
                      </p>
                      {link.warnings.length > 0 && (
                        <ul className="list-disc pl-5 space-y-1 pt-1" style={{ color: 'var(--cs-danger-text)' }}>
                          {link.warnings.map((w, idx) => (
                            <li key={idx}>{w}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Detailed Findings */}
          {analysis.findings.length > 0 && (
            <div className="cs-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <SearchCheck className="w-5 h-5 shrink-0" style={{ color: 'var(--cs-accent-text)' }} aria-hidden="true" />
                <h3 className="text-lg font-bold">
                  Indices repérés ({analysis.findings.length})
                </h3>
              </div>

              <ul className="divide-y" style={{ borderColor: 'var(--cs-border)' }}>
                {analysis.findings.map((finding) => (
                  <li key={finding.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-start gap-2.5">
                      <span
                        className="mt-1 shrink-0"
                        style={{
                          color:
                            finding.severity === 'high'
                              ? 'var(--cs-danger-text)'
                              : finding.severity === 'medium'
                                ? 'var(--cs-warning-text)'
                                : 'var(--cs-accent-text)',
                        }}
                        aria-hidden="true"
                      >
                        {finding.severity === 'high' ? (
                          <AlertOctagon className="w-4 h-4" />
                        ) : finding.severity === 'medium' ? (
                          <AlertTriangle className="w-4 h-4" />
                        ) : (
                          <SearchCheck className="w-4 h-4" />
                        )}
                      </span>
                      <div className="space-y-1">
                        <p className="font-semibold text-base">{finding.title}</p>
                        <p className="text-[15px] leading-relaxed" style={{ color: 'var(--cs-text-muted)' }}>
                          {finding.detail}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Optional OpenRouter AI second opinion */}
          <div className="cs-card rounded-2xl p-5 sm:p-6 space-y-3">
            {hasApiKey ? (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold flex items-center gap-2">
                      <Sparkles className="w-4 h-4" style={{ color: 'var(--cs-accent-text)' }} aria-hidden="true" />
                      Second avis détaillé par IA (OpenRouter)
                    </h3>
                    <p className="text-sm" style={{ color: 'var(--cs-text-muted)' }}>
                      Utile pour un message inhabituel ou subtil. Le texte sera envoyé à OpenRouter avec votre clé
                      personnelle.
                    </p>
                  </div>
                  {!aiConfirmStep && (
                    <button
                      type="button"
                      disabled={aiLoading}
                      onClick={() => setAiConfirmStep(true)}
                      className="cs-focus min-h-[48px] px-4 rounded-xl text-sm font-semibold text-white shrink-0 transition-colors cursor-pointer disabled:opacity-60"
                      style={{ backgroundColor: 'var(--cs-accent)' }}
                    >
                      Demander un second avis détaillé par IA
                    </button>
                  )}
                </div>

                {aiConfirmStep && (
                  <div
                    className="rounded-xl p-4 space-y-3"
                    style={{
                      backgroundColor: 'var(--cs-warning-bg)',
                      border: '1px solid var(--cs-warning-border)',
                      color: 'var(--cs-warning-text)',
                    }}
                  >
                    <p className="text-sm sm:text-[15px] font-medium">
                      Avant d’envoyer ce message à OpenRouter, pensez à effacer dans la zone de texte votre nom, votre
                      adresse, votre numéro de téléphone ou tout numéro de compte.
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={handleAskOpenRouter}
                        className="cs-focus min-h-[48px] px-4 rounded-xl text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
                        style={{ backgroundColor: 'var(--cs-accent)' }}
                      >
                        {aiLoading ? 'Analyse en cours…' : 'Confirmer et envoyer à OpenRouter'}
                      </button>
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => setAiConfirmStep(false)}
                        className="cs-focus min-h-[48px] px-4 rounded-xl text-sm font-semibold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--cs-surface)',
                          color: 'var(--cs-text)',
                          border: '1px solid var(--cs-border)',
                        }}
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                )}

                {aiError && (
                  <div
                    role="alert"
                    className="rounded-xl p-4 text-sm sm:text-[15px]"
                    style={{
                      backgroundColor: 'var(--cs-danger-bg)',
                      border: '1px solid var(--cs-danger-border)',
                      color: 'var(--cs-danger-text)',
                    }}
                  >
                    {aiError}
                  </div>
                )}

                {aiResponse && (
                  <div className="cs-subtle rounded-xl p-4 space-y-2">
                    <p className="text-xs font-semibold" style={{ color: 'var(--cs-text-muted)' }}>
                      Second avis généré via OpenRouter ({openRouter.model})
                    </p>
                    <p className="text-[15px] leading-relaxed whitespace-pre-line">{aiResponse}</p>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setShowNoKey(true)}
                  className="cs-focus cs-btn w-full sm:w-auto"
                >
                  Demander un second avis détaillé par IA
                </button>
                {showNoKey && (
                  <div role="status" className="cs-subtle rounded-xl p-4 space-y-3 text-[15px]">
                    <p>
                      Aucune clé personnelle n’est enregistrée : rien n’a été envoyé. Toute l’analyse ci-dessus est
                      faite sur votre appareil, gratuitement et sans internet. Le second avis par IA est facultatif et
                      demande une clé OpenRouter (un service extérieur, parfois payant).
                    </p>
                    <button type="button" onClick={onOpenAdvanced} className="cs-focus cs-btn">
                      Ouvrir « Outils avancés »
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </article>
      )}

      {/* Honest limitation reminder */}
      <div className="cs-subtle rounded-2xl p-4 sm:p-5 text-sm sm:text-[15px]" style={{ color: 'var(--cs-text-muted)' }}>
        <strong style={{ color: 'var(--cs-text)' }}>Limites de l’analyse automatique :</strong> ClicSûr repère les
        signaux d’alerte connus et vous aide à prendre du recul, mais aucune vérification automatique n’est infaillible.
        En cas de doute, contactez toujours l’organisme par son numéro officiel habituel (jamais celui écrit dans le
        message).
      </div>

      {/* Collapsible Mini-Memo: Fake bank advisor call */}
      <div className="cs-card rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowBankMemo((prev) => !prev)}
          aria-expanded={showBankMemo}
          className="cs-focus w-full min-h-[56px] px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <span className="flex items-center gap-3">
            <PhoneOff className="w-5 h-5 shrink-0" style={{ color: 'var(--cs-accent-text)' }} aria-hidden="true" />
            <span className="font-bold text-base sm:text-lg">
              Mémo : Appel d’un faux conseiller bancaire
            </span>
          </span>
          {showBankMemo ? (
            <ChevronUp className="w-5 h-5 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-5 h-5 shrink-0" aria-hidden="true" />
          )}
        </button>

        {showBankMemo && (
          <div className="px-5 pb-5 pt-2 border-t space-y-4" style={{ borderColor: 'var(--cs-border)' }}>
            <p className="text-[15px]" style={{ color: 'var(--cs-text-muted)' }}>
              Ces 4 signaux prouvent immédiatement que votre interlocuteur est un escroc — raccrochez aussitôt :
            </p>
            <ol className="space-y-3">
              {[
                {
                  title: '1. Il vous demande de valider une opération sur votre application bancaire',
                  body: 'Pour « annuler une fraude », un vrai conseiller n’a jamais besoin que vous validiez quoi que ce soit dans votre application. Valider autorise en réalité le voleur à payer.',
                },
                {
                  title: '2. Il vous demande de dicter un code reçu par SMS ou vos codes secrets',
                  body: 'Les codes SMS et codes confidentiels sont strictement personnels. Votre banque n’en a jamais besoin pour bloquer une opération.',
                },
                {
                  title: '3. Il propose qu’un coursier vienne récupérer votre carte (même coupée)',
                  body: 'Même si vous coupez le plastique en deux, la puce électronique fonctionne toujours. Aucune banque n’envoie de coursier chercher une carte bancaire à domicile.',
                },
                {
                  title: '4. Le numéro affiché sur votre téléphone est celui de votre vraie banque',
                  body: 'Les escrocs savent imiter le numéro affiché sur l’écran. Raccrochez et rappelez vous-même votre agence ou le numéro inscrit au dos de votre carte bancaire.',
                },
              ].map((item) => (
                <li key={item.title} className="cs-subtle rounded-xl p-4 space-y-1">
                  <p className="font-semibold text-base">{item.title}</p>
                  <p className="text-[15px]" style={{ color: 'var(--cs-text-muted)' }}>
                    {item.body}
                  </p>
                </li>
              ))}
            </ol>
            <button type="button" onClick={onOpenUrgence} className="cs-focus cs-btn w-full">
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              Cet appel a déjà eu lieu : voir l’onglet Urgence
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
