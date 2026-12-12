import { NumberField } from './NumberField';
import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, Scale, ShieldAlert, Wrench } from 'lucide-react';
import { REPAIR_BONUS_CATEGORIES, REPAIR_DIAGNOSTICS } from '../data/maisonData';

const fmtEuro = (val: number) =>
  val.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

export function ModuleReparer() {
  // 1. Diagnostic 5 pannes simples
  const [selectedDiagId, setSelectedDiagId] = useState<string>(REPAIR_DIAGNOSTICS[0].id);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

  // 2. Arbitre Réparer ou racheter
  const [categoryId, setCategoryId] = useState<string>(REPAIR_BONUS_CATEGORIES[0].id);
  const [ageYears, setAgeYears] = useState<number>(5);
  const [newPrice, setNewPrice] = useState<number>(480);
  const [repairQuote, setRepairQuote] = useState<number>(150);
  const [showBonusTable, setShowBonusTable] = useState<boolean>(false);

  // 3. Comparateur 10 ans
  const [cheapPrice, setCheapPrice] = useState<number>(55);
  const [cheapLifespan, setCheapLifespan] = useState<number>(2.5);
  const [durablePrice, setDurablePrice] = useState<number>(145);
  const [durableLifespan, setDurableLifespan] = useState<number>(10);
  const [durableRepairCost, setDurableRepairCost] = useState<number>(25);

  const activeDiagnostic = useMemo(
    () => REPAIR_DIAGNOSTICS.find((item) => item.id === selectedDiagId) || REPAIR_DIAGNOSTICS[0],
    [selectedDiagId],
  );

  const activeBonus = useMemo(
    () => REPAIR_BONUS_CATEGORIES.find((item) => item.id === categoryId) || REPAIR_BONUS_CATEGORIES[0],
    [categoryId],
  );

  // Calcul Arbitre Réparer ou Racheter
  const decision = useMemo(() => {
    const safeNew = Math.max(1, newPrice);
    const safeQuote = Math.max(0, repairQuote);
    const base = activeBonus.id === 'vae' && safeQuote >= 120 ? 30 : activeBonus.bonusEuro;
    const appliedBonus = safeQuote >= activeBonus.minInvoice ? Math.min(base, safeQuote) : 0;
    const realRepairCost = Math.max(0, safeQuote - appliedBonus);
    const repairRatio = realRepairCost / safeNew;

    // Coût annualisé comparé sur les 5 prochaines années :
    // - Réparation : étalée sur 5 ans (ou la durée de vie restante estimée si l'appareil est très âgé, min 2 ans)
    const remainingAfterRepair = Math.max(2, Math.min(5, Math.max(3, activeBonus.typicalLifespanYears - ageYears + 2)));
    const repairAnnual5y = realRepairCost / remainingAfterRepair;

    // - Appareil neuf : prix neuf lissé sur sa durée de vie typique (plafonné au budget sur 5 ans)
    const newAnnual5y = safeNew / Math.min(activeBonus.typicalLifespanYears, 8);

    const ageRatio = ageYears / activeBonus.typicalLifespanYears;

    let level: 'reparer' | 'reflechir' | 'remplacer';
    let title: string;
    let explanation: string;

    if (realRepairCost <= safeNew * 0.35 && ageRatio < 0.85) {
      level = 'reparer';
      title = 'Réparer vaut clairement le coup';
      explanation = `${appliedBonus > 0 ? `Après déduction du Bonus Réparation (${appliedBonus} €), la` : 'La'} réparation revient à ${Math.round(
        repairRatio * 100,
      )} % du prix d’un appareil neuf. Vous prolongez un appareil que vous connaissez déjà tout en évitant un gros achat.`;
    } else if (realRepairCost <= safeNew * 0.55 && ageRatio <= 1.05) {
      level = 'reflechir';
      title = 'À réfléchir selon l’état général';
      explanation = `La réparation représente ${Math.round(
        repairRatio * 100,
      )} % du prix neuf. Si le reste de l’appareil fonctionne bien (joints, carrosserie, pas d’autre faiblesse), réparer reste souvent une bonne option.`;
    } else {
      level = 'remplacer';
      title = 'Remplacement plus raisonnable (en privilégiant un modèle simple et réparable)';
      explanation = `Compte tenu de l’âge (${ageYears} ans) et du coût réel de réparation (${fmtEuro(
        realRepairCost,
      )} €), un remplacement devient plus cohérent. Visez un modèle simple avec un bon indice de réparabilité et pensez au réemploi ou à la reprise en magasin.`;
    }

    return {
      appliedBonus,
      realRepairCost,
      repairRatioPct: Math.round(repairRatio * 100),
      remainingAfterRepair,
      repairAnnual5y,
      newAnnual5y,
      level,
      title,
      explanation,
    };
  }, [activeBonus, ageYears, newPrice, repairQuote]);

  // Calcul Comparateur 10 ans
  const tenYearCalc = useMemo(() => {
    const safeCheapLife = Math.max(0.5, cheapLifespan);
    const safeDurableLife = Math.max(1, durableLifespan);
    const cheapPurchases = Math.ceil(10 / safeCheapLife);
    const cheapTotal = cheapPurchases * Math.max(0, cheapPrice);

    const durablePurchases = Math.ceil(10 / safeDurableLife);
    const durableTotal = durablePurchases * Math.max(0, durablePrice) + Math.max(0, durableRepairCost);

    const savings = cheapTotal - durableTotal;
    const avoidedTrash = Math.max(0, cheapPurchases - durablePurchases);

    return {
      cheapPurchases,
      cheapTotal,
      durablePurchases,
      durableTotal,
      savings,
      avoidedTrash,
    };
  }, [cheapPrice, cheapLifespan, durablePrice, durableLifespan, durableRepairCost]);

  const toggleStep = (stepKey: string) => {
    setCheckedSteps((prev) => ({ ...prev, [stepKey]: !prev[stepKey] }));
  };

  return (
    <div className="space-y-8">
      {/* 1. Diagnostic 5 pannes simples */}
      <article aria-labelledby="diag-heading" className="mj-card p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 id="diag-heading" className="text-xl font-bold flex items-center gap-2">
            <Wrench className="w-5 h-5 shrink-0" style={{ color: 'var(--mj-accent-text)' }} aria-hidden="true" />
            1. 5 vérifications simples avant d’appeler un dépanneur
          </h2>
          <p style={{ color: 'var(--mj-text-muted)' }}>
            Beaucoup de pannes viennent d’un filtre encrassé, d’un peu de tartre ou d’une sécurité enclenchée.
          </p>
        </div>

        {/* Encadré de sécurité permanent */}
        <div
          role="note"
          className="p-4 rounded-xl border flex items-start gap-3"
          style={{
            backgroundColor: 'var(--mj-alert-bg)',
            borderColor: 'var(--mj-alert-border)',
            color: 'var(--mj-alert-text)',
          }}
        >
          <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 text-sm">
            <p className="font-bold">Consigne de sécurité avant de commencer</p>
            <p>
              Débranchez toujours la prise électrique (et fermez le robinet d’eau si besoin) avant toute vérification ou
              nettoyage. N’ouvrez jamais un micro-ondes ni aucun appareil resté sous tension.
            </p>
          </div>
        </div>

        {/* Sélecteur des 10 appareils */}
        <div className="space-y-2">
          <label htmlFor="diag-select" className="block font-semibold">
            Choisissez votre appareil ({REPAIR_DIAGNOSTICS.length} appareils disponibles)
          </label>
          <select
            id="diag-select"
            value={selectedDiagId}
            onChange={(e) => setSelectedDiagId(e.target.value)}
            className="mj-input"
          >
            {REPAIR_DIAGNOSTICS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        {activeDiagnostic.extraWarning && (
          <div
            className="p-4 rounded-xl border flex items-start gap-3 text-sm"
            style={{
              backgroundColor: 'var(--mj-warn-bg)',
              borderColor: 'var(--mj-warn-border)',
              color: 'var(--mj-warn-text)',
            }}
          >
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="font-medium">{activeDiagnostic.extraWarning}</p>
          </div>
        )}

        {/* Liste des 5 vérifications */}
        <ol className="space-y-3">
          {activeDiagnostic.checks.map((check, idx) => {
            const key = `${activeDiagnostic.id}-${idx}`;
            const done = !!checkedSteps[key];
            return (
              <li key={key} className="mj-surface-soft p-3.5">
                <label className="flex items-start gap-3 cursor-pointer min-h-[48px]">
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => toggleStep(key)}
                    className="mt-1 w-6 h-6 shrink-0 accent-[#C2410C] cursor-pointer"
                  />
                  <span className="space-y-0.5">
                    <span className={`block font-semibold ${done ? 'line-through opacity-70' : ''}`}>
                      {idx + 1}. {check.title}
                    </span>
                    <span className="block text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                      {check.detail}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ol>
      </article>

      {/* 2. Arbitre chiffré Réparer ou racheter ? */}
      <article aria-labelledby="arbitre-heading" className="mj-card p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 id="arbitre-heading" className="text-xl font-bold flex items-center gap-2">
            <Scale className="w-5 h-5 shrink-0" style={{ color: 'var(--mj-accent-text)' }} aria-hidden="true" />
            2. Arbitre chiffré « Réparer ou racheter ? »
          </h2>
          <p style={{ color: 'var(--mj-text-muted)' }}>
            Comparez honnêtement un devis de réparation (avec le Bonus Réparation français) face à un appareil neuf.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="bonus-cat-select" className="block font-semibold">
              Type d’appareil
            </label>
            <select
              id="bonus-cat-select"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mj-input"
            >
              {REPAIR_BONUS_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}{cat.bonusEuro > 0 ? ` (bonus ${cat.bonusEuro} €)` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="age-input" className="block font-semibold">
              Âge approximatif (années)
            </label>
            <NumberField
              id="age-input"
              value={ageYears}
              min={0}
              max={40}
              onValue={(v) => setAgeYears(v)}
              className="mj-input tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="new-price-input" className="block font-semibold">
              Prix d’un appareil neuf équivalent (€)
            </label>
            <NumberField
              id="new-price-input"
              value={newPrice}
              min={10}
              max={10000}
              onValue={(v) => setNewPrice(v)}
              className="mj-input tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="quote-input" className="block font-semibold">
              Montant du devis de réparation (€)
            </label>
            <NumberField
              id="quote-input"
              value={repairQuote}
              min={0}
              max={5000}
              onValue={(v) => setRepairQuote(v)}
              className="mj-input tabular-nums"
            />
          </div>
        </div>

        {/* Chiffres clés */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="mj-surface-soft p-4">
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Bonus Réparation déduit
            </p>
            <p className="text-2xl font-bold tabular-nums mt-1" style={{ color: 'var(--mj-ok-text)' }}>
              − {fmtEuro(decision.appliedBonus)} €
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--mj-text-muted)' }}>
              Chez un réparateur labellisé QualiRépar
            </p>
          </div>

          <div className="mj-surface-soft p-4">
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Coût réel de la réparation
            </p>
            <p className="text-2xl font-bold tabular-nums mt-1" style={{ color: 'var(--mj-accent-text)' }}>
              {fmtEuro(decision.realRepairCost)} €
            </p>
            <p className="text-xs tabular-nums mt-1" style={{ color: 'var(--mj-text-muted)' }}>
              Soit {decision.repairRatioPct} % du prix neuf
            </p>
          </div>

          <div className="mj-surface-soft p-4">
            <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
              Coût étalé par an
            </p>
            <p className="text-lg font-bold tabular-nums mt-1">
              Réparer : ~{fmtEuro(decision.repairAnnual5y)} €/an
            </p>
            <p className="text-sm tabular-nums" style={{ color: 'var(--mj-text-muted)' }}>
              Neuf équivalent : ~{fmtEuro(decision.newAnnual5y)} €/an
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--mj-text-muted)' }}>
              Hypothèse : réparation étalée sur {decision.remainingAfterRepair} ans, neuf sur {Math.min(activeBonus.typicalLifespanYears, 8)} ans
            </p>
          </div>
        </div>

        {/* Verdict en 3 niveaux (icône + libellé + couleur accessible) */}
        <div
          className="p-4 sm:p-5 rounded-xl border flex items-start gap-3"
          style={
            decision.level === 'reparer'
              ? {
                  backgroundColor: 'var(--mj-ok-bg)',
                  borderColor: 'var(--mj-ok-border)',
                  color: 'var(--mj-ok-text)',
                }
              : decision.level === 'reflechir'
                ? {
                    backgroundColor: 'var(--mj-warn-bg)',
                    borderColor: 'var(--mj-warn-border)',
                    color: 'var(--mj-warn-text)',
                  }
                : {
                    backgroundColor: 'var(--mj-alert-bg)',
                    borderColor: 'var(--mj-alert-border)',
                    color: 'var(--mj-alert-text)',
                  }
          }
        >
          {decision.level === 'reparer' && <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />}
          {decision.level === 'reflechir' && <Scale className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />}
          {decision.level === 'remplacer' && <RefreshCw className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />}
          <div className="space-y-1">
            <p className="font-bold text-lg">{decision.title}</p>
            <p className="text-sm">{decision.explanation}</p>
          </div>
        </div>

        {/* Tableau récapitulatif Bonus Réparation */}
        <div>
          <button
            type="button"
            onClick={() => setShowBonusTable((prev) => !prev)}
            className="mj-btn-secondary w-full sm:w-auto"
            aria-expanded={showBonusTable}
          >
            {showBonusTable
              ? 'Masquer le tableau du Bonus Réparation'
              : 'Voir le tableau des appareils éligibles au Bonus Réparation'}
          </button>

          {showBonusTable && (
            <div className="mt-4">
              <table className="w-full table-fixed text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b" style={{ borderColor: 'var(--mj-border-strong)' }}>
                    <th className="py-2.5 pr-3 font-semibold">Appareil</th>
                    <th className="py-2.5 w-20 font-semibold text-right">Bonus</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--mj-border)' }}>
                  {REPAIR_BONUS_CATEGORIES.map((cat) => (
                    <tr key={cat.id}>
                      <td className="py-2.5 pr-3 break-words">
                        <span className="block font-medium">{cat.label}</span>
                        <span className="block" style={{ color: 'var(--mj-text-muted)' }}>
                          {cat.qualireparNote}
                        </span>
                      </td>
                      <td className="py-2.5 text-right font-bold tabular-nums align-top">
                        {cat.bonusEuro > 0 ? `${cat.bonusEuro} €` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-xs mt-3" style={{ color: 'var(--mj-text-muted)' }}>
                Montants indicatifs de la grille d’avril 2026 (label-qualirepar.fr), pour un appareil hors garantie chez un
                réparateur labellisé QualiRépar. Ils peuvent changer : vérifiez avant de confier l’appareil.
              </p>
            </div>
          )}
        </div>
      </article>

      {/* 3. Comparateur Objet simple durable vs objet pas cher sur 10 ans */}
      <article aria-labelledby="comparateur-10ans-heading" className="mj-card p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 id="comparateur-10ans-heading" className="text-xl font-bold">
            3. Comparateur sur 10 ans : objet pas cher ou objet durable ?
          </h2>
          <p style={{ color: 'var(--mj-text-muted)' }}>
            Un objet bon marché remplacé souvent revient parfois plus cher qu’un modèle simple qui tient dix ans.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Colonne 1 : Premier prix */}
          <div className="mj-surface-soft p-4 space-y-3">
            <h3 className="font-bold text-base">Option A : Objet premier prix</h3>
            <div className="space-y-1">
              <label htmlFor="cheap-price" className="block text-sm font-medium">
                Prix d’achat (€)
              </label>
              <NumberField
                id="cheap-price"
                value={cheapPrice}
                min={1}
              onValue={(v) => setCheapPrice(v)}
                className="mj-input tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="cheap-life" className="block text-sm font-medium">
                Durée de vie moyenne (années)
              </label>
              <NumberField
                id="cheap-life"
                value={cheapLifespan}
                min={0.5}
              max={15}
              onValue={(v) => setCheapLifespan(v)}
                className="mj-input tabular-nums"
              />
            </div>
            <div className="pt-2 border-t" style={{ borderColor: 'var(--mj-border)' }}>
              <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                {tenYearCalc.cheapPurchases} achat(s) sur 10 ans
              </p>
              <p className="text-2xl font-bold tabular-nums">{fmtEuro(tenYearCalc.cheapTotal)} €</p>
            </div>
          </div>

          {/* Colonne 2 : Durable et réparable */}
          <div className="mj-surface-soft p-4 space-y-3">
            <h3 className="font-bold text-base">Option B : Objet simple et réparable</h3>
            <div className="space-y-1">
              <label htmlFor="durable-price" className="block text-sm font-medium">
                Prix d’achat (€)
              </label>
              <NumberField
                id="durable-price"
                value={durablePrice}
                min={1}
              onValue={(v) => setDurablePrice(v)}
                className="mj-input tabular-nums"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label htmlFor="durable-life" className="block text-sm font-medium">
                  Durée (ans)
                </label>
                <NumberField
                  id="durable-life"
                  value={durableLifespan}
                  min={1}
              max={25}
              onValue={(v) => setDurableLifespan(v)}
                  className="mj-input tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="durable-repair" className="block text-sm font-medium">
                  Entretien (€)
                </label>
                <NumberField
                  id="durable-repair"
                  value={durableRepairCost}
                  min={0}
              onValue={(v) => setDurableRepairCost(v)}
                  className="mj-input tabular-nums"
                />
              </div>
            </div>
            <div className="pt-2 border-t" style={{ borderColor: 'var(--mj-border)' }}>
              <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                {tenYearCalc.durablePurchases} achat(s) + entretien sur 10 ans
              </p>
              <p className="text-2xl font-bold tabular-nums" style={{ color: 'var(--mj-accent-text)' }}>
                {fmtEuro(tenYearCalc.durableTotal)} €
              </p>
            </div>
          </div>
        </div>

        <div
          className="p-4 rounded-xl border text-sm"
          style={{
            backgroundColor: tenYearCalc.savings >= 0 ? 'var(--mj-ok-bg)' : 'var(--mj-surface-soft)',
            borderColor: tenYearCalc.savings >= 0 ? 'var(--mj-ok-border)' : 'var(--mj-border)',
            color: tenYearCalc.savings >= 0 ? 'var(--mj-ok-text)' : 'var(--mj-text)',
          }}
        >
          {tenYearCalc.savings > 0 ? (
            <p className="font-semibold">
              Sur 10 ans, le modèle simple et durable vous fait économiser {fmtEuro(tenYearCalc.savings)} €
              {tenYearCalc.avoidedTrash > 0
                ? ` et évite de jeter ${tenYearCalc.avoidedTrash} appareil(s) en déchetterie.`
                : '.'}
            </p>
          ) : tenYearCalc.savings === 0 ? (
            <p className="font-semibold">
              Les deux options coûtent exactement la même somme sur 10 ans, mais l’option durable évite de racheter et
              jeter plusieurs fois.
            </p>
          ) : (
            <p className="font-semibold">
              Dans ce cas précis, l’option B coûte {fmtEuro(Math.abs(tenYearCalc.savings))} € de plus sur 10 ans —
              vérifiez si une version d’occasion ou reconditionnée offre un meilleur équilibre.
            </p>
          )}
        </div>
      </article>
    </div>
  );
}
