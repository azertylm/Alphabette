import { useState } from 'react';
import {
  Check,
  Copy,
  MailWarning,
  PhoneOff,
  Plus,
  Printer,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { CallLogEntry, PrintDocument } from '../types';
import { copyTextToClipboard, todayISO } from '../utils/storage';

interface DemarchageModuleProps {
  calls: CallLogEntry[];
  onAddCall: (entry: Omit<CallLogEntry, 'id'>) => void;
  onDeleteCall: (id: string) => void;
  onPrint: (doc: PrintDocument) => void;
  onNotify: (message: string) => void;
}

const PHONE_SCRIPTS = [
  {
    id: 'couper-court',
    context: 'Réponse universelle (5 secondes)',
    text: "« Je ne suis pas intéressé, merci de supprimer mon numéro de vos fichiers conformément à la loi et de m'indiquer d'où il provient. Au revoir. »",
  },
  {
    id: 'energie',
    context: 'Rénovation, énergie ou bilan gratuit',
    text: "« Je ne donne aucun renseignement sur mon logement par téléphone et je refuse tout démarchage. Merci de retirer mon numéro de votre liste. Bonne journée. »",
  },
  {
    id: 'banque-mutuelle',
    context: 'Prétendu conseiller banque, mutuelle ou service public',
    text: "« Je ne valide rien lors d'un appel entrant. Si c'est important, j'appellerai moi-même le numéro officiel inscrit sur ma carte ou mon courrier. Au revoir. »",
  },
];

const FORBIDDEN_QUESTIONS = [
  {
    title: 'Votre âge exact ou votre date de naissance',
    why: 'Sert à cibler les offres seniors, obsèques ou mutuelles plus chères.',
  },
  {
    title: 'Propriétaire ou locataire',
    why: 'Déclenche des chaînes d’appels pour panneaux solaires, pompes à chaleur ou crédit.',
  },
  {
    title: 'Le nom de votre mutuelle ou banque actuelle',
    why: 'Permet de se faire passer pour un partenaire de votre organisme.',
  },
  {
    title: 'Votre situation familiale (veuf, seul, enfants)',
    why: 'Renseigne sur votre vulnérabilité ou vos projets de succession.',
  },
  {
    title: 'Votre épargne, revenus ou montant de facture',
    why: 'Sert à classer votre pouvoir d’achat dans des fichiers revendus.',
  },
  {
    title: 'Si vous êtes seul au domicile ou vos horaires',
    why: 'Information sensible de sécurité personnelle, jamais nécessaire au téléphone.',
  },
];

type FormSituationKey = 'auto' | 'mutuelle' | 'artisan' | 'don' | 'concours';

const FORM_SITUATIONS: Record<
  FormSituationKey,
  {
    label: string;
    useful: string[];
    intrusive: Array<{ item: string; reason: string }>;
  }
> = {
  auto: {
    label: 'Devis assurance auto',
    useful: [
      'Modèle, année et immatriculation ou puissance du véhicule',
      'Code postal de stationnement et usage (privé ou trajet travail)',
      'Coefficient bonus-malus et date du permis',
      'Une adresse courriel simple pour recevoir le devis écrit',
    ],
    intrusive: [
      {
        item: 'Numéro de portable obligatoire avec accord de rappel',
        reason: 'Sert souvent à déclencher des appels en chaîne de plusieurs courtiers.',
      },
      {
        item: 'Statut de propriétaire et revenus du foyer',
        reason: 'Inutile pour assurer une voiture : utilisé pour vous vendre ensuite une assurance habitation ou crédit.',
      },
      {
        item: 'Nom de votre mutuelle ou épargne disponible',
        reason: 'Hors sujet : alimente un fichier commercial multi-produits.',
      },
    ],
  },
  mutuelle: {
    label: 'Devis mutuelle',
    useful: [
      'Année de naissance des personnes à couvrir',
      'Régime obligatoire (général, agricole, indépendant, Alsace-Moselle)',
      'Code postal et niveau de couverture souhaité (dentaire, optique, hospitalisation)',
      'Un moyen de contact choisi par vous (courriel de préférence)',
    ],
    intrusive: [
      {
        item: 'Questions détaillées sur vos maladies ou traitements',
        reason: 'Une complémentaire santé responsable ne peut pas vous questionner sur votre santé pour un devis.',
      },
      {
        item: 'Statut propriétaire / locataire et composition du patrimoine',
        reason: 'Sert à revendre votre profil pour d’autres produits financiers.',
      },
      {
        item: 'Case pré-remplie de partage aux « partenaires »',
        reason: 'Multiplie les appels dès le lendemain de votre demande.',
      },
    ],
  },
  artisan: {
    label: 'Demande de devis artisan',
    useful: [
      'Nature précise des travaux et surface approximative',
      'Commune ou code postal d’intervention',
      'Un téléphone ou courriel pour convenir d’une visite technique',
    ],
    intrusive: [
      {
        item: 'Revenu fiscal de référence dès le premier formulaire en ligne',
        reason: 'Des intermédiaires s’en servent pour évaluer vos aides et revendre votre contact très cher.',
      },
      {
        item: 'Âge du conjoint, épargne ou situation bancaire',
        reason: 'Totalement inutile pour chiffrer des travaux.',
      },
      {
        item: 'Obligation de passer par un « comparateur » sans nom d’artisan local',
        reason: 'Votre numéro est souvent revendu simultanément à 5 ou 10 plateformes d’appels.',
      },
    ],
  },
  don: {
    label: 'Don à une association',
    useful: [
      'Nom, prénom et adresse postale (uniquement pour le reçu fiscal)',
      'Montant du don choisi',
      'Adresse courriel pour l’envoi du reçu si vous le préférez en numérique',
    ],
    intrusive: [
      {
        item: 'Numéro de téléphone portable obligatoire',
        reason: 'Utilisé par des centres d’appels pour relancer vers un prélèvement mensuel.',
      },
      {
        item: 'Échange de fichiers avec d’autres organismes',
        reason: 'Des associations louent ou échangent parfois leurs listes de donateurs : cherchez la case d’opposition.',
      },
      {
        item: 'Date de naissance complète ou situation patrimoniale',
        reason: 'Non nécessaire pour un don ponctuel.',
      },
    ],
  },
  concours: {
    label: "Jeu-concours / bon d'achat",
    useful: [
      'Un prénom ou pseudo et une adresse courriel dédiée aux inscriptions',
      'Le règlement clair du jeu indiquant l’organisateur unique',
    ],
    intrusive: [
      {
        item: 'Adresse postale, téléphone, âge, statut logement, nombre d’enfants',
        reason: 'Un jeu gratuit qui pose 10 questions personnelles n’a qu’un but : constituer et revendre un fichier commercial.',
      },
      {
        item: 'Accord obligatoire pour recevoir les offres de « nos partenaires »',
        reason: 'Votre consentement doit rester libre. Si c’est imposé pour participer, mieux vaut fermer la page.',
      },
      {
        item: 'Demande de carte bancaire pour « vérifier votre identité » ou payer 1 € de port',
        reason: 'Piège très fréquent qui cache un abonnement mensuel automatique.',
      },
    ],
  },
};

type RgpdRequestType = 'suppression' | 'origine' | 'partenaires';

const RGPD_OPTIONS: Array<{ id: RgpdRequestType; label: string }> = [
  { id: 'suppression', label: 'Supprimer mes données et stopper le démarchage' },
  { id: 'origine', label: "Savoir d'où vous avez eu mon numéro" },
  { id: 'partenaires', label: 'Refuser le partage avec vos partenaires' },
];

function buildRgpdLetter(
  organism: string,
  requestType: RgpdRequestType,
  userContact: string
): string {
  const orgName = organism.trim() || "[Nom de l'entreprise ou de l'organisme]";
  const contactRef = userContact.trim() || '[Votre numéro de téléphone ou adresse courriel concerné(e)]';
  const today = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const subjects: Record<RgpdRequestType, string> = {
    suppression: "Demande d'effacement de mes données et d'opposition au démarchage",
    origine: "Demande d'accès à l'origine de mes coordonnées (article 15 du RGPD)",
    partenaires: "Opposition au partage de mes données avec vos partenaires",
  };

  const bodies: Record<RgpdRequestType, string> = {
    suppression: `Par la présente, j'exerce mon droit d'opposition à toute prospection commerciale (téléphone, SMS, courriel et courrier) ainsi que mon droit à l'effacement de mes données personnelles, conformément aux articles 17 et 21 du Règlement général sur la protection des données (RGPD). Je retire également tout consentement au démarchage téléphonique (article L.223-1 du Code de la consommation).

Je vous remercie de supprimer définitivement mes coordonnées (${contactRef}) de l'ensemble de vos fichiers commerciaux et de ceux de vos sous-traitants, et de me confirmer cette suppression par écrit sous un mois maximum.`,
    origine: `J'ai été contacté(e) récemment par vos services au sujet de vos offres commerciales sur les coordonnées suivantes : ${contactRef}.

Conformément aux articles 15 et 21 du Règlement général sur la protection des données (RGPD), je vous demande :
1. De m'indiquer précisément la source dont proviennent mes coordonnées (nom du fournisseur, du courtier en données ou du formulaire concerné, ainsi que la date de collecte).
2. De cesser immédiatement tout démarchage à mon encontre et d'effacer mes coordonnées de vos listes de prospection.

Je vous remercie de me répondre par écrit dans le délai légal d'un mois.`,
    partenaires: `Conformément à l'article 21 du Règlement général sur la protection des données (RGPD), je m'oppose formellement à toute transmission, location, cession ou partage de mes données personnelles (${contactRef}) à vos partenaires commerciaux, filiales ou tout autre tiers.

Je vous remercie de prendre en compte cette opposition sans délai et de m'en accuser réception par écrit sous un mois maximum.`,
  };

  return `Le ${today}

À l'attention du délégué à la protection des données / service client de : ${orgName}

Objet : ${subjects[requestType]}

Madame, Monsieur,

${bodies[requestType]}

À défaut de réponse satisfaisante dans le délai légal d'un mois, je me réserve la possibilité de saisir la Commission nationale de l'informatique et des libertés (CNIL).

Veuillez agréer, Madame, Monsieur, mes salutations distinguées.

[Votre prénom et nom]`;
}

export default function DemarchageModule({
  calls,
  onAddCall,
  onDeleteCall,
  onPrint,
  onNotify,
}: DemarchageModuleProps) {
  const [selectedSituation, setSelectedSituation] = useState<FormSituationKey>('auto');
  const [organism, setOrganism] = useState('');
  const [userContact, setUserContact] = useState('');
  const [requestType, setRequestType] = useState<RgpdRequestType>('suppression');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Formulaire journal des appels
  const [callDate, setCallDate] = useState(() => todayISO());
  const [callPhone, setCallPhone] = useState('');
  const [callReason, setCallReason] = useState('');

  const generatedLetter = buildRgpdLetter(organism, requestType, userContact);
  const currentFormGuide = FORM_SITUATIONS[selectedSituation];

  const handleCopy = async (text: string, id: string, feedback: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(id);
      onNotify(feedback);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2200);
    } else {
      onNotify("Impossible de copier automatiquement. Sélectionnez le texte manuellement.");
    }
  };

  const handleAddCallSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!callPhone.trim() && !callReason.trim()) {
      onNotify('Indiquez au moins le numéro appelant ou le motif.');
      return;
    }
    onAddCall({
      date: callDate || todayISO(),
      phone: callPhone.trim() || 'Numéro masqué',
      reason: callReason.trim() || 'Démarchage non précisé',
    });
    setCallPhone('');
    setCallReason('');
    onNotify('Appel enregistré dans votre journal local.');
  };

  const handleCopyJournal = () => {
    if (calls.length === 0) return;
    const lines = calls.map(
      (c) => `- ${c.date} | Numéro : ${c.phone} | Motif : ${c.reason}`
    );
    const summary = `Relevé personnel d'appels indésirables (${calls.length}) :\n${lines.join('\n')}`;
    void handleCopy(summary, 'journal', 'Relevé des appels copié, prêt pour un signalement.');
  };

  return (
    <div className="space-y-8">
      {/* 1. Fiche réflexe téléphone */}
      <section aria-labelledby="titre-fiche-telephone" className="sp-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--sp-accent-soft)', color: 'var(--sp-accent-text)' }}
            aria-hidden="true"
          >
            <PhoneOff className="h-5 w-5" />
          </div>
          <div>
            <h2 id="titre-fiche-telephone" className="text-xl sm:text-2xl font-bold leading-snug">
              Que dire au téléphone ?
            </h2>
            <p className="mt-1 text-base" style={{ color: 'var(--sp-text-muted)' }}>
              Trois phrases calmes et polies à lire tout haut pour raccrocher en 5 secondes, sans jamais vous justifier.
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {PHONE_SCRIPTS.map((script) => (
            <article
              key={script.id}
              className="sp-surface-muted p-4 sm:p-5 flex flex-col gap-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold" style={{ color: 'var(--sp-accent-text)' }}>
                  {script.context}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(script.text.replace(/[«»]/g, '').trim(), script.id, 'Phrase copiée.')
                  }
                  className="sp-btn-secondary text-sm !min-h-[48px] !py-2 !px-3.5"
                >
                  {copiedId === script.id ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Copié
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      Copier
                    </>
                  )}
                </button>
              </div>
              <p className="text-lg sm:text-xl font-semibold leading-relaxed">
                {script.text}
              </p>
            </article>
          ))}
        </div>

        <p
          className="mt-4 rounded-xl p-4 border text-base"
          style={{ backgroundColor: 'var(--sp-safe-bg)', borderColor: 'var(--sp-safe-border)' }}
        >
          <strong>La règle depuis le 11 août 2026 :</strong> un appel commercial est interdit si vous n’avez pas donné votre accord, sauf s’il concerne un contrat que vous avez déjà. Bloctel n’existe plus. Signalez un appel abusif sur signal.conso.gouv.fr.
        </p>

        {/* 6 questions hors-jeu */}
        <div className="mt-7 pt-6 border-t" style={{ borderColor: 'var(--sp-border)' }}>
          <div className="flex items-center gap-2.5">
            <ShieldAlert
              className="h-5 w-5 shrink-0"
              style={{ color: 'var(--sp-accent-text)' }}
              aria-hidden="true"
            />
            <h3 className="text-lg font-bold">
              Les 6 questions hors-jeu : ne répondez jamais à un inconnu
            </h3>
          </div>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {FORBIDDEN_QUESTIONS.map((q) => (
              <div
                key={q.title}
                className="rounded-xl p-4 border"
                style={{
                  backgroundColor: 'var(--sp-danger-bg)',
                  borderColor: 'var(--sp-danger-border)',
                }}
              >
                <p className="font-bold text-base" style={{ color: 'var(--sp-danger-text)' }}>
                  {q.title}
                </p>
                <p className="mt-1 text-sm" style={{ color: 'var(--sp-text)' }}>
                  {q.why}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Piège lien de désinscription */}
        <div
          className="mt-6 rounded-xl p-4 sm:p-5 border flex items-start gap-3"
          style={{
            backgroundColor: 'var(--sp-warn-bg)',
            borderColor: 'var(--sp-warn-border)',
          }}
        >
          <MailWarning
            className="h-5 w-5 shrink-0 mt-0.5"
            style={{ color: 'var(--sp-warn-text)' }}
            aria-hidden="true"
          />
          <div>
            <h3 className="font-bold text-base" style={{ color: 'var(--sp-warn-text)' }}>
              Attention aux liens « Se désinscrire » dans les courriels inconnus
            </h3>
            <p className="mt-1 text-base">
              Si vous ne connaissez pas l’expéditeur d’un courriel publicitaire, ne cliquez pas sur « Se désinscrire » : cela confirme souvent que votre adresse est bien active et lue, ce qui augmente sa valeur de revente. Utilisez plutôt le bouton <strong>Bloquer</strong> ou <strong>Courrier indésirable</strong> de votre messagerie.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Vérificateur de formulaire */}
      <section aria-labelledby="titre-verif-formulaire" className="sp-card p-5 sm:p-7">
        <h2 id="titre-verif-formulaire" className="text-xl sm:text-2xl font-bold leading-snug">
          Ce formulaire en demande-t-il trop ?
        </h2>
        <p className="mt-1 text-base" style={{ color: 'var(--sp-text-muted)' }}>
          Choisissez votre situation pour distinguer ce qui est vraiment nécessaire des questions qui servent à revendre vos coordonnées.
        </p>

        <div
          className="mt-5 flex flex-wrap gap-2"
          role="group"
          aria-label="Choisir une situation de formulaire"
        >
          {(Object.keys(FORM_SITUATIONS) as FormSituationKey[]).map((key) => {
            const active = selectedSituation === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedSituation(key)}
                aria-pressed={active}
                className="min-h-[48px] px-4 py-2.5 rounded-xl font-semibold text-sm sm:text-base border transition-colors cursor-pointer"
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
                {FORM_SITUATIONS[key].label}
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            className="rounded-xl p-4 sm:p-5 border"
            style={{
              backgroundColor: 'var(--sp-safe-bg)',
              borderColor: 'var(--sp-safe-border)',
            }}
          >
            <h3 className="font-bold text-base sm:text-lg" style={{ color: 'var(--sp-safe-text)' }}>
              Informations vraiment nécessaires
            </h3>
            <ul className="mt-3 space-y-2.5 text-base list-disc pl-5">
              {currentFormGuide.useful.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div
            className="rounded-xl p-4 sm:p-5 border"
            style={{
              backgroundColor: 'var(--sp-danger-bg)',
              borderColor: 'var(--sp-danger-border)',
            }}
          >
            <h3 className="font-bold text-base sm:text-lg" style={{ color: 'var(--sp-danger-text)' }}>
              Questions indiscrètes à éviter
            </h3>
            <ul className="mt-3 space-y-3 text-base">
              {currentFormGuide.intrusive.map((entry) => (
                <li key={entry.item}>
                  <p className="font-semibold">{entry.item}</p>
                  <p className="text-sm mt-0.5" style={{ color: 'var(--sp-text-muted)' }}>
                    {entry.reason}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 3. Générateur RGPD & Étiquette Stop Pub */}
      <section aria-labelledby="titre-rgpd" className="sp-card p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h2 id="titre-rgpd" className="text-xl sm:text-2xl font-bold leading-snug">
              Message « Effacez mon fichier » et Stop Pub
            </h2>
            <p className="mt-1 text-base" style={{ color: 'var(--sp-text-muted)' }}>
              Générez un courriel ou courrier juridiquement carré en 10 secondes, ou imprimez une étiquette propre pour votre boîte aux lettres.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onPrint({ mode: 'stop-pub' })}
            className="sp-btn-secondary shrink-0"
          >
            <Printer className="h-5 w-5" aria-hidden="true" />
            Imprimer une étiquette Stop Pub
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="rgpd-organisme" className="block text-base font-semibold mb-1.5">
              Nom de l’entreprise ou de l’organisme
            </label>
            <input
              id="rgpd-organisme"
              type="text"
              value={organism}
              onChange={(e) => setOrganism(e.target.value)}
              placeholder="Exemple : Société X ou nom affiché"
              className="sp-input"
            />
          </div>
          <div>
            <label htmlFor="rgpd-contact" className="block text-base font-semibold mb-1.5">
              Numéro ou courriel à effacer (facultatif)
            </label>
            <input
              id="rgpd-contact"
              type="text"
              value={userContact}
              onChange={(e) => setUserContact(e.target.value)}
              placeholder="Exemple : 06 12 34 56 78 ou nom@exemple.fr"
              className="sp-input"
            />
          </div>
        </div>

        <fieldset className="mt-5">
          <legend className="text-base font-semibold mb-2">Type de demande</legend>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {RGPD_OPTIONS.map((opt) => {
              const selected = requestType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRequestType(opt.id)}
                  aria-pressed={selected}
                  className="min-h-[52px] px-4 py-3 rounded-xl text-left font-semibold text-sm sm:text-base border transition-colors cursor-pointer"
                  style={
                    selected
                      ? {
                          backgroundColor: 'var(--sp-accent-soft)',
                          color: 'var(--sp-accent-text)',
                          borderColor: 'var(--sp-accent)',
                        }
                      : {
                          backgroundColor: 'var(--sp-surface)',
                          color: 'var(--sp-text)',
                          borderColor: 'var(--sp-border-strong)',
                        }
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-5">
          <label htmlFor="rgpd-preview" className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--sp-text-muted)' }}>
            Message prêt à envoyer
          </label>
          <textarea
            id="rgpd-preview"
            readOnly
            rows={11}
            value={generatedLetter}
            className="sp-input text-base leading-relaxed font-normal"
          />
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                handleCopy(generatedLetter, 'rgpd-letter', 'Message « Effacez mon fichier » copié.')
              }
              className="sp-btn-primary"
            >
              {copiedId === 'rgpd-letter' ? (
                <>
                  <Check className="h-5 w-5" aria-hidden="true" />
                  Message copié
                </>
              ) : (
                <>
                  <Copy className="h-5 w-5" aria-hidden="true" />
                  Copier le message
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                onPrint({
                  mode: 'letter',
                  title: 'Demande de suppression de données (RGPD)',
                  content: generatedLetter,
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

      {/* 4. Journal local des appels indésirables */}
      <section aria-labelledby="titre-journal-appels" className="sp-card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="titre-journal-appels" className="text-xl sm:text-2xl font-bold leading-snug">
              Journal des appels indésirables
            </h2>
            <p className="mt-1 text-base" style={{ color: 'var(--sp-text-muted)' }}>
              Notez ici date, numéro et motif pour garder des preuves propres en cas de signalement sur SignalConso. Tout reste sur votre appareil.
            </p>
          </div>
          {calls.length > 0 && (
            <button type="button" onClick={handleCopyJournal} className="sp-btn-secondary text-sm">
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copier le relevé ({calls.length})
            </button>
          )}
        </div>

        <form onSubmit={handleAddCallSubmit} className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="call-date" className="block text-sm font-semibold mb-1">
              Date
            </label>
            <input
              id="call-date"
              type="date"
              value={callDate}
              onChange={(e) => setCallDate(e.target.value)}
              className="sp-input sp-tabular"
            />
          </div>
          <div>
            <label htmlFor="call-phone" className="block text-sm font-semibold mb-1">
              Numéro affiché
            </label>
            <input
              id="call-phone"
              type="tel"
              value={callPhone}
              onChange={(e) => setCallPhone(e.target.value)}
              placeholder="Ex. 01 62 00 00 00"
              className="sp-input sp-tabular"
            />
          </div>
          <div>
            <label htmlFor="call-reason" className="block text-sm font-semibold mb-1">
              Motif ou organisme
            </label>
            <input
              id="call-reason"
              type="text"
              value={callReason}
              onChange={(e) => setCallReason(e.target.value)}
              placeholder="Ex. Isolation, mutuelle, appel silencieux"
              className="sp-input"
            />
          </div>
          <div className="sm:col-span-3">
            <button type="submit" className="sp-btn-primary w-full sm:w-auto">
              <Plus className="h-5 w-5" aria-hidden="true" />
              Ajouter au journal
            </button>
          </div>
        </form>

        <div className="mt-6">
          {calls.length === 0 ? (
            <p
              className="sp-surface-muted p-4 text-base text-center"
              style={{ color: 'var(--sp-text-muted)' }}
            >
              Aucun appel noté pour le moment. Vos prochains relevés apparaîtront ici.
            </p>
          ) : (
            <ul className="divide-y" style={{ borderColor: 'var(--sp-border)' }}>
              {calls.map((entry) => (
                <li
                  key={entry.id}
                  className="py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-base sp-tabular break-words">
                      {entry.phone}
                    </p>
                    <p className="text-sm mt-0.5" style={{ color: 'var(--sp-text-muted)' }}>
                      <span className="sp-tabular">{entry.date}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{entry.reason}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteCall(entry.id);
                      onNotify('Entrée supprimée du journal.');
                    }}
                    aria-label={`Supprimer l'appel du ${entry.date} (${entry.phone})`}
                    className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer shrink-0"
                    style={{
                      borderColor: 'var(--sp-border-strong)',
                      color: 'var(--sp-text-muted)',
                    }}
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
