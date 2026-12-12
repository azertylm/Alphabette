import { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  CalendarClock,
  Check,
  Copy,
  Package,
  Percent,
  Printer,
  Smartphone,
  Trash2,
} from 'lucide-react';
import type { PrintDocument, SavedSimulation } from '../types';
import { copyTextToClipboard, formatEuros, todayISO } from '../utils/storage';

interface ContratsModuleProps {
  simulations: SavedSimulation[];
  onSaveSimulation: (sim: Omit<SavedSimulation, 'id'>) => void;
  onDeleteSimulation: (id: string) => void;
  onPrint: (doc: PrintDocument) => void;
  onNotify: (message: string) => void;
}

type ConsumablePresetId = 'imprimante' | 'cafe' | 'rasoir' | 'libre';

interface ConsumablePreset {
  id: ConsumablePresetId;
  label: string;
  nameA: string;
  machineA: number;
  monthlyA: number;
  nameB: string;
  machineB: number;
  monthlyB: number;
}

const CONSUMABLE_PRESETS: ConsumablePreset[] = [
  {
    id: 'imprimante',
    label: 'Imprimante bon marché vs réservoir',
    nameA: 'Imprimante à cartouches',
    machineA: 59,
    monthlyA: 14,
    nameB: 'Imprimante à réservoirs d’encre',
    machineB: 219,
    monthlyB: 2.5,
  },
  {
    id: 'cafe',
    label: 'Cafetière à dosettes vs filtre/grain',
    nameA: 'Machine à dosettes',
    machineA: 49,
    monthlyA: 28,
    nameB: 'Cafetière filtre ou grain',
    machineB: 160,
    monthlyB: 10,
  },
  {
    id: 'rasoir',
    label: 'Rasoir à lames jetables vs classique',
    nameA: 'Rasoir multi-lames jetables',
    machineA: 9,
    monthlyA: 11,
    nameB: 'Rasoir de sûreté classique',
    machineB: 35,
    monthlyB: 1.5,
  },
  {
    id: 'libre',
    label: 'Saisie libre',
    nameA: 'Appareil d’appel + recharges',
    machineA: 50,
    monthlyA: 15,
    nameB: 'Appareil durable + consommables libres',
    machineB: 150,
    monthlyB: 4,
  },
];

/** Jours fériés de France métropolitaine (Pâques : calcul grégorien). */
function isPublicHoliday(d: Date): boolean {
  const y = d.getFullYear();
  const fixed = ['1-1', '5-1', '5-8', '7-14', '8-15', '11-1', '11-11', '12-25'];
  if (fixed.includes(`${d.getMonth() + 1}-${d.getDate()}`)) return true;
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  // Lundi de Pâques, Ascension, lundi de Pentecôte
  return [1, 39, 50].some((n) => {
    const e = new Date(y, month - 1, day + n);
    return e.getMonth() === d.getMonth() && e.getDate() === d.getDate();
  });
}

function computeRetractionDeadline(startDateStr: string): {
  deadlineDate: Date;
  rolledFromWeekend: boolean;
  daysLeft: number;
} | null {
  if (!startDateStr) return null;
  const parts = startDateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;

  const start = new Date(parts[0], parts[1] - 1, parts[2]);
  const deadline = new Date(start);
  deadline.setDate(deadline.getDate() + 14);

  let rolledFromWeekend = false;
  // Article L.221-19 : un délai qui finit un samedi, un dimanche ou un jour férié court jusqu'au jour ouvrable suivant
  while (deadline.getDay() === 0 || deadline.getDay() === 6 || isPublicHoliday(deadline)) {
    deadline.setDate(deadline.getDate() + 1);
    rolledFromWeekend = true;
  }

  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = deadline.getTime() - todayMidnight.getTime();
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  return { deadlineDate: deadline, rolledFromWeekend, daysLeft };
}

export default function ContratsModule({
  simulations,
  onSaveSimulation,
  onDeleteSimulation,
  onPrint,
  onNotify,
}: ContratsModuleProps) {
  // 1. Téléphone à 1 € vs Achat libre (24 mois)
  const [phoneSubUpfront, setPhoneSubUpfront] = useState('1');
  const [phoneSubMonthly, setPhoneSubMonthly] = useState('44.99');
  const [phoneSubSetup, setPhoneSubSetup] = useState('10');

  const [phoneFreeUpfront, setPhoneFreeUpfront] = useState('349');
  const [phoneFreeMonthly, setPhoneFreeMonthly] = useState('11.99');

  // 2. Consommables captifs (3 ans = 36 mois)
  const [presetId, setPresetId] = useState<ConsumablePresetId>('imprimante');
  const [nameA, setNameA] = useState(CONSUMABLE_PRESETS[0].nameA);
  const [machineA, setMachineA] = useState(String(CONSUMABLE_PRESETS[0].machineA));
  const [monthlyA, setMonthlyA] = useState(String(CONSUMABLE_PRESETS[0].monthlyA));
  const [nameB, setNameB] = useState(CONSUMABLE_PRESETS[0].nameB);
  const [machineB, setMachineB] = useState(String(CONSUMABLE_PRESETS[0].machineB));
  const [monthlyB, setMonthlyB] = useState(String(CONSUMABLE_PRESETS[0].monthlyB));

  // 3. Faux prix barrés & livraison gratuite
  const [struckPrice, setStruckPrice] = useState('129');
  const [promoPrice, setPromoPrice] = useState('89');
  const [claimedDiscount, setClaimedDiscount] = useState('40');

  const [cartAmount, setCartAmount] = useState('34');
  const [freeThreshold, setFreeThreshold] = useState('50');
  const [shippingFee, setShippingFee] = useState('4.90');
  const [extraItemPrice, setExtraItemPrice] = useState('18');

  // 4. Chronomètre de rétractation 14 jours
  const [retractContext, setRetractContext] = useState<'distance' | 'demarchage'>('distance');
  const [retractDate, setRetractDate] = useState(() => todayISO());
  const [sellerName, setSellerName] = useState('');
  const [orderRef, setOrderRef] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const phoneComparison = useMemo(() => {
    const aUp = Math.max(0, Number(phoneSubUpfront) || 0);
    const aMo = Math.max(0, Number(phoneSubMonthly) || 0);
    const aSet = Math.max(0, Number(phoneSubSetup) || 0);
    const totalA = aUp + aMo * 24 + aSet;

    const bUp = Math.max(0, Number(phoneFreeUpfront) || 0);
    const bMo = Math.max(0, Number(phoneFreeMonthly) || 0);
    const totalB = bUp + bMo * 24;

    const diff = Math.abs(totalA - totalB);
    const winner = totalB < totalA ? 'B' : totalA < totalB ? 'A' : 'egal';
    return { totalA, totalB, diff, winner };
  }, [phoneSubUpfront, phoneSubMonthly, phoneSubSetup, phoneFreeUpfront, phoneFreeMonthly]);

  const consumableComparison = useMemo(() => {
    const mA = Math.max(0, Number(machineA) || 0);
    const rA = Math.max(0, Number(monthlyA) || 0);
    const totalA = mA + rA * 36;

    const mB = Math.max(0, Number(machineB) || 0);
    const rB = Math.max(0, Number(monthlyB) || 0);
    const totalB = mB + rB * 36;

    const diff = Math.abs(totalA - totalB);
    const winner = totalB < totalA ? 'B' : totalA < totalB ? 'A' : 'egal';

    let breakEvenMonths: number | null = null;
    if (mB > mA && rA > rB) {
      breakEvenMonths = Math.ceil((mB - mA) / (rA - rB));
    } else if (mA > mB && rB > rA) {
      breakEvenMonths = Math.ceil((mA - mB) / (rB - rA));
    }

    return { totalA, totalB, diff, winner, breakEvenMonths };
  }, [machineA, monthlyA, machineB, monthlyB]);

  const promoCheck = useMemo(() => {
    const struck = Math.max(0, Number(struckPrice) || 0);
    const promo = Math.max(0, Number(promoPrice) || 0);
    const claimed = Math.max(0, Number(claimedDiscount) || 0);
    const savings = Math.max(0, struck - promo);
    const realPercent = struck > 0 ? ((struck - promo) / struck) * 100 : 0;
    const mismatch = claimed > 0 && Math.abs(realPercent - claimed) >= 2;
    return { struck, promo, savings, realPercent, claimed, mismatch };
  }, [struckPrice, promoPrice, claimedDiscount]);

  const shippingCheck = useMemo(() => {
    const cart = Math.max(0, Number(cartAmount) || 0);
    const threshold = Math.max(0, Number(freeThreshold) || 0);
    const fee = Math.max(0, Number(shippingFee) || 0);
    const extra = Math.max(0, Number(extraItemPrice) || 0);

    const missing = Math.max(0, threshold - cart);
    const totalPayShipping = cart + (cart >= threshold ? 0 : fee);
    const totalWithExtra = cart + extra + (cart + extra >= threshold ? 0 : fee);
    const overpay = totalWithExtra - totalPayShipping;
    return { missing, totalPayShipping, totalWithExtra, overpay };
  }, [cartAmount, freeThreshold, shippingFee, extraItemPrice]);

  const retractionInfo = useMemo(() => computeRetractionDeadline(retractDate), [retractDate]);

  const retractionLetter = useMemo(() => {
    const today = new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
    const dateLabel = retractDate
      ? new Intl.DateTimeFormat('fr-FR', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }).format(new Date(`${retractDate}T12:00:00`))
      : '[date]';
    const seller = sellerName.trim() || '[Nom du vendeur ou du professionnel]';
    const ref = orderRef.trim() || '[Numéro de commande ou de contrat]';
    const contextText =
      retractContext === 'distance'
        ? `reçu(e) le ${dateLabel} (achat à distance)`
        : `signé(e) le ${dateLabel} (démarchage hors établissement)`;

    return `Le ${today}

À l'attention du service client de : ${seller}

Objet : Exercice de mon droit légal de rétractation (article L.221-18 du Code de la consommation)
Référence : ${ref}

Madame, Monsieur,

Par la présente, je vous notifie ma décision d'exercer mon droit légal de rétractation concernant la commande ou le contrat référencé(e) ci-dessus, ${contextText}.

Conformément aux articles L.221-18 et L.221-24 du Code de la consommation, je vous demande l'annulation de cet engagement ainsi que le remboursement intégral des sommes versées dans un délai maximal de 14 jours.

Je vous remercie de m'accuser réception de cette demande par écrit et, le cas échéant, de me préciser les modalités de retour.

Veuillez agréer, Madame, Monsieur, mes salutations distinguées.

[Votre prénom, nom et adresse postale]`;
  }, [retractContext, retractDate, sellerName, orderRef]);

  const selectPreset = (preset: ConsumablePreset) => {
    setPresetId(preset.id);
    setNameA(preset.nameA);
    setMachineA(String(preset.machineA));
    setMonthlyA(String(preset.monthlyA));
    setNameB(preset.nameB);
    setMachineB(String(preset.machineB));
    setMonthlyB(String(preset.monthlyB));
  };

  const handleCopy = async (text: string, key: string, message: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      onNotify(message);
      window.setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 2200);
    }
  };

  const handleSavePhoneSim = () => {
    const winnerLabel =
      phoneComparison.winner === 'B'
        ? 'Achat libre + petit forfait gagnant'
        : phoneComparison.winner === 'A'
          ? 'Offre avec forfait engagé gagnante'
          : 'Coût identique';
    onSaveSimulation({
      date: todayISO(),
      title: 'Comparaison téléphone sur 24 mois',
      summary: `Offre engagée : ${formatEuros(phoneComparison.totalA)} · Achat libre : ${formatEuros(phoneComparison.totalB)} (${winnerLabel})`,
      savings: Math.round(phoneComparison.diff),
    });
    onNotify('Simulation enregistrée sur votre appareil.');
  };

  const handleSaveConsumableSim = () => {
    onSaveSimulation({
      date: todayISO(),
      title: `${nameA} vs ${nameB} (3 ans)`,
      summary: `${nameA} : ${formatEuros(consumableComparison.totalA)} · ${nameB} : ${formatEuros(consumableComparison.totalB)}`,
      savings: Math.round(consumableComparison.diff),
    });
    onNotify('Simulation enregistrée sur votre appareil.');
  };

  return (
    <div className="space-y-8">
      {/* 1. Téléphone à 1 € vs Achat libre */}
      <section aria-labelledby="titre-tel-1euro" className="sp-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--sp-accent-soft)', color: 'var(--sp-accent-text)' }}
            aria-hidden="true"
          >
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <h2 id="titre-tel-1euro" className="text-xl sm:text-2xl font-bold leading-snug">
              « Téléphone à 1 € » ou achat libre + petit forfait ?
            </h2>
            <p className="mt-1 text-base" style={{ color: 'var(--sp-text-muted)' }}>
              Comparez le vrai coût total sur 24 mois : le prix du téléphone est souvent caché dans la mensualité du forfait.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="sp-surface-muted p-4 sm:p-5 space-y-3">
            <h3 className="font-bold text-base sm:text-lg">Option A · Forfait engagé 24 mois</h3>
            <div>
              <label htmlFor="tel-a-achat" className="block text-sm font-semibold mb-1">
                Prix du téléphone au départ (€)
              </label>
              <input
                id="tel-a-achat"
                type="number"
                min="0"
                step="1"
                value={phoneSubUpfront}
                onChange={(e) => setPhoneSubUpfront(e.target.value)}
                className="sp-input sp-tabular"
              />
            </div>
            <div>
              <label htmlFor="tel-a-mois" className="block text-sm font-semibold mb-1">
                Mensualité du forfait (€ / mois)
              </label>
              <input
                id="tel-a-mois"
                type="number"
                min="0"
                step="0.5"
                value={phoneSubMonthly}
                onChange={(e) => setPhoneSubMonthly(e.target.value)}
                className="sp-input sp-tabular"
              />
            </div>
            <div>
              <label htmlFor="tel-a-frais" className="block text-sm font-semibold mb-1">
                Frais de mise en service / carte SIM (€)
              </label>
              <input
                id="tel-a-frais"
                type="number"
                min="0"
                step="1"
                value={phoneSubSetup}
                onChange={(e) => setPhoneSubSetup(e.target.value)}
                className="sp-input sp-tabular"
              />
            </div>
            <p className="pt-2 border-t text-base sp-tabular" style={{ borderColor: 'var(--sp-border)' }}>
              Total sur 24 mois : <strong className="text-xl">{formatEuros(phoneComparison.totalA)}</strong>
            </p>
          </div>

          <div className="sp-surface-muted p-4 sm:p-5 space-y-3">
            <h3 className="font-bold text-base sm:text-lg">Option B · Achat libre + petit forfait</h3>
            <div>
              <label htmlFor="tel-b-achat" className="block text-sm font-semibold mb-1">
                Prix du téléphone nu ou reconditionné (€)
              </label>
              <input
                id="tel-b-achat"
                type="number"
                min="0"
                step="10"
                value={phoneFreeUpfront}
                onChange={(e) => setPhoneFreeUpfront(e.target.value)}
                className="sp-input sp-tabular"
              />
            </div>
            <div>
              <label htmlFor="tel-b-mois" className="block text-sm font-semibold mb-1">
                Forfait simple sans engagement (€ / mois)
              </label>
              <input
                id="tel-b-mois"
                type="number"
                min="0"
                step="0.5"
                value={phoneFreeMonthly}
                onChange={(e) => setPhoneFreeMonthly(e.target.value)}
                className="sp-input sp-tabular"
              />
            </div>
            <p className="text-sm" style={{ color: 'var(--sp-text-muted)' }}>
              Vous restez libre de changer d’opérateur à tout moment sans frais.
            </p>
            <p className="pt-2 border-t text-base sp-tabular" style={{ borderColor: 'var(--sp-border)' }}>
              Total sur 24 mois : <strong className="text-xl">{formatEuros(phoneComparison.totalB)}</strong>
            </p>
          </div>
        </div>

        <div
          className="mt-5 rounded-xl p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          style={{
            backgroundColor: 'var(--sp-safe-bg)',
            borderColor: 'var(--sp-safe-border)',
          }}
        >
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--sp-safe-text)' }}>
              Verdict sur 24 mois
            </p>
            <p className="text-lg font-bold sp-tabular mt-0.5">
              {phoneComparison.winner === 'B'
                ? `L’achat libre + petit forfait vous fait économiser ${formatEuros(phoneComparison.diff)}.`
                : phoneComparison.winner === 'A'
                  ? `L’offre engagée revient ${formatEuros(phoneComparison.diff)} moins cher sur 24 mois.`
                  : 'Les deux options reviennent exactement au même prix sur 24 mois.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSavePhoneSim}
            className="sp-btn-secondary shrink-0 text-sm"
          >
            <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
            Enregistrer
          </button>
        </div>
      </section>

      {/* 2. Consommables captifs sur 3 ans */}
      <section aria-labelledby="titre-consommables" className="sp-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--sp-accent-soft)', color: 'var(--sp-accent-text)' }}
            aria-hidden="true"
          >
            <Package className="h-5 w-5" />
          </div>
          <div>
            <h2 id="titre-consommables" className="text-xl sm:text-2xl font-bold leading-snug">
              Machine pas chère et consommables captifs (sur 3 ans)
            </h2>
            <p className="mt-1 text-base" style={{ color: 'var(--sp-text-muted)' }}>
              Un appareil vendu à prix d’appel coûte souvent bien plus cher une fois additionnées 3 années de cartouches, dosettes ou lames.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {CONSUMABLE_PRESETS.map((preset) => {
            const active = presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectPreset(preset)}
                aria-pressed={active}
                className="min-h-[48px] px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer"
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
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="sp-surface-muted p-4 sm:p-5 space-y-3">
            <label htmlFor="cons-name-a" className="block text-xs font-semibold" style={{ color: 'var(--sp-text-muted)' }}>
              Option A (appareil à recharges dédiées)
            </label>
            <input
              id="cons-name-a"
              type="text"
              value={nameA}
              onChange={(e) => setNameA(e.target.value)}
              className="sp-input font-semibold"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cons-mach-a" className="block text-sm font-semibold mb-1">
                  Prix machine (€)
                </label>
                <input
                  id="cons-mach-a"
                  type="number"
                  min="0"
                  step="1"
                  value={machineA}
                  onChange={(e) => setMachineA(e.target.value)}
                  className="sp-input sp-tabular"
                />
              </div>
              <div>
                <label htmlFor="cons-mo-a" className="block text-sm font-semibold mb-1">
                  Recharges / mois (€)
                </label>
                <input
                  id="cons-mo-a"
                  type="number"
                  min="0"
                  step="0.5"
                  value={monthlyA}
                  onChange={(e) => setMonthlyA(e.target.value)}
                  className="sp-input sp-tabular"
                />
              </div>
            </div>
            <p className="pt-2 border-t text-base sp-tabular" style={{ borderColor: 'var(--sp-border)' }}>
              Coût total sur 3 ans : <strong className="text-xl">{formatEuros(consumableComparison.totalA)}</strong>
            </p>
          </div>

          <div className="sp-surface-muted p-4 sm:p-5 space-y-3">
            <label htmlFor="cons-name-b" className="block text-xs font-semibold" style={{ color: 'var(--sp-text-muted)' }}>
              Option B (appareil à consommables libres)
            </label>
            <input
              id="cons-name-b"
              type="text"
              value={nameB}
              onChange={(e) => setNameB(e.target.value)}
              className="sp-input font-semibold"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cons-mach-b" className="block text-sm font-semibold mb-1">
                  Prix machine (€)
                </label>
                <input
                  id="cons-mach-b"
                  type="number"
                  min="0"
                  step="1"
                  value={machineB}
                  onChange={(e) => setMachineB(e.target.value)}
                  className="sp-input sp-tabular"
                />
              </div>
              <div>
                <label htmlFor="cons-mo-b" className="block text-sm font-semibold mb-1">
                  Recharges / mois (€)
                </label>
                <input
                  id="cons-mo-b"
                  type="number"
                  min="0"
                  step="0.5"
                  value={monthlyB}
                  onChange={(e) => setMonthlyB(e.target.value)}
                  className="sp-input sp-tabular"
                />
              </div>
            </div>
            <p className="pt-2 border-t text-base sp-tabular" style={{ borderColor: 'var(--sp-border)' }}>
              Coût total sur 3 ans : <strong className="text-xl">{formatEuros(consumableComparison.totalB)}</strong>
            </p>
          </div>
        </div>

        <div
          className="mt-5 rounded-xl p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          style={{
            backgroundColor: 'var(--sp-safe-bg)',
            borderColor: 'var(--sp-safe-border)',
          }}
        >
          <div>
            <p className="text-lg font-bold sp-tabular">
              {consumableComparison.winner === 'B'
                ? `${nameB} vous fait économiser ${formatEuros(consumableComparison.diff)} sur 3 ans.`
                : consumableComparison.winner === 'A'
                  ? `${nameA} revient ${formatEuros(consumableComparison.diff)} moins cher sur 3 ans.`
                  : 'Les deux solutions coûtent le même prix sur 3 ans.'}
            </p>
            {consumableComparison.breakEvenMonths && consumableComparison.breakEvenMonths <= 36 && (
              <p className="text-sm mt-1 sp-tabular" style={{ color: 'var(--sp-safe-text)' }}>
                La différence de prix à l’achat est rentabilisée dès le {consumableComparison.breakEvenMonths}e mois.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleSaveConsumableSim}
            className="sp-btn-secondary shrink-0 text-sm"
          >
            <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
            Enregistrer
          </button>
        </div>
      </section>

      {/* 3. Faux prix barrés & Livraison gratuite */}
      <section aria-labelledby="titre-prix-barres" className="sp-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--sp-accent-soft)', color: 'var(--sp-accent-text)' }}
            aria-hidden="true"
          >
            <Percent className="h-5 w-5" />
          </div>
          <div>
            <h2 id="titre-prix-barres" className="text-xl sm:text-2xl font-bold leading-snug">
              Vérifier un prix barré et le piège de la « livraison gratuite »
            </h2>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Faux prix barrés */}
          <div className="sp-surface-muted p-4 sm:p-5 space-y-3">
            <h3 className="font-bold text-base sm:text-lg">Vérificateur de remise annoncée</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="prix-barre" className="block text-sm font-semibold mb-1">
                  Prix barré (€)
                </label>
                <input
                  id="prix-barre"
                  type="number"
                  min="0"
                  step="0.5"
                  value={struckPrice}
                  onChange={(e) => setStruckPrice(e.target.value)}
                  className="sp-input sp-tabular"
                />
              </div>
              <div>
                <label htmlFor="prix-promo" className="block text-sm font-semibold mb-1">
                  Prix promo (€)
                </label>
                <input
                  id="prix-promo"
                  type="number"
                  min="0"
                  step="0.5"
                  value={promoPrice}
                  onChange={(e) => setPromoPrice(e.target.value)}
                  className="sp-input sp-tabular"
                />
              </div>
              <div>
                <label htmlFor="remise-annoncee" className="block text-sm font-semibold mb-1">
                  % annoncé
                </label>
                <input
                  id="remise-annoncee"
                  type="number"
                  min="0"
                  max="99"
                  step="1"
                  value={claimedDiscount}
                  onChange={(e) => setClaimedDiscount(e.target.value)}
                  className="sp-input sp-tabular"
                />
              </div>
            </div>

            <div
              className="rounded-xl p-3.5 border"
              style={
                promoCheck.mismatch
                  ? {
                      backgroundColor: 'var(--sp-warn-bg)',
                      borderColor: 'var(--sp-warn-border)',
                    }
                  : {
                      backgroundColor: 'var(--sp-surface)',
                      borderColor: 'var(--sp-border)',
                    }
              }
            >
              <p className="text-base font-bold sp-tabular">
                Remise réelle : {promoCheck.realPercent.toFixed(1)} % (soit {formatEuros(promoCheck.savings)} d’écart)
              </p>
              {promoCheck.mismatch && (
                <p className="text-sm mt-1 font-semibold" style={{ color: 'var(--sp-warn-text)' }}>
                  Attention : le pourcentage annoncé ({promoCheck.claimed} %) ne correspond pas aux prix affichés.
                </p>
              )}
              <p className="text-sm mt-2" style={{ color: 'var(--sp-text-muted)' }}>
                Règle légale en France : le prix barré doit obligatoirement être le prix le plus bas pratiqué par le vendeur au cours des 30 derniers jours.
              </p>
            </div>
          </div>

          {/* Piège livraison gratuite */}
          <div className="sp-surface-muted p-4 sm:p-5 space-y-3">
            <h3 className="font-bold text-base sm:text-lg">Piège « Livraison gratuite dès X € »</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="liv-panier" className="block text-sm font-semibold mb-1">
                  Votre panier (€)
                </label>
                <input
                  id="liv-panier"
                  type="number"
                  min="0"
                  step="1"
                  value={cartAmount}
                  onChange={(e) => setCartAmount(e.target.value)}
                  className="sp-input sp-tabular"
                />
              </div>
              <div>
                <label htmlFor="liv-seuil" className="block text-sm font-semibold mb-1">
                  Gratuit dès (€)
                </label>
                <input
                  id="liv-seuil"
                  type="number"
                  min="0"
                  step="1"
                  value={freeThreshold}
                  onChange={(e) => setFreeThreshold(e.target.value)}
                  className="sp-input sp-tabular"
                />
              </div>
              <div>
                <label htmlFor="liv-port" className="block text-sm font-semibold mb-1">
                  Frais de port (€)
                </label>
                <input
                  id="liv-port"
                  type="number"
                  min="0"
                  step="0.5"
                  value={shippingFee}
                  onChange={(e) => setShippingFee(e.target.value)}
                  className="sp-input sp-tabular"
                />
              </div>
              <div>
                <label htmlFor="liv-ajout" className="block text-sm font-semibold mb-1">
                  Article ajouté (€)
                </label>
                <input
                  id="liv-ajout"
                  type="number"
                  min="0"
                  step="1"
                  value={extraItemPrice}
                  onChange={(e) => setExtraItemPrice(e.target.value)}
                  className="sp-input sp-tabular"
                />
              </div>
            </div>

            <div
              className="rounded-xl p-3.5 border"
              style={
                shippingCheck.overpay > 0
                  ? {
                      backgroundColor: 'var(--sp-danger-bg)',
                      borderColor: 'var(--sp-danger-border)',
                    }
                  : {
                      backgroundColor: 'var(--sp-safe-bg)',
                      borderColor: 'var(--sp-safe-border)',
                    }
              }
            >
              <p className="text-sm sm:text-base sp-tabular">
                En payant le port : <strong>{formatEuros(shippingCheck.totalPayShipping)}</strong>
                <span aria-hidden="true"> · </span>
                Avec l’article ajouté : <strong>{formatEuros(shippingCheck.totalWithExtra)}</strong>
              </p>
              <p className="text-sm sm:text-base font-bold mt-1 sp-tabular">
                {shippingCheck.overpay > 0
                  ? `Ajouter un article dont vous n’aviez pas besoin vous coûte ${formatEuros(shippingCheck.overpay)} de plus que de payer la livraison.`
                  : 'Ajouter cet article ne vous fait pas dépenser plus que les frais de port.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Chronomètre de rétractation (14 jours) & Lettre */}
      <section aria-labelledby="titre-retractation" className="sp-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--sp-accent-soft)', color: 'var(--sp-accent-text)' }}
            aria-hidden="true"
          >
            <CalendarClock className="h-5 w-5" />
          </div>
          <div>
            <h2 id="titre-retractation" className="text-xl sm:text-2xl font-bold leading-snug">
              Chronomètre de rétractation (14 jours) et lettre prête à envoyer
            </h2>
            <p className="mt-1 text-base" style={{ color: 'var(--sp-text-muted)' }}>
              Pour un achat à distance (internet, téléphone) ou un démarchage à domicile, la loi vous laisse 14 jours pour changer d’avis sans justification.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setRetractContext('distance')}
            aria-pressed={retractContext === 'distance'}
            className="min-h-[48px] px-4 py-2 rounded-xl font-semibold text-sm sm:text-base border cursor-pointer"
            style={
              retractContext === 'distance'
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
            Achat à distance (date de réception)
          </button>
          <button
            type="button"
            onClick={() => setRetractContext('demarchage')}
            aria-pressed={retractContext === 'demarchage'}
            className="min-h-[48px] px-4 py-2 rounded-xl font-semibold text-sm sm:text-base border cursor-pointer"
            style={
              retractContext === 'demarchage'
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
            Démarchage (date de signature)
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="ret-date" className="block text-sm font-semibold mb-1">
              {retractContext === 'distance' ? 'Date de réception du colis' : 'Date de signature'}
            </label>
            <input
              id="ret-date"
              type="date"
              value={retractDate}
              onChange={(e) => setRetractDate(e.target.value)}
              className="sp-input sp-tabular"
            />
          </div>
          <div>
            <label htmlFor="ret-vendeur" className="block text-sm font-semibold mb-1">
              Nom du vendeur (facultatif)
            </label>
            <input
              id="ret-vendeur"
              type="text"
              value={sellerName}
              onChange={(e) => setSellerName(e.target.value)}
              placeholder="Ex. Boutique ou prestataire"
              className="sp-input"
            />
          </div>
          <div>
            <label htmlFor="ret-ref" className="block text-sm font-semibold mb-1">
              N° de commande ou contrat
            </label>
            <input
              id="ret-ref"
              type="text"
              value={orderRef}
              onChange={(e) => setOrderRef(e.target.value)}
              placeholder="Ex. CMD-2026-482"
              className="sp-input sp-tabular"
            />
          </div>
        </div>

        {retractionInfo && (
          <div
            className="mt-4 rounded-xl p-4 sm:p-5 border"
            style={
              retractionInfo.daysLeft >= 0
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
            <p className="text-lg font-bold sp-tabular">
              Date limite légale d’envoi :{' '}
              {new Intl.DateTimeFormat('fr-FR', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              }).format(retractionInfo.deadlineDate)}
            </p>
            <p className="text-base mt-1 sp-tabular">
              {retractionInfo.daysLeft > 0
                ? `Il vous reste ${retractionInfo.daysLeft} jour${retractionInfo.daysLeft > 1 ? 's' : ''} pour envoyer votre demande.`
                : retractionInfo.daysLeft === 0
                  ? "Dernier jour aujourd'hui pour envoyer votre demande (cachet de la poste ou courriel daté faisant foi)."
                  : `Le délai légal de 14 jours est dépassé depuis ${Math.abs(retractionInfo.daysLeft)} jour${Math.abs(retractionInfo.daysLeft) > 1 ? 's' : ''}.`}
              {retractionInfo.rolledFromWeekend &&
                ' (Le 14e jour tombant un week-end ou un jour férié, la loi prolonge au jour ouvrable suivant.)'}
            </p>
          </div>
        )}

        <div className="mt-5">
          <label htmlFor="ret-letter" className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--sp-text-muted)' }}>
            Lettre de rétractation prête à copier ou imprimer
          </label>
          <textarea
            id="ret-letter"
            readOnly
            rows={11}
            value={retractionLetter}
            className="sp-input text-base leading-relaxed"
          />
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                handleCopy(retractionLetter, 'retract', 'Lettre de rétractation copiée.')
              }
              className="sp-btn-primary"
            >
              {copiedKey === 'retract' ? (
                <>
                  <Check className="h-5 w-5" aria-hidden="true" />
                  Lettre copiée
                </>
              ) : (
                <>
                  <Copy className="h-5 w-5" aria-hidden="true" />
                  Copier la lettre
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                onPrint({
                  mode: 'letter',
                  title: 'Courrier de rétractation (14 jours)',
                  content: retractionLetter,
                })
              }
              className="sp-btn-secondary"
            >
              <Printer className="h-5 w-5" aria-hidden="true" />
              Imprimer la lettre
            </button>
          </div>
        </div>
      </section>

      {/* Simulations enregistrées localement */}
      {simulations.length > 0 && (
        <section aria-labelledby="titre-sim-enregistrees" className="sp-card p-5 sm:p-7">
          <h2 id="titre-sim-enregistrees" className="text-lg sm:text-xl font-bold">
            Mes simulations enregistrées ({simulations.length})
          </h2>
          <ul className="mt-3 divide-y" style={{ borderColor: 'var(--sp-border)' }}>
            {simulations.map((sim) => (
              <li key={sim.id} className="py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-base">{sim.title}</p>
                  <p className="text-sm mt-0.5 sp-tabular" style={{ color: 'var(--sp-text-muted)' }}>
                    {sim.date} · {sim.summary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteSimulation(sim.id);
                    onNotify('Simulation retirée.');
                  }}
                  aria-label={`Supprimer la simulation ${sim.title}`}
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border cursor-pointer shrink-0"
                  style={{ borderColor: 'var(--sp-border-strong)', color: 'var(--sp-text-muted)' }}
                >
                  <Trash2 className="h-5 w-5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
