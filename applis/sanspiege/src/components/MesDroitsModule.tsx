import { useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  CheckSquare,
  Copy,
  HelpCircle,
  MessageSquareText,
  Plus,
  Printer,
  RotateCcw,
  Scale,
  Square,
  Trash2,
  XCircle,
} from 'lucide-react';
import { QUIZ_QUESTIONS } from '../data/consumerData';
import type { AvoidedTrapEntry, PrintDocument } from '../types';
import { copyTextToClipboard, formatEuros, todayISO } from '../utils/storage';

interface MesDroitsModuleProps {
  traps: AvoidedTrapEntry[];
  onAddTrap: (entry: Omit<AvoidedTrapEntry, 'id'>) => void;
  onDeleteTrap: (id: string) => void;
  onPrint: (doc: PrintDocument) => void;
  onNotify: (message: string) => void;
}

type DisputeId =
  | 'demarchage'
  | 'promesse'
  | 'option'
  | 'livraison'
  | 'donnees';

interface DisputeGuide {
  id: DisputeId;
  label: string;
  steps: string[];
  subject: string;
  buildBody: (company: string, detail: string) => string;
}

const DISPUTE_GUIDES: DisputeGuide[] = [
  {
    id: 'demarchage',
    label: 'Appel de démarchage sans mon accord',
    steps: [
      'Depuis le 11 août 2026, un appel commercial est interdit sans votre accord préalable, sauf s’il concerne un contrat que vous avez déjà avec l’entreprise.',
      'Notez la date, l’heure, le numéro affiché et l’objet de l’appel dans le journal (onglet Démarchage).',
      'Signalez l’appel gratuitement sur signal.conso.gouv.fr (service public de la répression des fraudes).',
      'Si l’entreprise ignore votre demande de suppression de fichier, déposez une plainte gratuite sur cnil.fr.',
    ],
    subject: 'Appel de démarchage téléphonique sans mon accord',
    buildBody: (company, detail) =>
      `J'ai reçu un appel de prospection commerciale de la part de vos services (${detail}) sans vous avoir donné mon accord préalable.

L'article L.223-1 du Code de la consommation interdit ce démarchage depuis le 11 août 2026, sauf contrat en cours. Je vous demande de cesser toute sollicitation, de supprimer mon numéro de vos fichiers commerciaux et, sous un mois, de m'indiquer la provenance de mes coordonnées ainsi que la preuve du consentement que vous pensez détenir.

Je retire par ailleurs tout accord qui aurait pu être enregistré à mon nom. Sans réponse de votre part, je ferai un signalement sur SignalConso et je saisirai la CNIL.`,
  },
  {
    id: 'promesse',
    label: 'Publicité ou promesse trompeuse',
    steps: [
      'Faites une capture d’écran ou une photo datée de l’offre, du prix affiché et de votre facture.',
      'Écrivez au service client en exposant factuellement l’écart entre ce qui était promis et ce qui a été facturé.',
      'Sans réponse satisfaisante sous 15 à 30 jours, saisissez gratuitement le médiateur de la consommation indiqué dans les conditions générales.',
      'Signalez la pratique gratuitement sur signal.conso.gouv.fr afin que le professionnel soit informé et corrigé.',
    ],
    subject: 'Réclamation concernant un écart entre l’offre annoncée et le service fourni',
    buildBody: (company, detail) =>
      `Suite à mon achat ou ma souscription auprès de ${company} (${detail}), je constate un écart factuel entre les informations présentées avant mon engagement et ce qui m'a été livré ou facturé.

Je vous remercie de bien vouloir régulariser cette situation (mise en conformité ou remboursement de la différence) et de me confirmer votre réponse par écrit sous 15 jours.

À défaut de solution amiable, je saisirai gratuitement le médiateur de la consommation compétent et signalerai cet écart sur SignalConso.`,
  },
  {
    id: 'option',
    label: 'Option ou abonnement ajouté sans accord',
    steps: [
      'Conservez votre contrat initial et les factures montrant le prélèvement de l’option non demandée.',
      'Envoyez un courriel ou courrier au service client en exigeant l’annulation immédiate et le remboursement des sommes prélevées sans accord exprès.',
      'En cas de refus ou de silence, saisissez gratuitement le médiateur de la consommation (télécoms, banque, assurance ou commerce).',
      'Signalez l’ajout d’option sans consentement sur signal.conso.gouv.fr.',
    ],
    subject: 'Demande d’annulation et de remboursement d’une option non souscrite',
    buildBody: (company, detail) =>
      `Je constate sur mes factures de ${company} la facturation d'une option ou d'un abonnement supplémentaire (${detail}) pour lequel je n'ai jamais donné mon accord exprès.

Conformément à l'article L.121-17 et à l'interdiction des options payantes imposées du Code de la consommation, je vous demande :
1. La résiliation immédiate et sans frais de cette option.
2. Le remboursement intégral des sommes prélevées à ce titre.

Je vous remercie de me confirmer cette régularisation par écrit sous 15 jours.`,
  },
  {
    id: 'livraison',
    label: 'Achat en ligne non livré ou non remboursé',
    steps: [
      'Vérifiez la date de livraison promise (à défaut, la loi fixe un maximum de 30 jours après la commande).',
      'Envoyez une mise en demeure écrite accordant un délai supplémentaire raisonnable (par exemple 7 à 14 jours), ou exigez le remboursement si la date était essentielle.',
      'Si la commande n’est toujours pas livrée, annulez par écrit : le vendeur a 14 jours pour vous rembourser.',
      'En cas de blocage, saisissez le médiateur du e-commerce et déclarez le litige sur signal.conso.gouv.fr.',
    ],
    subject: 'Mise en demeure de livraison ou de remboursement intégral',
    buildBody: (company, detail) =>
      `Ma commande passée auprès de ${company} (${detail}) n'a toujours pas été livrée ou remboursée dans les délais prévus.

Conformément aux articles L.216-1 et L.216-6 du Code de la consommation, je vous mets en demeure d'effectuer la livraison ou le remboursement intégral sous 10 jours à compter de la réception de ce message.

Passé ce délai, je considérerai le contrat résolu de plein droit et saisirai le médiateur de la consommation ainsi que SignalConso.`,
  },
  {
    id: 'donnees',
    label: 'Refus de supprimer mes données',
    steps: [
      'Gardez une copie datée de votre première demande d’effacement (courriel ou lettre).',
      'L’entreprise dispose d’un délai légal d’un mois pour répondre et exécuter votre demande.',
      'Passé ce délai sans réponse ou en cas de refus injustifié, déposez gratuitement une plainte en ligne sur cnil.fr avec votre preuve d’envoi.',
    ],
    subject: 'Relance avant saisine de la CNIL — Demande d’effacement de mes données',
    buildBody: (company, detail) =>
      `Je reviens vers ${company} suite à ma demande précédente d'effacement de mes données personnelles et d'opposition à la prospection (${detail}), restée sans réponse satisfaisante.

Je vous rappelle que le Règlement général sur la protection des données (articles 17 et 21) impose une réponse dans un délai d'un mois. Je vous remercie de procéder sans délai à la suppression de mes données et de m'en accuser réception par écrit sous 8 jours, faute de quoi je déposerai une plainte auprès de la CNIL.`,
  },
];

const SELLER_QUESTIONS = [
  {
    id: 'q-total',
    question: '« Quel est le prix total sur toute la durée du contrat, tous frais inclus ? »',
    listenFor: 'Écoutez si des frais de dossier, de mise en service ou une hausse après 6 mois apparaissent.',
  },
  {
    id: 'q-options',
    question: '« Y a-t-il des options offertes au début qui deviennent payantes ensuite ? »',
    listenFor: 'Demandez-les rayées ou désactivées dès la signature pour éviter les oublis.',
  },
  {
    id: 'q-duree',
    question: '« Quelle est ma durée d’engagement réelle et à quelle date exacte puis-je partir ? »',
    listenFor: 'Vérifiez si le renouvellement est automatique d’une année sur l’autre.',
  },
  {
    id: 'q-resil',
    question: '« Combien coûte exactement la résiliation si je change d’avis ou d’opérateur ? »',
    listenFor: 'Frais fixes de coupure, matériel à renvoyer, préavis : demandez-le par écrit.',
  },
  {
    id: 'q-retract',
    question: '« Est-ce que je dispose d’un délai de rétractation de 14 jours ? »',
    listenFor: 'Attention : en magasin physique (sans crédit), il n’y a pas de droit automatique de rétractation.',
  },
  {
    id: 'q-doublon',
    question: '« Cette assurance ou garantie n’est-elle pas déjà couverte par ma garantie légale de 2 ans ou ma carte bancaire ? »',
    listenFor: 'Si le vendeur insiste sur l’urgence de signer aujourd’hui, prenez le devis et rentrez chez vous réfléchir.',
  },
];

const TRAP_CATEGORIES: AvoidedTrapEntry['category'][] = [
  'Appel refusé',
  'Forfait renégocié',
  'Promo inutile laissée en rayon',
  'Assurance doublon annulée',
  'Autre piège évité',
];

export default function MesDroitsModule({
  traps,
  onAddTrap,
  onDeleteTrap,
  onPrint,
  onNotify,
}: MesDroitsModuleProps) {
  // 1. Guide & réclamation
  const [selectedDispute, setSelectedDispute] = useState<DisputeId>('demarchage');
  const [disputeCompany, setDisputeCompany] = useState('');
  const [disputeDetail, setDisputeDetail] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 2. 6 questions au vendeur (cases cochables en boutique)
  const [askedQuestions, setAskedQuestions] = useState<string[]>([]);

  // 3. Quiz Vrai/Faux
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, boolean>>({});

  // 4. Compteur local Mes pièges évités
  const [trapCategory, setTrapCategory] = useState<AvoidedTrapEntry['category']>('Appel refusé');
  const [trapNote, setTrapNote] = useState('');
  const [trapAmount, setTrapAmount] = useState('');

  const activeGuide =
    DISPUTE_GUIDES.find((g) => g.id === selectedDispute) ?? DISPUTE_GUIDES[0];

  const todayLabel = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const complaintLetter = `Le ${todayLabel}

À l'attention du service client de : ${disputeCompany.trim() || '[Nom du professionnel]'}

Objet : ${activeGuide.subject}

Madame, Monsieur,

${activeGuide.buildBody(
  disputeCompany.trim() || '[Nom du professionnel]',
  disputeDetail.trim() || '[date, référence ou fait constaté]'
)}

Veuillez agréer, Madame, Monsieur, mes salutations distinguées.

[Votre prénom, nom et coordonnées]`;

  const handleCopy = async (text: string, id: string, msg: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(id);
      onNotify(msg);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2200);
    }
  };

  const toggleQuestion = (id: string) => {
    setAskedQuestions((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const currentQuestion = QUIZ_QUESTIONS[quizIndex];
  const userChoice = currentQuestion ? quizAnswers[currentQuestion.id] : undefined;
  const answeredCount = Object.keys(quizAnswers).length;
  const correctCount = QUIZ_QUESTIONS.filter(
    (q) => quizAnswers[q.id] === q.answer
  ).length;
  const quizFinished = answeredCount === QUIZ_QUESTIONS.length;

  const totalSaved = traps.reduce((acc, item) => acc + (Number(item.amount) || 0), 0);

  const handleAddTrapSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Math.max(0, Number(trapAmount) || 0);
    onAddTrap({
      date: todayISO(),
      category: trapCategory,
      note: trapNote.trim() || trapCategory,
      amount: numericAmount,
    });
    setTrapNote('');
    setTrapAmount('');
    onNotify('Piège évité enregistré sur votre appareil.');
  };

  return (
    <div className="space-y-8">
      {/* 1. Guide Faire valoir mes droits sans avocat */}
      <section aria-labelledby="titre-droits-guide" className="sp-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--sp-accent-soft)', color: 'var(--sp-accent-text)' }}
            aria-hidden="true"
          >
            <Scale className="h-5 w-5" />
          </div>
          <div>
            <h2 id="titre-droits-guide" className="text-xl sm:text-2xl font-bold leading-snug">
              Faire valoir mes droits sans avocat
            </h2>
            <p className="mt-1 text-base" style={{ color: 'var(--sp-text-muted)' }}>
              Choisissez votre situation pour connaître l’ordre exact des démarches gratuites en France et générer une réclamation calme et factuelle.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Choisir une situation de litige">
          {DISPUTE_GUIDES.map((guide) => {
            const active = selectedDispute === guide.id;
            return (
              <button
                key={guide.id}
                type="button"
                onClick={() => setSelectedDispute(guide.id)}
                aria-pressed={active}
                className="min-h-[48px] px-3.5 py-2 rounded-xl text-sm sm:text-base font-semibold border transition-colors text-left cursor-pointer"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--sp-accent)',
                        color: '#FFFFFF',
                        borderColor: 'var(--sp-accent)',
                      }
                    : {
                        backgroundColor: 'var(--sp-surface)',
                        color: 'var(--sp-text)',
                        borderColor: 'var(--sp-border-strong)',
                      }
                }
              >
                {guide.label}
              </button>
            );
          })}
        </div>

        <div className="mt-6 sp-surface-muted p-4 sm:p-5">
          <h3 className="font-bold text-base sm:text-lg">
            L’ordre des démarches gratuites
          </h3>
          <ol className="mt-3 space-y-2.5 list-decimal pl-5 text-base">
            {activeGuide.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="litige-pro" className="block text-sm font-semibold mb-1">
              Nom du professionnel ou de l’organisme
            </label>
            <input
              id="litige-pro"
              type="text"
              value={disputeCompany}
              onChange={(e) => setDisputeCompany(e.target.value)}
              placeholder="Ex. Opérateur, magasin, prestataire..."
              className="sp-input"
            />
          </div>
          <div>
            <label htmlFor="litige-detail" className="block text-sm font-semibold mb-1">
              Date, référence ou fait constaté
            </label>
            <input
              id="litige-detail"
              type="text"
              value={disputeDetail}
              onChange={(e) => setDisputeDetail(e.target.value)}
              placeholder="Ex. Facture du 12 mai, option 9,90 € non demandée"
              className="sp-input"
            />
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="litige-lettre" className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--sp-text-muted)' }}>
            Modèle de réclamation polie et factuelle
          </label>
          <textarea
            id="litige-lettre"
            readOnly
            rows={10}
            value={complaintLetter}
            className="sp-input text-base leading-relaxed"
          />
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                handleCopy(complaintLetter, 'complaint', 'Réclamation copiée.')
              }
              className="sp-btn-primary"
            >
              {copiedId === 'complaint' ? (
                <>
                  <Check className="h-5 w-5" aria-hidden="true" />
                  Réclamation copiée
                </>
              ) : (
                <>
                  <Copy className="h-5 w-5" aria-hidden="true" />
                  Copier la réclamation
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                onPrint({
                  mode: 'letter',
                  title: activeGuide.subject,
                  content: complaintLetter,
                })
              }
              className="sp-btn-secondary"
            >
              <Printer className="h-5 w-5" aria-hidden="true" />
              Imprimer ce courrier
            </button>
          </div>
        </div>
      </section>

      {/* 2. Boîte à 6 questions directes au vendeur */}
      <section aria-labelledby="titre-questions-vendeur" className="sp-card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--sp-accent-soft)', color: 'var(--sp-accent-text)' }}
              aria-hidden="true"
            >
              <MessageSquareText className="h-5 w-5" />
            </div>
            <div>
              <h2 id="titre-questions-vendeur" className="text-xl sm:text-2xl font-bold leading-snug">
                6 questions directes à poser avant de signer
              </h2>
              <p className="mt-1 text-base" style={{ color: 'var(--sp-text-muted)' }}>
                À lire sur votre téléphone en boutique (télécom, banque, assurance, travaux, électroménager). Cochez au fur et à mesure.
              </p>
            </div>
          </div>
          {askedQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => setAskedQuestions([])}
              className="sp-btn-secondary text-sm"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Tout décocher
            </button>
          )}
        </div>

        <div className="mt-5 space-y-3">
          {SELLER_QUESTIONS.map((item, idx) => {
            const done = askedQuestions.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleQuestion(item.id)}
                aria-pressed={done}
                className="w-full min-h-[56px] p-4 rounded-xl border text-left flex items-start gap-3 transition-colors cursor-pointer"
                style={
                  done
                    ? {
                        backgroundColor: 'var(--sp-safe-bg)',
                        borderColor: 'var(--sp-safe-border)',
                      }
                    : {
                        backgroundColor: 'var(--sp-surface)',
                        borderColor: 'var(--sp-border-strong)',
                      }
                }
              >
                {done ? (
                  <CheckSquare
                    className="h-5 w-5 shrink-0 mt-0.5"
                    style={{ color: 'var(--sp-safe-text)' }}
                    aria-hidden="true"
                  />
                ) : (
                  <Square
                    className="h-5 w-5 shrink-0 mt-0.5"
                    style={{ color: 'var(--sp-text-muted)' }}
                    aria-hidden="true"
                  />
                )}
                <div>
                  <p className="text-base sm:text-lg font-bold leading-snug">
                    {idx + 1}. {item.question}
                  </p>
                  <p className="text-sm mt-1" style={{ color: 'var(--sp-text-muted)' }}>
                    {item.listenFor}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Quiz Vrai / Faux des coulisses du marketing (10 questions) */}
      <section aria-labelledby="titre-quiz" className="sp-card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--sp-accent-soft)', color: 'var(--sp-accent-text)' }}
              aria-hidden="true"
            >
              <HelpCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 id="titre-quiz" className="text-xl sm:text-2xl font-bold leading-snug">
                Quiz Vrai / Faux : les coulisses du commerce
              </h2>
              <p className="mt-1 text-base sp-tabular" style={{ color: 'var(--sp-text-muted)' }}>
                Question {quizIndex + 1} sur {QUIZ_QUESTIONS.length}
                <span aria-hidden="true"> · </span>
                {correctCount} bonne{correctCount > 1 ? 's' : ''} réponse{correctCount > 1 ? 's' : ''} sur {answeredCount}
              </p>
            </div>
          </div>
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuizAnswers({});
                setQuizIndex(0);
              }}
              className="sp-btn-secondary text-sm"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Recommencer
            </button>
          )}
        </div>

        <div className="mt-5 sp-surface-muted p-5">
          <p className="text-lg sm:text-xl font-bold leading-relaxed">
            {currentQuestion.statement}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() =>
                setQuizAnswers((prev) => ({ ...prev, [currentQuestion.id]: true }))
              }
              aria-pressed={userChoice === true}
              className="min-h-[52px] rounded-xl font-bold text-base border transition-colors cursor-pointer"
              style={
                userChoice === true
                  ? {
                      backgroundColor: 'var(--sp-accent)',
                      color: '#FFFFFF',
                      borderColor: 'var(--sp-accent)',
                    }
                  : {
                      backgroundColor: 'var(--sp-surface)',
                      color: 'var(--sp-text)',
                      borderColor: 'var(--sp-border-strong)',
                    }
              }
            >
              Vrai
            </button>
            <button
              type="button"
              onClick={() =>
                setQuizAnswers((prev) => ({ ...prev, [currentQuestion.id]: false }))
              }
              aria-pressed={userChoice === false}
              className="min-h-[52px] rounded-xl font-bold text-base border transition-colors cursor-pointer"
              style={
                userChoice === false
                  ? {
                      backgroundColor: 'var(--sp-accent)',
                      color: '#FFFFFF',
                      borderColor: 'var(--sp-accent)',
                    }
                  : {
                      backgroundColor: 'var(--sp-surface)',
                      color: 'var(--sp-text)',
                      borderColor: 'var(--sp-border-strong)',
                    }
              }
            >
              Faux
            </button>
          </div>

          {userChoice !== undefined && (
            <div
              className="mt-4 rounded-xl p-4 border flex items-start gap-3"
              style={
                userChoice === currentQuestion.answer
                  ? {
                      backgroundColor: 'var(--sp-safe-bg)',
                      borderColor: 'var(--sp-safe-border)',
                    }
                  : {
                      backgroundColor: 'var(--sp-warn-bg)',
                      borderColor: 'var(--sp-warn-border)',
                    }
              }
            >
              {userChoice === currentQuestion.answer ? (
                <CheckCircle2
                  className="h-6 w-6 shrink-0 mt-0.5"
                  style={{ color: 'var(--sp-safe-text)' }}
                  aria-hidden="true"
                />
              ) : (
                <XCircle
                  className="h-6 w-6 shrink-0 mt-0.5"
                  style={{ color: 'var(--sp-warn-text)' }}
                  aria-hidden="true"
                />
              )}
              <div>
                <p className="font-bold text-base">
                  {userChoice === currentQuestion.answer
                    ? 'Bien vu !'
                    : 'Pas tout à fait, voici le détail :'}
                </p>
                <p className="mt-1 text-base">{currentQuestion.explanation}</p>
              </div>
            </div>
          )}

          <div className="mt-5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setQuizIndex((i) => Math.max(0, i - 1))}
              disabled={quizIndex === 0}
              className="sp-btn-secondary disabled:opacity-40"
            >
              Précédente
            </button>
            <button
              type="button"
              onClick={() =>
                setQuizIndex((i) => Math.min(QUIZ_QUESTIONS.length - 1, i + 1))
              }
              disabled={quizIndex === QUIZ_QUESTIONS.length - 1}
              className="sp-btn-primary disabled:opacity-40"
            >
              Suivante
            </button>
          </div>

          {quizFinished && (
            <div
              className="mt-5 rounded-xl p-4 border text-base"
              style={{
                backgroundColor: 'var(--sp-accent-soft)',
                borderColor: 'var(--sp-accent-border)',
              }}
            >
              <p className="font-bold sp-tabular">
                Quiz terminé : {correctCount} / {QUIZ_QUESTIONS.length} bonnes réponses.
              </p>
              <p className="mt-1">
                {correctCount >= 8
                  ? 'Excellents réflexes : les pièges commerciaux les plus courants ne vous échappent pas.'
                  : 'Merci d’avoir joué : chaque question permet d’ancrer un réflexe utile pour vos prochains achats.'}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 4. Compteur local Mes pièges évités */}
      <section aria-labelledby="titre-compteur-pieges" className="sp-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--sp-accent-soft)', color: 'var(--sp-accent-text)' }}
            aria-hidden="true"
          >
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h2 id="titre-compteur-pieges" className="text-xl sm:text-2xl font-bold leading-snug">
              Mes pièges évités
            </h2>
            <p className="mt-1 text-base" style={{ color: 'var(--sp-text-muted)' }}>
              Notez en 10 secondes chaque piège commercial évité pour mesurer vos économies réelles au fil des mois.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sp-tabular">
          <div className="sp-surface-muted p-4">
            <p className="text-sm" style={{ color: 'var(--sp-text-muted)' }}>
              Pièges évités
            </p>
            <p className="text-2xl sm:text-3xl font-bold mt-1">{traps.length}</p>
          </div>
          <div className="sp-surface-muted p-4">
            <p className="text-sm" style={{ color: 'var(--sp-text-muted)' }}>
              Économies estimées
            </p>
            <p className="text-2xl sm:text-3xl font-bold mt-1" style={{ color: 'var(--sp-safe-text)' }}>
              {formatEuros(totalSaved)}
            </p>
          </div>
        </div>

        <form onSubmit={handleAddTrapSubmit} className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="trap-cat" className="block text-sm font-semibold mb-1">
              Type de piège évité
            </label>
            <select
              id="trap-cat"
              value={trapCategory}
              onChange={(e) =>
                setTrapCategory(e.target.value as AvoidedTrapEntry['category'])
              }
              className="sp-input"
            >
              {TRAP_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="trap-note" className="block text-sm font-semibold mb-1">
              Note rapide (facultatif)
            </label>
            <input
              id="trap-note"
              type="text"
              value={trapNote}
              onChange={(e) => setTrapNote(e.target.value)}
              placeholder="Ex. Extension de garantie refusée"
              className="sp-input"
            />
          </div>
          <div>
            <label htmlFor="trap-amount" className="block text-sm font-semibold mb-1">
              Montant économisé (€)
            </label>
            <input
              id="trap-amount"
              type="number"
              min="0"
              step="1"
              value={trapAmount}
              onChange={(e) => setTrapAmount(e.target.value)}
              placeholder="Ex. 49"
              className="sp-input sp-tabular"
            />
          </div>
          <div className="sm:col-span-3">
            <button type="submit" className="sp-btn-primary w-full sm:w-auto">
              <Plus className="h-5 w-5" aria-hidden="true" />
              Enregistrer ce piège évité
            </button>
          </div>
        </form>

        <div className="mt-6">
          {traps.length === 0 ? (
            <p
              className="sp-surface-muted p-4 text-base text-center"
              style={{ color: 'var(--sp-text-muted)' }}
            >
              Votre compteur est à zéro : enregistrez votre premier appel refusé ou achat évité ci-dessus.
            </p>
          ) : (
            <ul className="divide-y" style={{ borderColor: 'var(--sp-border)' }}>
              {traps.map((entry) => (
                <li key={entry.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-base break-words">{entry.note}</p>
                    <p className="text-sm mt-0.5 sp-tabular" style={{ color: 'var(--sp-text-muted)' }}>
                      {entry.date} · {entry.category}
                      {entry.amount > 0 ? ` · ${formatEuros(entry.amount)} économisés` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteTrap(entry.id);
                      onNotify('Entrée retirée du compteur.');
                    }}
                    aria-label={`Supprimer ${entry.note}`}
                    className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border cursor-pointer shrink-0"
                    style={{ borderColor: 'var(--sp-border-strong)', color: 'var(--sp-text-muted)' }}
                  >
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
