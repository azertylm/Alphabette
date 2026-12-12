import { NumberField } from './NumberField';
import { useMemo, useState } from 'react';
import { Flame, Gauge, Minus, Plus, Plug, Zap } from 'lucide-react';
import { APPLIANCE_COST_PRESETS, STANDBY_DEVICES } from '../data/maisonData';
import { MaisonJusteState } from '../types';

interface Props {
  state: MaisonJusteState;
  updateState: (updater: (prev: MaisonJusteState) => MaisonJusteState) => void;
}

const fmtEuro = (val: number, decimals = 0) =>
  val.toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

const fmtNum = (val: number, decimals = 0) =>
  val.toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

export function ModuleEnergie({ state, updateState }: Props) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(APPLIANCE_COST_PRESETS[2].id);
  const [customMode, setCustomMode] = useState(false);
  const [customWatts, setCustomWatts] = useState(1200);
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [usesCount, setUsesCount] = useState(4);
  const [frequencyUnit, setFrequencyUnit] = useState<'jour' | 'semaine'>('semaine');
  const [months, setMonths] = useState(12);

  const kwhPrice = state.kwhPrice;

  const handlePresetChange = (id: string) => {
    if (id === 'libre') {
      setCustomMode(true);
      setSelectedPresetId('libre');
      return;
    }
    const preset = APPLIANCE_COST_PRESETS.find((item) => item.id === id);
    if (!preset) return;
    setCustomMode(false);
    setSelectedPresetId(preset.id);
    setCustomWatts(preset.watts);
    setDurationMinutes(preset.defaultDurationMinutes);
    setMonths(({ 'radiateur-1500': 5, 'clim-mobile': 3, ventilateur: 3 } as Record<string, number>)[preset.id] ?? 12);
    if (preset.defaultUsesPerWeek === 7 && preset.defaultDurationMinutes <= 1440) {
      setFrequencyUnit('jour');
      setUsesCount(1);
    } else {
      setFrequencyUnit('semaine');
      setUsesCount(preset.defaultUsesPerWeek);
    }
  };

  const activePreset = useMemo(
    () => APPLIANCE_COST_PRESETS.find((item) => item.id === selectedPresetId) || null,
    [selectedPresetId],
  );

  // Calcul Veilles
  const standbySummary = useMemo(() => {
    const details = STANDBY_DEVICES.map((device) => {
      const sel = state.standby[device.id];
      const checked = sel?.checked ?? false;
      const qty = checked ? Math.max(1, sel?.qty ?? 1) : 0;
      const watts = sel?.watts ?? device.watts;
      const annualKwh = (watts * device.hoursPerDay * 365 * qty) / 1000;
      const annualEuro = annualKwh * kwhPrice;
      const savableKwh = device.multipriseCompatible
        ? (watts * device.savableHoursPerDay * 365 * qty) / 1000
        : 0;
      const savableEuro = savableKwh * kwhPrice;
      return {
        device,
        checked,
        qty,
        watts,
        annualKwh,
        annualEuro,
        savableKwh,
        savableEuro,
      };
    });

    const selected = details.filter((d) => d.checked);
    const totalKwh = selected.reduce((sum, d) => sum + d.annualKwh, 0);
    const totalEuro = selected.reduce((sum, d) => sum + d.annualEuro, 0);
    const multipriseSavingsKwh = selected.reduce((sum, d) => sum + d.savableKwh, 0);
    const multipriseSavingsEuro = selected.reduce((sum, d) => sum + d.savableEuro, 0);
    const top3 = [...selected].sort((a, b) => b.annualEuro - a.annualEuro).slice(0, 3);

    return {
      details,
      selectedCount: selected.length,
      totalKwh,
      totalEuro,
      multipriseSavingsKwh,
      multipriseSavingsEuro,
      top3,
    };
  }, [state.standby, kwhPrice]);

  // Calcul Vrai coût appareil
  const applianceCalc = useMemo(() => {
    const safeWatts = Math.max(0, customWatts);
    const safeMin = Math.max(0, durationMinutes);
    const safeUses = Math.max(0, usesCount);
    const kwhPerUse = (safeWatts * (safeMin / 60)) / 1000;
    const costPerUse = kwhPerUse * kwhPrice;
    const usesPerYear = ((frequencyUnit === 'jour' ? safeUses * 365 : safeUses * 52) * months) / 12;
    const kwhPerYear = kwhPerUse * usesPerYear;
    const costPerYear = kwhPerYear * kwhPrice;
    const costPerMonth = costPerYear / months;

    return {
      kwhPerUse,
      costPerUse,
      kwhPerYear,
      costPerMonth,
      costPerYear,
    };
  }, [customWatts, durationMinutes, usesCount, frequencyUnit, months, kwhPrice]);

  // Calcul Chauffage & Eau chaude
  const heatingCalc = useMemo(() => {
    const { annualBill, currentTemp, targetTemp, waterHeater55, aerators } = state.heating;
    const degreeDiff = Math.max(0, currentTemp - targetTemp);
    // ~7 % par degré en moins (calcul composé réaliste : 1 - 0.93^d)
    const heatingRate = degreeDiff > 0 ? 1 - Math.pow(0.93, degreeDiff) : 0;
    const heatingSavings = Math.max(0, annualBill) * heatingRate;
    const waterHeaterSavings = waterHeater55 ? state.heating.waterHeaterKwh * kwhPrice : 0;
    const aeratorSavings = aerators ? state.heating.aeratorEuro : 0;
    const totalSavings = heatingSavings + waterHeaterSavings + aeratorSavings;

    return {
      degreeDiff,
      heatingRatePct: heatingRate * 100,
      heatingSavings,
      waterHeaterSavings,
      aeratorSavings,
      totalSavings,
    };
  }, [state.heating, kwhPrice]);

  const toggleStandby = (id: string) => {
    updateState((prev) => {
      const current = prev.standby[id];
      const nextChecked = !(current?.checked ?? false);
      return {
        ...prev,
        standby: {
          ...prev.standby,
          [id]: {
            ...current,
            checked: nextChecked,
            qty: current?.qty && current.qty >= 1 ? current.qty : 1,
          },
        },
      };
    });
  };

  const adjustStandbyQty = (id: string, delta: number) => {
    updateState((prev) => {
      const current = prev.standby[id] || { checked: true, qty: 1 };
      const nextQty = Math.min(20, Math.max(1, current.qty + delta));
      return {
        ...prev,
        standby: {
          ...prev.standby,
          [id]: { ...current, checked: true, qty: nextQty },
        },
      };
    });
  };

  return (
    <div className="space-y-8">
      {/* Réglage partagé du prix du kWh */}
      <section aria-labelledby="kwh-heading" className="mj-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 id="kwh-heading" className="text-lg font-bold flex items-center gap-2">
              <Zap className="w-5 h-5 shrink-0" style={{ color: 'var(--mj-accent-text)' }} aria-hidden="true" />
              Votre tarif d’électricité de référence
            </h2>
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Utilisé dans tous les calculs ci-dessous. Ordre de grandeur courant : 0,25 € par kilowattheure (kWh). Le vôtre figure sur votre facture.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="kwh-price-input" className="sr-only">
              Prix du kWh en euros
            </label>
            <NumberField
              id="kwh-price-input"
              value={kwhPrice}
              min={0.05}
              max={2}
              onValue={(v) => updateState((prev) => ({ ...prev, kwhPrice: v }))}
              className="mj-input tabular-nums text-right font-semibold"
              style={{ width: '112px' }}
            />
            <span className="font-semibold whitespace-nowrap">€ / kWh</span>
          </div>
        </div>
      </section>

      {/* 1. Chasse aux watts fantômes */}
      <article aria-labelledby="veilles-heading" className="mj-card p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 id="veilles-heading" className="text-xl font-bold flex items-center gap-2">
            <Plug className="w-5 h-5 shrink-0" style={{ color: 'var(--mj-accent-text)' }} aria-hidden="true" />
            1. Chasse aux veilles de la maison
          </h2>
          <p style={{ color: 'var(--mj-text-muted)' }}>
            Cochez les appareils qui restent branchés chez vous pour voir ce qu’ils coûtent sur une année entière.
          </p>
        </div>

        {/* Synthèse en haut pour lisibilité immédiate */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="mj-surface-soft p-4">
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Total estimé par an
            </p>
            <p className="text-2xl font-bold tabular-nums mt-1" style={{ color: 'var(--mj-accent-text)' }}>
              {fmtEuro(standbySummary.totalEuro)} € / an
            </p>
            <p className="text-sm tabular-nums mt-0.5" style={{ color: 'var(--mj-text-muted)' }}>
              soit {fmtNum(standbySummary.totalKwh)} kWh / an
            </p>
          </div>

          <div className="mj-surface-soft p-4">
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Économie avec multiprises à interrupteur
            </p>
            <p className="text-2xl font-bold tabular-nums mt-1" style={{ color: 'var(--mj-ok-text)' }}>
              {fmtEuro(standbySummary.multipriseSavingsEuro)} € / an
            </p>
            <p className="text-sm tabular-nums mt-0.5" style={{ color: 'var(--mj-text-muted)' }}>
              {fmtNum(standbySummary.multipriseSavingsKwh)} kWh évités sans effort
            </p>
          </div>

          <div className="mj-surface-soft p-4">
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Les 3 plus gourmands cochés
            </p>
            {standbySummary.top3.length === 0 ? (
              <p className="text-sm mt-1">Cochez au moins un appareil ci-dessous.</p>
            ) : (
              <ol className="text-sm mt-1 space-y-1">
                {standbySummary.top3.map((item, idx) => (
                  <li key={item.device.id} className="flex items-baseline justify-between gap-2">
                    <span className="min-w-0 break-words">
                      {idx + 1}. {item.device.label}
                    </span>
                    <span className="font-semibold tabular-nums shrink-0">{fmtEuro(item.annualEuro)} €</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* Liste des 14 appareils */}
        <div className="divide-y" style={{ borderColor: 'var(--mj-border)' }}>
          {standbySummary.details.map(({ device, checked, qty, watts, annualEuro }) => (
            <div
              key={device.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{ borderColor: 'var(--mj-border)' }}
            >
              <label className="flex items-start gap-3 cursor-pointer flex-1 min-h-[48px] py-1">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleStandby(device.id)}
                  className="mt-1 w-6 h-6 shrink-0 accent-[#C2410C] cursor-pointer"
                />
                <span className="space-y-0.5">
                  <span className="block font-semibold">{device.label}</span>
                  <span className="block text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                    {watts} W · {device.hoursPerDay} h par jour. {device.note}
                  </span>
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
                {checked && (
                  <label className="flex items-center gap-1 text-sm">
                    <NumberField
                      aria-label={`Puissance en watts : ${device.label}`}
                      className="mj-input tabular-nums !w-[64px] !px-2 text-right"
                      min={0.1}
                      max={3000}
                      value={watts}
                      onValue={(v) =>
                        updateState((prev) => ({
                          ...prev,
                          standby: { ...prev.standby, [device.id]: { checked: true, qty, watts: v } },
                        }))
                      }
                    />
                    W
                  </label>
                )}
                {checked && (
                  <div className="flex items-center gap-1" aria-label={`Quantité pour ${device.label}`}>
                    <button
                      type="button"
                      onClick={() => adjustStandbyQty(device.id, -1)}
                      disabled={qty <= 1}
                      aria-label={`Réduire la quantité de ${device.label}`}
                      className="mj-btn-secondary !min-h-[48px] !w-[48px] !p-0 disabled:opacity-40"
                    >
                      <Minus className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <span className="w-8 text-center font-semibold tabular-nums">{qty}</span>
                    <button
                      type="button"
                      onClick={() => adjustStandbyQty(device.id, 1)}
                      aria-label={`Augmenter la quantité de ${device.label}`}
                      className="mj-btn-secondary !min-h-[48px] !w-[48px] !p-0"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
                <div className="text-right min-w-[78px] tabular-nums ml-auto">
                  <span className="font-bold block">{checked ? `${fmtEuro(annualEuro)} €/an` : '—'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
          Hypothèses modifiables : la puissance (W) de chaque appareil coché et le prix du kWh, ici {fmtEuro(kwhPrice, 2)} €/kWh. Les durées par jour sont des moyennes. Ce sont des ordres de grandeur utiles pour repérer vos priorités.
        </p>
      </article>

      {/* 2. Vrai coût d'un appareil */}
      <article aria-labelledby="cout-appareil-heading" className="mj-card p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 id="cout-appareil-heading" className="text-xl font-bold flex items-center gap-2">
            <Gauge className="w-5 h-5 shrink-0" style={{ color: 'var(--mj-accent-text)' }} aria-hidden="true" />
            2. Calculateur « Vrai coût d’un appareil »
          </h2>
          <p style={{ color: 'var(--mj-text-muted)' }}>
            Choisissez un appareil courant ou indiquez directement sa puissance en watts pour savoir ce qu’il coûte à
            chaque utilisation et sur l’année.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="preset-select" className="block font-semibold">
              Appareil à estimer
            </label>
            <select
              id="preset-select"
              value={selectedPresetId}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="mj-input"
            >
              {APPLIANCE_COST_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              ))}
              <option value="libre">Saisie libre (entrer les watts moi-même)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="watts-input" className="block font-semibold">
              Puissance (en watts)
            </label>
            <NumberField
              id="watts-input"
              value={customWatts}
              min={1}
              max={15000}
              onValue={(v) => {
                setCustomMode(true);
                setSelectedPresetId('libre');
                setCustomWatts(v);
              }}
              className="mj-input tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="duration-input" className="block font-semibold">
              Durée par utilisation (en minutes)
            </label>
            <NumberField
              id="duration-input"
              value={durationMinutes}
              min={1}
              max={1440}
              onValue={(v) => setDurationMinutes(v)}
              className="mj-input tabular-nums"
            />
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Soit {fmtNum(durationMinutes / 60, 2)} heure(s) à chaque fois.
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="uses-input" className="block font-semibold">
              Fréquence d’utilisation
            </label>
            <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-2">
              <NumberField
                id="uses-input"
                value={usesCount}
                min={1}
              max={100}
              onValue={(v) => setUsesCount(v)}
                className="mj-input tabular-nums"
              />
              <select
                aria-label="Unité de fréquence"
                value={frequencyUnit}
                onChange={(e) => setFrequencyUnit(e.target.value as 'jour' | 'semaine')}
                className="mj-input"
              >
                <option value="jour">fois / jour</option>
                <option value="semaine">fois / semaine</option>
              </select>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="months-input" className="block font-semibold">
            Mois d’utilisation par an
          </label>
          <NumberField id="months-input" min={1} max={12} value={months} onValue={setMonths} />
          <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
            12 pour un appareil utilisé toute l’année ; environ 5 pour un chauffage, 3 pour un ventilateur.
          </p>
        </div>

        {/* Résultats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="mj-surface-soft p-4">
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Par utilisation
            </p>
            <p className="text-2xl font-bold tabular-nums mt-1">{fmtEuro(applianceCalc.costPerUse, 2)} €</p>
            <p className="text-sm tabular-nums" style={{ color: 'var(--mj-text-muted)' }}>
              {fmtNum(applianceCalc.kwhPerUse, 2)} kWh
            </p>
          </div>

          <div className="mj-surface-soft p-4">
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Par mois d’utilisation
            </p>
            <p className="text-2xl font-bold tabular-nums mt-1">{fmtEuro(applianceCalc.costPerMonth, 2)} €</p>
          </div>

          <div className="mj-surface-soft p-4">
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Par an
            </p>
            <p className="text-2xl font-bold tabular-nums mt-1" style={{ color: 'var(--mj-accent-text)' }}>
              {fmtEuro(applianceCalc.costPerYear, 1)} € / an
            </p>
            <p className="text-sm tabular-nums" style={{ color: 'var(--mj-text-muted)' }}>
              {fmtNum(applianceCalc.kwhPerYear)} kWh / an
            </p>
          </div>
        </div>

        <div
          className="p-4 rounded-xl border text-sm"
          style={{
            backgroundColor: 'var(--mj-accent-soft)',
            borderColor: 'var(--mj-accent-border)',
          }}
        >
          <p className="font-semibold mb-1">Repère concret</p>
          <p>
            {!customMode && activePreset
              ? activePreset.benchmark
              : `À ${fmtEuro(kwhPrice, 2)} €/kWh, un appareil de 1 000 W qui tourne pendant 1 heure coûte exactement ${fmtEuro(kwhPrice, 2)} €.`}
          </p>
        </div>
      </article>

      {/* 3. Simulateur Chauffage & Eau chaude */}
      <article aria-labelledby="chauffage-heading" className="mj-card p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 id="chauffage-heading" className="text-xl font-bold flex items-center gap-2">
            <Flame className="w-5 h-5 shrink-0" style={{ color: 'var(--mj-accent-text)' }} aria-hidden="true" />
            3. Simulateur Chauffage et Eau chaude
          </h2>
          <p style={{ color: 'var(--mj-text-muted)' }}>
            En moyenne, baisser le chauffage d’un seul degré réduit la consommation de chauffage d’environ 7 %.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="heating-bill-input" className="block font-semibold">
                Votre facture annuelle approximative de chauffage (€)
              </label>
              <NumberField
                id="heating-bill-input"
                value={state.heating.annualBill}
                min={0}
              max={15000}
              onValue={(v) =>
                  updateState((prev) => ({
                    ...prev,
                    heating: { ...prev.heating, annualBill: v },
                  }))
                }
                className="mj-input tabular-nums"
              />
            </div>

            <div>
              <div className="flex items-center justify-between font-semibold">
                <label htmlFor="current-temp-slider">Température actuelle chez vous</label>
                <span className="tabular-nums text-lg">{state.heating.currentTemp} °C</span>
              </div>
              <input
                id="current-temp-slider"
                type="range"
                min="17"
                max="24"
                step="0.5"
                value={state.heating.currentTemp}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  updateState((prev) => ({
                    ...prev,
                    heating: {
                      ...prev.heating,
                      currentTemp: val,
                      targetTemp: Math.min(prev.heating.targetTemp, val),
                    },
                  }));
                }}
                className="mj-range"
              />
            </div>

            <div>
              <div className="flex items-center justify-between font-semibold">
                <label htmlFor="target-temp-slider">Température souhaitée</label>
                <span className="tabular-nums text-lg" style={{ color: 'var(--mj-accent-text)' }}>
                  {state.heating.targetTemp} °C
                </span>
              </div>
              <input
                id="target-temp-slider"
                type="range"
                min="16"
                max={state.heating.currentTemp}
                step="0.5"
                value={state.heating.targetTemp}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  updateState((prev) => ({
                    ...prev,
                    heating: { ...prev.heating, targetTemp: val },
                  }));
                }}
                className="mj-range"
              />
            </div>
          </div>

          <div className="space-y-3">
            <label className="mj-surface-soft p-4 flex items-start gap-3 cursor-pointer min-h-[48px]">
              <input
                type="checkbox"
                checked={state.heating.waterHeater55}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    heating: { ...prev.heating, waterHeater55: e.target.checked },
                  }))
                }
                className="mt-1 w-6 h-6 shrink-0 accent-[#C2410C] cursor-pointer"
              />
              <span>
                <span className="block font-semibold">Chauffe-eau réglé à 55–60 °C</span>
                <span className="block text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                  Assez chaud pour l’hygiène, moins de tartre et environ {fmtEuro(state.heating.waterHeaterKwh * kwhPrice)} €/an économisés par rapport à 65 °C ou plus.
                </span>
              </span>
            </label>

            <label className="mj-surface-soft p-4 flex items-start gap-3 cursor-pointer min-h-[48px]">
              <input
                type="checkbox"
                checked={state.heating.aerators}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    heating: { ...prev.heating, aerators: e.target.checked },
                  }))
                }
                className="mt-1 w-6 h-6 shrink-0 accent-[#C2410C] cursor-pointer"
              />
              <span>
                <span className="block font-semibold">Mousseurs économes sur les robinets</span>
                <span className="block text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                  Mélange de l’air à l’eau sans perte de confort : environ {fmtEuro(state.heating.aeratorEuro)} €/an économisés sur l’eau et son chauffage.
                </span>
              </span>
            </label>

            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ['waterHeaterKwh', 'Gain chauffe-eau (kWh/an)'],
                  ['aeratorEuro', 'Gain mousseurs (€/an)'],
                ] as const
              ).map(([cle, texte]) => (
                <div key={cle} className="space-y-1 flex flex-col justify-end">
                  <label htmlFor={`h-${cle}`} className="block text-sm font-medium">
                    {texte}
                  </label>
                  <NumberField
                    id={`h-${cle}`}
                    max={3000}
                    value={state.heating[cle]}
                    onValue={(v) => updateState((prev) => ({ ...prev, heating: { ...prev.heating, [cle]: v } }))}
                  />
                </div>
              ))}
            </div>

            <div
              className="p-4 rounded-xl border"
              style={{
                backgroundColor: 'var(--mj-ok-bg)',
                borderColor: 'var(--mj-ok-border)',
                color: 'var(--mj-ok-text)',
              }}
            >
              <p className="text-sm font-medium">Économie annuelle estimée</p>
              <p className="text-2xl font-bold tabular-nums mt-1">
                Environ {fmtEuro(heatingCalc.totalSavings)} € / an
              </p>
              <p className="text-sm mt-1">
                {heatingCalc.degreeDiff > 0
                  ? `Dont ~${fmtEuro(heatingCalc.heatingSavings)} € sur le chauffage (−${fmtNum(heatingCalc.degreeDiff, 1)} °C, soit environ −${fmtNum(heatingCalc.heatingRatePct)} %).`
                  : 'Baissez le curseur de température souhaitée pour simuler le gain sur le chauffage.'}
              </p>
            </div>
          </div>
        </div>

        <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
          Ordre de grandeur basé sur la règle ADEME d’environ 7 % par degré en moins, et sur un foyer moyen pour l’eau
          chaude.
        </p>
      </article>
    </div>
  );
}
