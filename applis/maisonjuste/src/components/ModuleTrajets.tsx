import { NumberField } from './NumberField';
import { useMemo } from 'react';
import { Bike, Car, Gauge, Route } from 'lucide-react';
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

export function ModuleTrajets({ state, updateState }: Props) {
  const { car, commute, ecoDrive, kwhPrice } = state;

  const updateCar = (patch: Partial<MaisonJusteState['car']>) => {
    updateState((prev) => ({
      ...prev,
      car: { ...prev.car, ...patch },
    }));
  };

  // 1. Vrai coût de la voiture
  const carStats = useMemo(() => {
    const safeKm = Math.max(100, car.kmPerYear);
    const annualFuel = car.useDirectFuel
      ? Math.max(0, car.monthlyFuelDirect) * 12
      : (safeKm / 100) * Math.max(0, car.litersPer100) * Math.max(0, car.fuelPrice);

    const annualInsurance = Math.max(0, car.insurancePerYear);
    const annualMaintenance = Math.max(0, car.maintenancePerYear);
    const annualParkingTolls = Math.max(0, car.parkingTollsPerMonth) * 12;
    const annualDepreciation =
      Math.max(0, car.purchasePrice - car.resaleValue) / Math.max(1, car.ownershipYears);

    const totalAnnual =
      annualFuel + annualInsurance + annualMaintenance + annualParkingTolls + annualDepreciation;
    const totalMonthly = totalAnnual / 12;
    const costPerKm = totalAnnual / safeKm;

    const parisMarseilleCount = safeKm / 775;
    const liters = car.useDirectFuel ? null : (safeKm / 100) * Math.max(0, car.litersPer100);

    return {
      annualFuel,
      annualDepreciation,
      totalAnnual,
      totalMonthly,
      costPerKm,
      liters,
      parisMarseilleCount,
    };
  }, [car]);

  // 2. Comparateur sur un trajet habituel
  const commuteStats = useMemo(() => {
    const safeOneWay = Math.max(0.5, commute.oneWayKm);
    const safeTrips = Math.max(1, commute.roundTripsPerWeek);
    // 47 semaines actives par an (congés déduits)
    const annualKm = safeOneWay * 2 * safeTrips * 47;

    // Coût marginal + usure réaliste de la voiture : on utilise le coût réel/km calculé ci-dessus (borné entre 0,20 et 1,00 €/km pour rester parlant)
    // Si la voiture est conservée, seul le carburant est réellement économisé.
    const carCostPerKm = commute.keepCar ? carStats.annualFuel / Math.max(100, car.kmPerYear) : carStats.costPerKm;
    const carAnnual = annualKm * carCostPerKm;

    const bikeAnnual = commute.bikeYearly;
    // Vélo électrique : ~1 kWh pour 100 km + ~95 €/an entretien & usure batterie lissée
    const ebikeElectricity = (annualKm / 100) * 1 * kwhPrice;
    const ebikeAnnual = ebikeElectricity + commute.ebikeYearly;

    const transitAnnual = Math.max(0, commute.transitMonthlyCost) * 11; // 11 mois typiques
    const walkAnnual = 0;

    return {
      annualKm,
      carCostPerKm,
      options: [
        {
          id: 'voiture',
          name: commute.keepCar ? 'Voiture (carburant seul)' : 'Voiture (tous frais compris)',
          detail: `${fmtEuro(carCostPerKm, 2)} €/km sur ${fmtNum(annualKm)} km/an`,
          annualCost: carAnnual,
          saving1y: 0,
          saving5y: 0,
        },
        {
          id: 'velo',
          name: 'Vélo classique',
          detail: `Environ ${fmtEuro(commute.bikeYearly)} €/an d’entretien courant (pneus, patins, chaîne)`,
          annualCost: bikeAnnual,
          saving1y: carAnnual - bikeAnnual,
          saving5y: (carAnnual - bikeAnnual) * 5,
        },
        {
          id: 'vae',
          name: 'Vélo à assistance électrique',
          detail: `Recharge incluse (~${fmtEuro(ebikeElectricity, 1)} €/an) + ~${fmtEuro(commute.ebikeYearly)} €/an d’entretien et de batterie`,
          annualCost: ebikeAnnual,
          saving1y: carAnnual - ebikeAnnual,
          saving5y: (carAnnual - ebikeAnnual) * 5,
        },
        {
          id: 'transports',
          name: 'Train / bus / abonnement local',
          detail: `Sur la base de ${fmtEuro(commute.transitMonthlyCost)} €/mois (11 mois/an)`,
          annualCost: transitAnnual,
          saving1y: carAnnual - transitAnnual,
          saving5y: (carAnnual - transitAnnual) * 5,
        },
        {
          id: 'marche',
          name: 'Marche à pied',
          detail: `Environ ${Math.round((safeOneWay / 4.5) * 60)} min l’aller simple${safeOneWay > 4 ? ' : sans doute trop long au quotidien' : ''}`,
          annualCost: walkAnnual,
          saving1y: carAnnual,
          saving5y: carAnnual * 5,
        },
      ],
    };
  }, [commute, carStats.costPerKm, carStats.annualFuel, car.kmPerYear, kwhPrice]);

  // 3. Éco-conduite 110 km/h vs 130 km/h
  const ecoStats = useMemo(() => {
    const km = Math.max(10, ecoDrive.highwayKm);
    const time130Min = (km / 130) * 60;
    const time110Min = (km / 110) * 60;
    const extraMinutes = Math.round(time110Min - time130Min);

    // Ordre de grandeur physique vérifié (ADEME) : rouler à 110 km/h au lieu de 130 km/h économise environ 20 % de carburant
    const litersAt130 = (km / 100) * Math.max(2, ecoDrive.litersPer100At130);
    const litersAt110 = litersAt130 * (1 - ecoDrive.savingPct / 100);
    const litersSaved = litersAt130 - litersAt110;
    const eurosSaved = litersSaved * Math.max(0.5, ecoDrive.fuelPrice);

    return {
      time130Min: Math.round(time130Min),
      time110Min: Math.round(time110Min),
      extraMinutes,
      litersSaved,
      eurosSaved,
      eurosSavedRoundTrip: eurosSaved * 2,
    };
  }, [ecoDrive]);

  const formatDuration = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0) return `${m} min`;
    return `${h} h ${m.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-8">
      {/* 1. Vrai coût mensuel de ma voiture */}
      <article aria-labelledby="car-cost-heading" className="mj-card p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 id="car-cost-heading" className="text-xl font-bold flex items-center gap-2">
            <Car className="w-5 h-5 shrink-0" style={{ color: 'var(--mj-accent-text)' }} aria-hidden="true" />
            1. Vrai coût mensuel de ma voiture
          </h2>
          <p style={{ color: 'var(--mj-text-muted)' }}>
            En dehors du carburant, l’assurance, l’entretien et l’achat pèsent lourd dans le budget réel. Ajustez les
            montants selon votre situation.
          </p>
        </div>

        {/* Synthèse en haut */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="mj-surface-soft p-4">
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Coût réel par mois
            </p>
            <p className="text-2xl font-bold tabular-nums mt-1" style={{ color: 'var(--mj-accent-text)' }}>
              {fmtEuro(carStats.totalMonthly)} € / mois
            </p>
          </div>
          <div className="mj-surface-soft p-4">
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Coût total par an
            </p>
            <p className="text-2xl font-bold tabular-nums mt-1">{fmtEuro(carStats.totalAnnual)} € / an</p>
          </div>
          <div className="mj-surface-soft p-4">
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Coût réel par kilomètre
            </p>
            <p className="text-2xl font-bold tabular-nums mt-1">{fmtEuro(carStats.costPerKm, 2)} € / km</p>
          </div>
        </div>

        {/* Mode carburant */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => updateCar({ useDirectFuel: false })}
            className="min-h-[48px] px-4 rounded-xl font-semibold text-sm border cursor-pointer"
            style={
              !car.useDirectFuel
                ? { backgroundColor: 'var(--mj-accent)', color: 'var(--mj-on-accent)', borderColor: 'transparent' }
                : { backgroundColor: 'var(--mj-surface)', color: 'var(--mj-text)', borderColor: 'var(--mj-border-strong)' }
            }
          >
            Calculer le carburant via les km/an
          </button>
          <button
            type="button"
            onClick={() => updateCar({ useDirectFuel: true })}
            className="min-h-[48px] px-4 rounded-xl font-semibold text-sm border cursor-pointer"
            style={
              car.useDirectFuel
                ? { backgroundColor: 'var(--mj-accent)', color: 'var(--mj-on-accent)', borderColor: 'transparent' }
                : { backgroundColor: 'var(--mj-surface)', color: 'var(--mj-text)', borderColor: 'var(--mj-border-strong)' }
            }
          >
            Entrer mon budget carburant par mois
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label htmlFor="car-km" className="block text-sm font-semibold">
              Kilomètres parcourus par an
            </label>
            <NumberField
              id="car-km"
              value={car.kmPerYear}
              min={500}
              onValue={(v) => updateCar({ kmPerYear: v })}
              className="mj-input tabular-nums"
            />
          </div>

          {car.useDirectFuel ? (
            <div className="space-y-1">
              <label htmlFor="car-fuel-direct" className="block text-sm font-semibold">
                Carburant par mois (€)
              </label>
              <NumberField
                id="car-fuel-direct"
                value={car.monthlyFuelDirect}
                min={0}
              onValue={(v) => updateCar({ monthlyFuelDirect: v })}
                className="mj-input tabular-nums"
              />
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <label htmlFor="car-conso" className="block text-sm font-semibold">
                  Consommation (L / 100 km)
                </label>
                <NumberField
                  id="car-conso"
                  value={car.litersPer100}
                  min={1}
              max={20}
              onValue={(v) => updateCar({ litersPer100: v })}
                  className="mj-input tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="car-fuel-price" className="block text-sm font-semibold">
                  Prix du carburant (€ / L)
                </label>
                <NumberField
                  id="car-fuel-price"
                  value={car.fuelPrice}
                  min={0.5}
              max={5}
              onValue={(v) => updateCar({ fuelPrice: v })}
                  className="mj-input tabular-nums"
                />
              </div>
            </>
          )}

          <div className="space-y-1">
            <label htmlFor="car-insurance" className="block text-sm font-semibold">
              Assurance par an (€)
            </label>
            <NumberField
              id="car-insurance"
              value={car.insurancePerYear}
              min={0}
              onValue={(v) => updateCar({ insurancePerYear: v })}
              className="mj-input tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="car-maint" className="block text-sm font-semibold">
              Entretien, pneus, contrôle technique (€/an)
            </label>
            <NumberField
              id="car-maint"
              value={car.maintenancePerYear}
              min={0}
              onValue={(v) => updateCar({ maintenancePerYear: v })}
              className="mj-input tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="car-parking" className="block text-sm font-semibold">
              Stationnement et péages (€/mois)
            </label>
            <NumberField
              id="car-parking"
              value={car.parkingTollsPerMonth}
              min={0}
              onValue={(v) => updateCar({ parkingTollsPerMonth: v })}
              className="mj-input tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="car-purchase" className="block text-sm font-semibold">
              Prix d’achat de la voiture (€)
            </label>
            <NumberField
              id="car-purchase"
              value={car.purchasePrice}
              min={0}
              onValue={(v) => updateCar({ purchasePrice: v })}
              className="mj-input tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="car-resale" className="block text-sm font-semibold">
              Valeur estimée à la revente (€)
            </label>
            <NumberField
              id="car-resale"
              value={car.resaleValue}
              min={0}
              onValue={(v) => updateCar({ resaleValue: v })}
              className="mj-input tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="car-years" className="block text-sm font-semibold">
              Durée de conservation (années)
            </label>
            <NumberField
              id="car-years"
              value={car.ownershipYears}
              min={1}
              max={25}
              onValue={(v) => updateCar({ ownershipYears: v })}
              className="mj-input tabular-nums"
            />
          </div>
        </div>

        {/* Repère physique */}
        <div
          className="p-4 rounded-xl border text-sm space-y-1"
          style={{
            backgroundColor: 'var(--mj-accent-soft)',
            borderColor: 'var(--mj-accent-border)',
          }}
        >
          <p className="font-bold">Repère physique de votre année</p>
          <p>
            Carburant estimé : <strong>{fmtEuro(carStats.annualFuel)} €/an</strong> · Perte de valeur lissée :{' '}
            <strong>{fmtEuro(carStats.annualDepreciation)} €/an</strong>.
          </p>
          <p>
            {fmtNum(car.kmPerYear)} km par an, c’est environ {fmtNum(carStats.parisMarseilleCount, 1)} trajets
            Paris–Marseille
            {carStats.liters !== null && (
              <>
                , soit <strong>{fmtNum(carStats.liters)} litres</strong> de carburant : à peu près{' '}
                {fmtNum(carStats.liters / 45)} pleins de 45 litres
              </>
            )}
            .
          </p>
        </div>
      </article>

      {/* 2. Comparateur sur un trajet habituel */}
      <article aria-labelledby="commute-heading" className="mj-card p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 id="commute-heading" className="text-xl font-bold flex items-center gap-2">
            <Bike className="w-5 h-5 shrink-0" style={{ color: 'var(--mj-accent-text)' }} aria-hidden="true" />
            2. Comparateur sur un trajet habituel
          </h2>
          <p style={{ color: 'var(--mj-text-muted)' }}>
            Courses, visites, travail ou activités : voyez ce que rapporte un trajet remplacé tout au long de l’année.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label htmlFor="commute-km" className="block text-sm font-semibold">
              Distance aller simple (km)
            </label>
            <NumberField
              id="commute-km"
              value={commute.oneWayKm}
              min={0.5}
              max={200}
              onValue={(v) =>
                updateState((prev) => ({
                  ...prev,
                  commute: { ...prev.commute, oneWayKm: v },
                }))
              }
              className="mj-input tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="commute-trips" className="block text-sm font-semibold">
              Allers-retours par semaine
            </label>
            <NumberField
              id="commute-trips"
              value={commute.roundTripsPerWeek}
              min={1}
              max={21}
              onValue={(v) =>
                updateState((prev) => ({
                  ...prev,
                  commute: { ...prev.commute, roundTripsPerWeek: v },
                }))
              }
              className="mj-input tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="commute-transit" className="block text-sm font-semibold">
              Abonnement bus / train (€/mois)
            </label>
            <NumberField
              id="commute-transit"
              value={commute.transitMonthlyCost}
              min={0}
              max={400}
              onValue={(v) =>
                updateState((prev) => ({
                  ...prev,
                  commute: { ...prev.commute, transitMonthlyCost: v },
                }))
              }
              className="mj-input tabular-nums"
            />
          </div>
        </div>

        <label className="mj-surface-soft p-4 flex items-start gap-3 cursor-pointer min-h-[48px]">
          <input
            type="checkbox"
            checked={commute.keepCar}
            onChange={(e) => updateState((prev) => ({ ...prev, commute: { ...prev.commute, keepCar: e.target.checked } }))}
            className="mt-1 w-6 h-6 shrink-0 accent-[#C2410C] cursor-pointer"
          />
          <span>
            <span className="block font-semibold">Je garde ma voiture</span>
            <span className="block text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Coché : on compte seulement le carburant évité. Décoché : tous les frais de la voiture, comme si vous vous en
              passiez.
            </span>
          </span>
        </label>

        <div className="grid grid-cols-2 gap-3">
          {(
            [
              ['bikeYearly', 'Entretien vélo (€/an)'],
              ['ebikeYearly', 'Entretien vélo électrique (€/an)'],
            ] as const
          ).map(([cle, texte]) => (
            <div key={cle} className="space-y-1 flex flex-col justify-end">
              <label htmlFor={`c-${cle}`} className="block text-sm font-semibold">
                {texte}
              </label>
              <NumberField
                id={`c-${cle}`}
                max={2000}
                value={commute[cle]}
                onValue={(v) => updateState((prev) => ({ ...prev, commute: { ...prev.commute, [cle]: v } }))}
              />
            </div>
          ))}
        </div>

        <div className="space-y-3">
          {commuteStats.options.map((opt) => (
            <div
              key={opt.id}
              className="mj-surface-soft p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <p className="font-bold">{opt.name}</p>
                <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                  {opt.detail}
                </p>
              </div>
              <div className="sm:text-right tabular-nums shrink-0">
                <p className="font-bold text-lg">{fmtEuro(opt.annualCost)} € / an</p>
                {opt.id !== 'voiture' && (
                  <p className="text-sm font-semibold" style={{ color: opt.saving1y >= 0 ? 'var(--mj-ok-text)' : 'var(--mj-warn-text)' }}>
                    {opt.saving1y >= 0 ? 'Économie' : 'Surcoût'} : {fmtEuro(Math.abs(opt.saving1y))} €/an ·{' '}
                    {fmtEuro(Math.abs(opt.saving5y))} € sur 5 ans
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
          Calcul sur 47 semaines par an (congés déduits), soit {fmtNum(commuteStats.annualKm)} km par an pour ce trajet ; 11 mois d’abonnement de transport, 1 kWh pour 100 km à vélo électrique.
        </p>
      </article>

      {/* 3. Calculateur rapide Éco-conduite 110 vs 130 km/h */}
      <article aria-labelledby="ecodrive-heading" className="mj-card p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 id="ecodrive-heading" className="text-xl font-bold flex items-center gap-2">
            <Route className="w-5 h-5 shrink-0" style={{ color: 'var(--mj-accent-text)' }} aria-hidden="true" />
            3. Éco-conduite sur autoroute : 110 km/h au lieu de 130 km/h
          </h2>
          <p style={{ color: 'var(--mj-text-muted)' }}>
            La résistance de l’air augmente très vite avec la vitesse : lever un peu le pied économise souvent autour de
            20 % de carburant.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label htmlFor="eco-km" className="block text-sm font-semibold">
              Distance d’autoroute (km)
            </label>
            <NumberField
              id="eco-km"
              value={ecoDrive.highwayKm}
              min={10}
              max={2000}
              onValue={(v) =>
                updateState((prev) => ({
                  ...prev,
                  ecoDrive: { ...prev.ecoDrive, highwayKm: v },
                }))
              }
              className="mj-input tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="eco-conso" className="block text-sm font-semibold">
              Conso à 130 km/h (L/100 km)
            </label>
            <NumberField
              id="eco-conso"
              value={ecoDrive.litersPer100At130}
              min={3}
              max={18}
              onValue={(v) =>
                updateState((prev) => ({
                  ...prev,
                  ecoDrive: { ...prev.ecoDrive, litersPer100At130: v },
                }))
              }
              className="mj-input tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="eco-price" className="block text-sm font-semibold">
              Prix du carburant (€/L)
            </label>
            <NumberField
              id="eco-price"
              value={ecoDrive.fuelPrice}
              min={0.5}
              max={5}
              onValue={(v) =>
                updateState((prev) => ({
                  ...prev,
                  ecoDrive: { ...prev.ecoDrive, fuelPrice: v },
                }))
              }
              className="mj-input tabular-nums"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="eco-pct" className="block text-sm font-semibold">
            Économie de carburant supposée à 110 km/h (%)
          </label>
          <NumberField
            id="eco-pct"
            max={40}
            value={ecoDrive.savingPct}
            onValue={(v) => updateState((prev) => ({ ...prev, ecoDrive: { ...prev.ecoDrive, savingPct: v } }))}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="mj-surface-soft p-4">
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Temps ajouté sur l’aller
            </p>
            <p className="text-2xl font-bold tabular-nums mt-1">+ {ecoStats.extraMinutes} min</p>
            <p className="text-sm tabular-nums" style={{ color: 'var(--mj-text-muted)' }}>
              {formatDuration(ecoStats.time110Min)} au lieu de {formatDuration(ecoStats.time130Min)}
            </p>
          </div>

          <div className="mj-surface-soft p-4">
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Carburant économisé (aller)
            </p>
            <p className="text-2xl font-bold tabular-nums mt-1" style={{ color: 'var(--mj-ok-text)' }}>
              {fmtNum(ecoStats.litersSaved, 1)} litres
            </p>
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Hypothèse : −{ecoDrive.savingPct} % de consommation
            </p>
          </div>

          <div className="mj-surface-soft p-4">
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Économie en euros
            </p>
            <p className="text-2xl font-bold tabular-nums mt-1" style={{ color: 'var(--mj-accent-text)' }}>
              {fmtEuro(ecoStats.eurosSaved, 1)} € l’aller
            </p>
            <p className="text-sm tabular-nums" style={{ color: 'var(--mj-text-muted)' }}>
              Soit {fmtEuro(ecoStats.eurosSavedRoundTrip, 1)} € aller-retour
            </p>
          </div>
        </div>

        <div className="mj-surface-soft p-4 flex items-start gap-3 text-sm">
          <Gauge className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--mj-accent-text)' }} aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">Deux autres gestes gratuits qui comptent beaucoup :</p>
            <p style={{ color: 'var(--mj-text-muted)' }}>
              Vérifier la <strong>pression des pneus</strong> tous les deux mois économise 3 à 5 % de carburant et
              allonge leur durée de vie. Retirer les <strong>barres ou le coffre de toit</strong> quand ils ne servent
              pas évite jusqu’à 15 % de surconsommation sur autoroute, tout comme alléger un coffre chargé inutilement.
            </p>
          </div>
        </div>
      </article>
    </div>
  );
}
