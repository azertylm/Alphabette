import { NumberField } from './NumberField';
import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Clock,
  CreditCard,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ApplianceRecord,
  MaisonJusteState,
  SubscriptionRecord,
  SubscriptionUtility,
} from '../types';

interface Props {
  state: MaisonJusteState;
  updateState: (updater: (prev: MaisonJusteState) => MaisonJusteState) => void;
  onNotify: (message: string) => void;
}

type CarnetSubTab = 'appareils' | 'abonnements' | 'achats';

const ROOMS = ['Cuisine', 'Buanderie', 'Salon', 'Salle de bain', 'Chambre', 'Garage / Atelier', 'Autre'];
const SUB_CATEGORIES = [
  'Téléphone',
  'Box internet',
  'Presse',
  'Vidéo',
  'Musique',
  'Stockage en ligne',
  'Assurance accessoire',
  'Club / loisir',
  'Autre',
];

const PURCHASE_QUESTIONS = [
  { id: 'q1', text: 'Ai-je un vrai besoin de cet objet dès maintenant ?', favorsBuyWhen: true },
  { id: 'q2', text: 'Est-ce que j’ai déjà quelque chose chez moi qui peut faire l’affaire ?', favorsBuyWhen: false },
  { id: 'q3', text: 'Puis-je l’emprunter, le louer ou l’acheter d’occasion ?', favorsBuyWhen: false },
  { id: 'q4', text: 'Est-il simple, solide et facile à réparer ?', favorsBuyWhen: true },
  { id: 'q5', text: 'Sais-je exactement où je vais le ranger chez moi ?', favorsBuyWhen: true },
] as const;

const fmtEuro = (val: number, decimals = 0) =>
  val.toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

function todayIsoDate(): string {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function getWarrantyStatus(purchaseDate: string, warrantyYears: number): {
  underWarranty: boolean;
  label: string;
} {
  if (!purchaseDate) {
    return { underWarranty: false, label: 'Date d’achat non précisée' };
  }
  const start = new Date(`${purchaseDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) {
    return { underWarranty: false, label: 'Date d’achat invalide' };
  }
  const end = new Date(start);
  end.setFullYear(end.getFullYear() + Math.max(0, warrantyYears));
  const now = new Date();
  const formattedEnd = end.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  if (end >= now) {
    return { underWarranty: true, label: `Sous garantie jusqu’au ${formattedEnd}` };
  }
  return { underWarranty: false, label: `Garantie terminée depuis le ${formattedEnd}` };
}

function needsMaintenanceReminder(lastDate: string): { needs: boolean; label: string } {
  if (!lastDate) {
    return { needs: true, label: 'Aucun entretien encore noté' };
  }
  const d = new Date(`${lastDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) {
    return { needs: true, label: 'Date d’entretien à vérifier' };
  }
  const diffDays = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
  const formatted = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  if (diffDays > 180) {
    return { needs: true, label: `Dernier entretien le ${formatted} (plus de 6 mois)` };
  }
  return { needs: false, label: `Dernier entretien le ${formatted}` };
}

export function ModuleCarnet({ state, updateState, onNotify }: Props) {
  const [subTab, setSubTab] = useState<CarnetSubTab>('appareils');

  // Formulaire Carnet appareils
  const [appName, setAppName] = useState('');
  const [appRoom, setAppRoom] = useState(ROOMS[0]);
  const [appPurchaseDate, setAppPurchaseDate] = useState(todayIsoDate());
  const [appWarrantyYears, setAppWarrantyYears] = useState(2);
  const [appNotes, setAppNotes] = useState('');
  const [appLastMaint, setAppLastMaint] = useState(todayIsoDate());

  // Formulaire Abonnements
  const [subName, setSubName] = useState('');
  const [subCategory, setSubCategory] = useState(SUB_CATEGORIES[0]);
  const [subMonthly, setSubMonthly] = useState('');
  const [subUtility, setSubUtility] = useState<SubscriptionUtility>('indispensable');

  // Test achats + Boîte 48 h
  const [wishName, setWishName] = useState('');
  const [wishPrice, setWishPrice] = useState('');
  const [answers, setAnswers] = useState<Record<string, boolean | null>>({
    q1: null,
    q2: null,
    q3: null,
    q4: null,
    q5: null,
  });
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  // Handlers Appareils
  const handleAddAppliance = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = appName.trim();
    if (!trimmed) return;
    const record: ApplianceRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      room: appRoom,
      purchaseDate: appPurchaseDate,
      warrantyYears: Math.max(0, appWarrantyYears),
      notes: appNotes.trim(),
      lastMaintenanceDate: appLastMaint,
    };
    updateState((prev) => ({ ...prev, appliances: [record, ...prev.appliances] }));
    setAppName('');
    setAppNotes('');
    onNotify(`« ${trimmed} » ajouté au carnet d’entretien.`);
  };

  const handleMaintenanceToday = (id: string, name: string) => {
    const today = todayIsoDate();
    updateState((prev) => ({
      ...prev,
      appliances: prev.appliances.map((a) => (a.id === id ? { ...a, lastMaintenanceDate: today } : a)),
    }));
    onNotify(`Entretien noté à la date d’aujourd’hui pour ${name}.`);
  };

  const handleDeleteAppliance = (id: string) => {
    updateState((prev) => ({
      ...prev,
      appliances: prev.appliances.filter((a) => a.id !== id),
    }));
  };

  // Handlers Abonnements
  const handleAddSubscription = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = subName.trim();
    const price = parseFloat(subMonthly.replace(',', '.'));
    if (!trimmed || Number.isNaN(price) || price < 0) return;
    const record: SubscriptionRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      category: subCategory,
      monthlyCost: price,
      utility: subUtility,
    };
    updateState((prev) => ({ ...prev, subscriptions: [record, ...prev.subscriptions] }));
    setSubName('');
    setSubMonthly('');
    onNotify(`Abonnement « ${trimmed} » ajouté.`);
  };

  const handleUpdateSubUtility = (id: string, utility: SubscriptionUtility) => {
    updateState((prev) => ({
      ...prev,
      subscriptions: prev.subscriptions.map((s) => (s.id === id ? { ...s, utility } : s)),
    }));
  };

  const handleDeleteSubscription = (id: string) => {
    updateState((prev) => ({
      ...prev,
      subscriptions: prev.subscriptions.filter((s) => s.id !== id),
    }));
  };

  const subTotals = useMemo(() => {
    const monthly = state.subscriptions.reduce((sum, s) => sum + s.monthlyCost, 0);
    const annual = monthly * 12;
    const cancelMonthly = state.subscriptions
      .filter((s) => s.utility === 'resilier')
      .reduce((sum, s) => sum + s.monthlyCost, 0);
    const reduceMonthly = state.subscriptions
      .filter((s) => s.utility === 'reduire')
      .reduce((sum, s) => sum + s.monthlyCost, 0);

    return {
      monthly,
      annual,
      save1y: cancelMonthly * 12,
      save5y: cancelMonthly * 60,
      reduceAnnual: reduceMonthly * 12,
    };
  }, [state.subscriptions]);

  // Analyse Test Achats
  const purchaseAdvice = useMemo(() => {
    const answered = PURCHASE_QUESTIONS.filter((q) => answers[q.id] !== null);
    if (answered.length === 0) return null;

    let greenScore = 0;
    for (const q of answered) {
      if (answers[q.id] === q.favorsBuyWhen) {
        greenScore += 1;
      }
    }

    if (answered.length < 5) {
      return {
        tone: 'neutral' as const,
        title: `Répondez aux ${5 - answered.length} question(s) restante(s) pour un conseil complet`,
        detail: 'Prendre 30 secondes pour ces 5 questions évite la plupart des achats regrettés.',
      };
    }

    if (greenScore >= 4) {
      return {
        tone: 'ok' as const,
        title: 'Cet achat semble vraiment utile et réfléchi',
        detail:
          'Si le besoin est là et que l’objet est durable, vérifiez simplement si une version d’occasion ou réparable existe, ou laissez reposer 48 h pour confirmer.',
      };
    }
    if (greenScore >= 2) {
      return {
        tone: 'warn' as const,
        title: 'Un peu d’attente vous aidera à y voir clair',
        detail:
          'Plusieurs pistes (emprunt, occasion, alternative déjà chez vous) méritent d’être vérifiées. Mettez cette envie en pause 48 heures ci-dessous.',
      };
    }
    return {
      tone: 'alert' as const,
      title: 'Vous pouvez probablement vous en passer sereinement',
      detail:
        'Rien ne presse : placez l’idée dans la boîte 48 heures. Souvent, après deux jours, l’envie disparaît d’elle-même et l’argent reste sur votre compte.',
    };
  }, [answers]);

  const handlePutIn48hBox = () => {
    const trimmed = wishName.trim();
    const price = parseFloat(wishPrice.replace(',', '.')) || 0;
    if (!trimmed) {
      onNotify('Indiquez d’abord le nom de l’objet envisagé.');
      return;
    }
    updateState((prev) => ({
      ...prev,
      wishlist48h: [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: trimmed,
          price: Math.max(0, price),
          createdAt: new Date().toISOString(),
          status: 'waiting',
        },
        ...prev.wishlist48h,
      ],
    }));
    setWishName('');
    setWishPrice('');
    setAnswers({ q1: null, q2: null, q3: null, q4: null, q5: null });
    onNotify(`« ${trimmed} » mis en pause pour 48 heures.`);
  };

  const handleWishStatus = (id: string, status: 'skipped' | 'bought') => {
    updateState((prev) => ({
      ...prev,
      wishlist48h: prev.wishlist48h.map((w) => (w.id === id ? { ...w, status } : w)),
    }));
    if (status === 'skipped') {
      onNotify('Bravo : achat évité et économie ajoutée à votre total.');
    }
  };

  const handleDeleteWish = (id: string) => {
    updateState((prev) => ({
      ...prev,
      wishlist48h: prev.wishlist48h.filter((w) => w.id !== id),
    }));
  };

  const savedBySkipping = useMemo(
    () => state.wishlist48h.filter((w) => w.status === 'skipped').reduce((sum, w) => sum + w.price, 0),
    [state.wishlist48h],
  );

  const formatCountdown = (createdAtIso: string) => {
    const elapsedMs = nowTick - new Date(createdAtIso).getTime();
    const remainingMs = 48 * 60 * 60 * 1000 - elapsedMs;
    if (remainingMs <= 0) {
      return { ready: true, text: 'Les 48 heures sont écoulées — qu’en pensez-vous ?' };
    }
    const totalMinutes = Math.ceil(remainingMs / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    return {
      ready: false,
      text: `Encore ${hours} h ${mins.toString().padStart(2, '0')} min de réflexion calme`,
    };
  };

  return (
    <div className="space-y-6">
      {/* Sous-navigation Carnet */}
      <div
        role="tablist"
        aria-label="Sections du carnet"
        className="grid grid-cols-3 gap-1 sm:gap-2 p-1 sm:p-1.5 rounded-2xl border"
        style={{ backgroundColor: 'var(--mj-surface-soft)', borderColor: 'var(--mj-border)' }}
      >
        {(
          [
            { id: 'appareils', label: 'Appareils', Icon: BookOpen },
            { id: 'abonnements', label: 'Abonnements', Icon: CreditCard },
            { id: 'achats', label: 'Achats 48 h', Icon: ShoppingBag },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(id)}
              className="min-h-[52px] min-w-0 rounded-xl font-semibold text-xs sm:text-base flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-colors cursor-pointer px-0.5 text-center break-words"
              style={
                active
                  ? { backgroundColor: 'var(--mj-accent)', color: 'var(--mj-on-accent)' }
                  : { backgroundColor: 'transparent', color: 'var(--mj-text)' }
              }
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 max-w-full">{label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. CARNET D'ENTRETIEN */}
      {subTab === 'appareils' && (
        <div className="space-y-6">
          <article aria-labelledby="carnet-app-heading" className="mj-card p-5 sm:p-6 space-y-5">
            <div className="space-y-1">
              <h2 id="carnet-app-heading" className="text-xl font-bold">
                Carnet d’entretien de mes appareils
              </h2>
              <p style={{ color: 'var(--mj-text-muted)' }}>
                Gardez sous la main vos garanties légales (2 ans par défaut), références de filtres et rappels
                d’entretien tous les 6 mois.
              </p>
            </div>

            <form onSubmit={handleAddAppliance} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="app-name" className="block text-sm font-semibold">
                    Nom de l’appareil
                  </label>
                  <input
                    id="app-name"
                    type="text"
                    required
                    placeholder="Ex. Lave-linge, Cafetière, Aspirateur"
                    value={appName}
                    onChange={(e) => setAppName(e.target.value)}
                    className="mj-input"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="app-room" className="block text-sm font-semibold">
                    Pièce
                  </label>
                  <select
                    id="app-room"
                    value={appRoom}
                    onChange={(e) => setAppRoom(e.target.value)}
                    className="mj-input"
                  >
                    {ROOMS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="app-purchase" className="block text-sm font-semibold">
                    Date d’achat
                  </label>
                  <input
                    id="app-purchase"
                    type="date"
                    value={appPurchaseDate}
                    onChange={(e) => setAppPurchaseDate(e.target.value)}
                    className="mj-input tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="app-warranty" className="block text-sm font-semibold">
                    Durée de garantie (ans — 2 ans légal)
                  </label>
                  <NumberField
                    id="app-warranty"
                    value={appWarrantyYears}
                    min={0}
              max={20}
              onValue={(v) => setAppWarrantyYears(v)}
                    className="mj-input tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="app-last-maint" className="block text-sm font-semibold">
                    Date du dernier entretien
                  </label>
                  <input
                    id="app-last-maint"
                    type="date"
                    value={appLastMaint}
                    onChange={(e) => setAppLastMaint(e.target.value)}
                    className="mj-input tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="app-notes" className="block text-sm font-semibold">
                    Note libre (réf. filtre, sac, détartrage…)
                  </label>
                  <input
                    id="app-notes"
                    type="text"
                    placeholder="Ex. Sac type G, nettoyer filtre tous les 6 mois"
                    value={appNotes}
                    onChange={(e) => setAppNotes(e.target.value)}
                    className="mj-input"
                  />
                </div>
              </div>

              <button type="submit" className="mj-btn-primary w-full sm:w-auto">
                <Plus className="w-5 h-5" aria-hidden="true" />
                Enregistrer cet appareil
              </button>
            </form>
          </article>

          {/* Liste des appareils */}
          <section aria-label="Liste de mes appareils enregistrés" className="space-y-3">
            {state.appliances.length === 0 ? (
              <div className="mj-card p-6 text-center space-y-2">
                <p className="font-semibold">Votre carnet d’entretien est vide pour l’instant.</p>
                <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                  Commencez par ajouter votre lave-linge, votre réfrigérateur ou votre aspirateur ci-dessus. Tout reste
                  enregistré sur votre appareil.
                </p>
              </div>
            ) : (
              state.appliances.map((item) => {
                const warranty = getWarrantyStatus(item.purchaseDate, item.warrantyYears);
                const maint = needsMaintenanceReminder(item.lastMaintenanceDate);
                return (
                  <article key={item.id} className="mj-card p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-sm font-medium" style={{ color: 'var(--mj-text-muted)' }}>
                          {item.room} · {warranty.label}
                        </p>
                        <h3 className="text-lg font-bold">{item.name}</h3>
                        {item.notes && <p className="text-sm">{item.notes}</p>}
                        <p
                          className="text-sm font-semibold pt-1"
                          style={{ color: maint.needs ? 'var(--mj-warn-text)' : 'var(--mj-ok-text)' }}
                        >
                          {maint.needs ? `Rappel d’entretien : ${maint.label}` : maint.label}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMaintenanceToday(item.id, item.name)}
                          className="mj-btn-primary flex-1 sm:flex-none"
                        >
                          <Check className="w-4 h-4" aria-hidden="true" />
                          Fait aujourd’hui
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAppliance(item.id)}
                          aria-label={`Supprimer ${item.name}`}
                          className="mj-btn-secondary !w-[48px] !min-w-[48px] shrink-0 !p-0"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </section>
        </div>
      )}

      {/* 2. AUDIT DES ABONNEMENTS */}
      {subTab === 'abonnements' && (
        <div className="space-y-6">
          <article aria-labelledby="abo-heading" className="mj-card p-5 sm:p-6 space-y-5">
            <div className="space-y-1">
              <h2 id="abo-heading" className="text-xl font-bold">
                Audit de mes abonnements et prélèvements mensuels
              </h2>
              <p style={{ color: 'var(--mj-text-muted)' }}>
                Additionner les petits prélèvements mensuels permet de repérer vite ce qui ne sert plus vraiment.
              </p>
            </div>

            {/* Synthèse */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="mj-surface-soft p-4">
                <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                  Total actuel
                </p>
                <p className="text-2xl font-bold tabular-nums mt-1">{fmtEuro(subTotals.monthly, 2)} € / mois</p>
                <p className="text-sm tabular-nums" style={{ color: 'var(--mj-text-muted)' }}>
                  soit {fmtEuro(subTotals.annual)} € / an
                </p>
              </div>
              <div className="mj-surface-soft p-4">
                <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                  Économie sur 1 an (« À résilier »)
                </p>
                <p className="text-2xl font-bold tabular-nums mt-1" style={{ color: 'var(--mj-ok-text)' }}>
                  {fmtEuro(subTotals.save1y)} € / an
                </p>
              </div>
              <div className="mj-surface-soft p-4">
                <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                  Économie cumulée sur 5 ans
                </p>
                <p className="text-2xl font-bold tabular-nums mt-1" style={{ color: 'var(--mj-accent-text)' }}>
                  {fmtEuro(subTotals.save5y)} €
                </p>
                {subTotals.reduceAnnual > 0 && (
                  <p className="text-xs mt-0.5" style={{ color: 'var(--mj-text-muted)' }}>
                    + {fmtEuro(subTotals.reduceAnnual)} €/an marqués « À réduire »
                  </p>
                )}
              </div>
            </div>

            <form onSubmit={handleAddSubscription} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label htmlFor="sub-name" className="block text-sm font-semibold">
                  Nom du prélèvement
                </label>
                <input
                  id="sub-name"
                  type="text"
                  required
                  placeholder="Ex. Forfait mobile, Presse"
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  className="mj-input"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="sub-cat" className="block text-sm font-semibold">
                  Catégorie
                </label>
                <select
                  id="sub-cat"
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                  className="mj-input"
                >
                  {SUB_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="sub-price" className="block text-sm font-semibold">
                  Montant mensuel (€)
                </label>
                <input
                  id="sub-price"
                  type="text"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  required
                  placeholder="Ex. 12,99"
                  value={subMonthly}
                  onChange={(e) => setSubMonthly(e.target.value)}
                  className="mj-input tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="sub-utility" className="block text-sm font-semibold">
                  Utilité
                </label>
                <select
                  id="sub-utility"
                  value={subUtility}
                  onChange={(e) => setSubUtility(e.target.value as SubscriptionUtility)}
                  className="mj-input"
                >
                  <option value="indispensable">Indispensable</option>
                  <option value="reduire">À réduire</option>
                  <option value="resilier">À résilier</option>
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <button type="submit" className="mj-btn-primary w-full sm:w-auto">
                  <Plus className="w-5 h-5" aria-hidden="true" />
                  Ajouter ce prélèvement
                </button>
              </div>
            </form>
          </article>

          <section aria-label="Liste de mes abonnements" className="space-y-3">
            {state.subscriptions.length === 0 ? (
              <div className="mj-card p-6 text-center space-y-2">
                <p className="font-semibold">Aucun abonnement noté pour le moment.</p>
                <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                  Parcourez votre dernier relevé bancaire et ajoutez vos prélèvements récurrents ci-dessus.
                </p>
              </div>
            ) : (
              state.subscriptions.map((sub) => (
                <div
                  key={sub.id}
                  className="mj-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                      {sub.category} · {fmtEuro(sub.monthlyCost * 12)} €/an
                    </p>
                    <p className="font-bold text-lg">{sub.name}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-lg tabular-nums mr-2">{fmtEuro(sub.monthlyCost, 2)} €/mois</span>
                    <select
                      aria-label={`Utilité de ${sub.name}`}
                      value={sub.utility}
                      onChange={(e) => handleUpdateSubUtility(sub.id, e.target.value as SubscriptionUtility)}
                      className="mj-input !w-auto"
                    >
                      <option value="indispensable">Indispensable</option>
                      <option value="reduire">À réduire</option>
                      <option value="resilier">À résilier</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeleteSubscription(sub.id)}
                      aria-label={`Supprimer ${sub.name}`}
                      className="mj-btn-secondary !w-[48px] !min-w-[48px] shrink-0 !p-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {/* 3. TEST ACHATS + BOÎTE 48 H */}
      {subTab === 'achats' && (
        <div className="space-y-6">
          <article aria-labelledby="test-achat-heading" className="mj-card p-5 sm:p-6 space-y-5">
            <div className="space-y-1">
              <h2 id="test-achat-heading" className="text-xl font-bold">
                Test « Ai-je vraiment besoin de cet achat ? »
              </h2>
              <p style={{ color: 'var(--mj-text-muted)' }}>
                5 questions simples, sans culpabiliser, pour distinguer un vrai besoin d’une envie passagère.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="wish-name" className="block text-sm font-semibold">
                  Objet que vous envisagez d’acheter
                </label>
                <input
                  id="wish-name"
                  type="text"
                  placeholder="Ex. Robot de cuisine, manteau, perceuse"
                  value={wishName}
                  onChange={(e) => setWishName(e.target.value)}
                  className="mj-input"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="wish-price" className="block text-sm font-semibold">
                  Prix estimé (€)
                </label>
                <input
                  id="wish-price"
                  type="text"
                  inputMode="decimal"
                  min="0"
                  placeholder="Ex. 75"
                  value={wishPrice}
                  onChange={(e) => setWishPrice(e.target.value)}
                  className="mj-input tabular-nums"
                />
              </div>
            </div>

            <ol className="space-y-3">
              {PURCHASE_QUESTIONS.map((q, idx) => (
                <li
                  key={q.id}
                  className="mj-surface-soft p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <span className="font-medium">
                    {idx + 1}. {q.text}
                  </span>
                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    <button
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: true }))}
                      aria-pressed={answers[q.id] === true}
                      className="min-h-[48px] min-w-[72px] px-4 rounded-xl font-semibold border cursor-pointer"
                      style={
                        answers[q.id] === true
                          ? { backgroundColor: 'var(--mj-accent)', color: 'var(--mj-on-accent)', borderColor: 'transparent' }
                          : { backgroundColor: 'var(--mj-surface)', color: 'var(--mj-text)', borderColor: 'var(--mj-border-strong)' }
                      }
                    >
                      Oui
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: false }))}
                      aria-pressed={answers[q.id] === false}
                      className="min-h-[48px] min-w-[72px] px-4 rounded-xl font-semibold border cursor-pointer"
                      style={
                        answers[q.id] === false
                          ? { backgroundColor: 'var(--mj-accent)', color: 'var(--mj-on-accent)', borderColor: 'transparent' }
                          : { backgroundColor: 'var(--mj-surface)', color: 'var(--mj-text)', borderColor: 'var(--mj-border-strong)' }
                      }
                    >
                      Non
                    </button>
                  </div>
                </li>
              ))}
            </ol>

            {purchaseAdvice && (
              <div
                className="p-4 rounded-xl border space-y-1"
                style={
                  purchaseAdvice.tone === 'ok'
                    ? { backgroundColor: 'var(--mj-ok-bg)', borderColor: 'var(--mj-ok-border)', color: 'var(--mj-ok-text)' }
                    : purchaseAdvice.tone === 'warn'
                      ? { backgroundColor: 'var(--mj-warn-bg)', borderColor: 'var(--mj-warn-border)', color: 'var(--mj-warn-text)' }
                      : purchaseAdvice.tone === 'alert'
                        ? { backgroundColor: 'var(--mj-alert-bg)', borderColor: 'var(--mj-alert-border)', color: 'var(--mj-alert-text)' }
                        : { backgroundColor: 'var(--mj-surface-soft)', borderColor: 'var(--mj-border)', color: 'var(--mj-text)' }
                }
              >
                <p className="font-bold">{purchaseAdvice.title}</p>
                <p className="text-sm">{purchaseAdvice.detail}</p>
              </div>
            )}

            <button type="button" onClick={handlePutIn48hBox} className="mj-btn-primary w-full sm:w-auto">
              <Clock className="w-5 h-5" aria-hidden="true" />
              Mettre en attente 48 heures
            </button>
          </article>

          {/* Boîte de réflexion 48 h */}
          <article aria-labelledby="box48-heading" className="mj-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h2 id="box48-heading" className="text-xl font-bold flex items-center gap-2">
                  <Sparkles className="w-5 h-5 shrink-0" style={{ color: 'var(--mj-accent-text)' }} aria-hidden="true" />
                  Ma boîte de réflexion 48 heures
                </h2>
                <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                  Laisser reposer une envie deux jours suffit souvent à éviter une dépense inutile.
                </p>
              </div>
              <div
                className="p-3 rounded-xl border text-right shrink-0"
                style={{
                  backgroundColor: 'var(--mj-ok-bg)',
                  borderColor: 'var(--mj-ok-border)',
                  color: 'var(--mj-ok-text)',
                }}
              >
                <p className="text-xs font-medium">Économisé sur achats évités</p>
                <p className="text-xl font-bold tabular-nums">{fmtEuro(savedBySkipping)} €</p>
              </div>
            </div>

            {state.wishlist48h.length === 0 ? (
              <p className="text-sm mj-surface-soft p-4" style={{ color: 'var(--mj-text-muted)' }}>
                Votre boîte de réflexion est vide. Quand une envie d’achat se présente, placez-la ici pour 48 heures.
              </p>
            ) : (
              <ul className="space-y-3">
                {state.wishlist48h.map((item) => {
                  const countdown = formatCountdown(item.createdAt);
                  return (
                    <li
                      key={item.id}
                      className="mj-surface-soft p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <p className="font-bold text-lg">
                          {item.name}{' '}
                          <span className="tabular-nums font-semibold" style={{ color: 'var(--mj-accent-text)' }}>
                            · {fmtEuro(item.price)} €
                          </span>
                        </p>
                        {item.status === 'waiting' && (
                          <p className="text-sm tabular-nums" style={{ color: 'var(--mj-text-muted)' }}>
                            {countdown.text}
                          </p>
                        )}
                        {item.status === 'skipped' && (
                          <p className="text-sm font-semibold" style={{ color: 'var(--mj-ok-text)' }}>
                            Achat abandonné — {fmtEuro(item.price)} € économisés
                          </p>
                        )}
                        {item.status === 'bought' && (
                          <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                            Achat confirmé après réflexion
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {item.status === 'waiting' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleWishStatus(item.id, 'skipped')}
                              className="mj-btn-primary"
                            >
                              Je n’achète pas
                            </button>
                            <button
                              type="button"
                              onClick={() => handleWishStatus(item.id, 'bought')}
                              className="mj-btn-secondary"
                            >
                              J’achète
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteWish(item.id)}
                          aria-label={`Supprimer ${item.name}`}
                          className="mj-btn-secondary !w-[48px] !min-w-[48px] shrink-0 !p-0"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </article>
        </div>
      )}
    </div>
  );
}
