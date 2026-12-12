import { useMemo, useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Search,
  ShieldAlert,
  ShieldCheck,
  Square,
  Store,
  Tag,
} from 'lucide-react';
import {
  PROMISE_ENTRIES,
  RETAIL_TRAPS,
  type PromiseCategory,
  type RetailTrap,
} from '../data/consumerData';

const CATEGORIES: Array<'Toutes' | PromiseCategory> = [
  'Toutes',
  'Promesses santé',
  'Prix et promos',
  'Boutique en ligne',
  'Engagements flous',
];

interface InsuranceItem {
  id: string;
  label: string;
}

const INSURANCE_ITEMS: InsuranceItem[] = [
  { id: 'cb-standard', label: 'Carte bancaire standard' },
  { id: 'cb-haut', label: 'Carte bancaire haut de gamme (dite « premium »)' },
  { id: 'habitation', label: 'Assurance habitation multirisque' },
  { id: 'auto', label: 'Assurance auto (avec assistance)' },
  { id: 'telephone', label: 'Assurance téléphone mobile / appareil nomade' },
  { id: 'voyage', label: 'Assurance voyage ou annulation achetée séparément' },
  { id: 'extension', label: 'Extension de garantie payée en magasin (électroménager / informatique)' },
  { id: 'moyens-paiement', label: 'Assurance moyens de paiement (banque)' },
  { id: 'scolaire', label: 'Assurance scolaire / responsabilité civile séparée' },
];

interface OverlapAlert {
  id: string;
  title: string;
  explanation: string;
  action: string;
}

function TrapIllustration({ type }: { type: RetailTrap['illustrationType'] }) {
  const stroke = 'currentColor';
  switch (type) {
    case 'eye-level':
      return (
        <svg viewBox="0 0 120 72" className="w-full h-16" aria-hidden="true">
          <rect x="10" y="10" width="100" height="52" rx="6" fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.35" />
          <line x1="14" y1="26" x2="106" y2="26" stroke={stroke} strokeWidth="1.5" opacity="0.35" />
          <line x1="14" y1="44" x2="106" y2="44" stroke={stroke} strokeWidth="1.5" opacity="0.35" />
          {/* Ligne hauteur des yeux mise en valeur */}
          <rect x="24" y="29" width="22" height="12" rx="2" fill="var(--sp-accent)" opacity="0.9" />
          <rect x="52" y="29" width="22" height="12" rx="2" fill="var(--sp-accent)" opacity="0.9" />
          <rect x="80" y="29" width="18" height="12" rx="2" fill="var(--sp-accent)" opacity="0.9" />
          {/* Ligne du bas moins chère */}
          <rect x="24" y="47" width="18" height="11" rx="2" fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.7" />
          <rect x="48" y="47" width="18" height="11" rx="2" fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.7" />
          <circle cx="14" cy="35" r="3" fill="var(--sp-accent)" />
        </svg>
      );
    case 'back-store':
      return (
        <svg viewBox="0 0 120 72" className="w-full h-16" aria-hidden="true">
          <rect x="10" y="10" width="100" height="52" rx="6" fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.35" />
          <rect x="34" y="22" width="14" height="28" rx="2" fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.45" />
          <rect x="64" y="22" width="14" height="28" rx="2" fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.45" />
          <path d="M16 54 L26 54 L26 16 L55 16 L55 54 L86 54 L86 18 L98 18" fill="none" stroke="var(--sp-accent)" strokeWidth="2.2" strokeDasharray="4 3" />
          <circle cx="100" cy="18" r="5" fill="var(--sp-accent)" />
        </svg>
      );
    case 'endcap':
      return (
        <svg viewBox="0 0 120 72" className="w-full h-16" aria-hidden="true">
          <rect x="18" y="24" width="52" height="36" rx="4" fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.35" />
          <rect x="74" y="18" width="28" height="42" rx="4" fill="var(--sp-accent-soft)" stroke="var(--sp-accent)" strokeWidth="2" />
          <text x="88" y="37" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--sp-accent)">
            PROMO
          </text>
          <text x="88" y="51" textAnchor="middle" fontSize="9" fill={stroke} opacity="0.75">
            € / kg ?
          </text>
        </svg>
      );
    case 'checkout':
      return (
        <svg viewBox="0 0 120 72" className="w-full h-16" aria-hidden="true">
          <rect x="14" y="40" width="66" height="16" rx="3" fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.5" />
          <rect x="84" y="22" width="22" height="34" rx="4" fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.65" />
          <circle cx="28" cy="30" r="6" fill="var(--sp-accent)" opacity="0.85" />
          <circle cx="44" cy="30" r="6" fill="var(--sp-accent)" opacity="0.6" />
          <circle cx="60" cy="30" r="6" fill="var(--sp-accent)" opacity="0.85" />
          <line x1="20" y1="62" x2="104" y2="62" stroke={stroke} strokeWidth="1.5" opacity="0.3" />
        </svg>
      );
    case 'countdown':
      return (
        <svg viewBox="0 0 120 72" className="w-full h-16" aria-hidden="true">
          <rect x="20" y="16" width="80" height="40" rx="8" fill="var(--sp-accent-soft)" stroke="var(--sp-accent)" strokeWidth="2" />
          <text x="60" y="42" textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--sp-accent)">
            09:59
          </text>
        </svg>
      );
    case 'drip-fees':
      return (
        <svg viewBox="0 0 120 72" className="w-full h-16" aria-hidden="true">
          <rect x="24" y="10" width="72" height="52" rx="6" fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.45" />
          <line x1="34" y1="24" x2="72" y2="24" stroke={stroke} strokeWidth="2" opacity="0.5" />
          <line x1="34" y1="35" x2="66" y2="35" stroke={stroke} strokeWidth="2" opacity="0.5" />
          <text x="86" y="48" textAnchor="end" fontSize="11" fontWeight="700" fill="var(--sp-accent)">
            +14,90 €
          </text>
          <line x1="34" y1="53" x2="86" y2="53" stroke="var(--sp-accent)" strokeWidth="2" />
        </svg>
      );
    case 'prechecked':
      return (
        <svg viewBox="0 0 120 72" className="w-full h-16" aria-hidden="true">
          <rect x="18" y="16" width="84" height="40" rx="8" fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.4" />
          <rect x="28" y="27" width="18" height="18" rx="4" fill="var(--sp-accent)" />
          <path d="M32 36 L36 40 L43 32" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="54" y1="33" x2="90" y2="33" stroke={stroke} strokeWidth="2" opacity="0.65" />
          <line x1="54" y1="41" x2="78" y2="41" stroke={stroke} strokeWidth="2" opacity="0.4" />
        </svg>
      );
    case 'comparator':
      return (
        <svg viewBox="0 0 120 72" className="w-full h-16" aria-hidden="true">
          <rect x="16" y="12" width="88" height="16" rx="4" fill="var(--sp-accent-soft)" stroke="var(--sp-accent)" strokeWidth="1.8" />
          <text x="24" y="23" fontSize="8.5" fontWeight="700" fill="var(--sp-accent)">
            1er · Sponsorisé
          </text>
          <rect x="16" y="33" width="88" height="12" rx="3" fill="none" stroke={stroke} strokeWidth="1.4" opacity="0.45" />
          <rect x="16" y="50" width="88" height="12" rx="3" fill="none" stroke={stroke} strokeWidth="1.4" opacity="0.45" />
        </svg>
      );
  }
}

export default function PromessesModule() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Toutes' | PromiseCategory>('Toutes');
  const [expandedTrapId, setExpandedTrapId] = useState<string | null>(RETAIL_TRAPS[0].id);
  const [checkedInsurances, setCheckedInsurances] = useState<string[]>([]);

  const filteredPromises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PROMISE_ENTRIES.filter((entry) => {
      const catOk = selectedCategory === 'Toutes' || entry.category === selectedCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        entry.formula.toLowerCase().includes(q) ||
        entry.wantsYouToBelieve.toLowerCase().includes(q) ||
        entry.reality.toLowerCase().includes(q) ||
        entry.reflex.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory]);

  const toggleInsurance = (id: string) => {
    setCheckedInsurances((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const overlaps = useMemo<OverlapAlert[]>(() => {
    const has = (id: string) => checkedInsurances.includes(id);
    const list: OverlapAlert[] = [];

    if (has('cb-haut') && has('voyage')) {
      list.push({
        id: 'cb-voyage',
        title: 'Carte bancaire haut de gamme + Assurance voyage séparée',
        explanation:
          'Les cartes bancaires haut de gamme incluent souvent une assurance annulation, bagages et rapatriement lorsque vous réglez le voyage avec cette carte.',
        action:
          'Vérifiez la notice de votre carte bancaire (plafonds et délais) avant de payer une assurance voyage supplémentaire.',
      });
    }

    if (has('cb-standard') && has('voyage')) {
      list.push({
        id: 'cb-std-voyage',
        title: 'Carte bancaire standard + Assistance rapatriement',
        explanation:
          'Même une carte bancaire classique comprend généralement une assistance médicale et rapatriement à l’étranger (sans annulation).',
        action:
          'Vérifiez ce qui est déjà inclus dans votre carte et votre mutuelle avant de payer un forfait assistance complet.',
      });
    }

    if (has('habitation') && has('telephone')) {
      list.push({
        id: 'hab-tel',
        title: 'Assurance habitation + Assurance téléphone mobile',
        explanation:
          'Certains contrats d’assurance habitation (ou options « appareils nomades ») couvrent déjà la casse ou le vol des téléphones et tablettes du foyer.',
        action:
          'Relisez votre contrat habitation : vous payez peut-être 10 à 18 €/mois pour un téléphone déjà garanti ou soumis à de lourdes franchises.',
      });
    }

    if (has('extension')) {
      list.push({
        id: 'ext-legale',
        title: 'Extension de garantie magasin + Garantie légale gratuite (2 ans)',
        explanation:
          'En France, tout appareil neuf vendu par un professionnel est couvert gratuitement pendant 2 ans par la garantie légale de conformité.',
        action:
          'Ne payez jamais une extension pour les 2 premières années. Vérifiez aussi si votre carte bancaire haut de gamme ne prolonge pas déjà la garantie constructeur.',
      });
    }

    if (has('moyens-paiement')) {
      list.push({
        id: 'moyens-loi',
        title: 'Assurance moyens de paiement + Protection légale bancaire',
        explanation:
          'En cas de fraude ou d’utilisation sans autorisation de votre carte bancaire, la loi impose déjà à votre banque de vous rembourser (hors négligence grave).',
        action:
          'Vérifiez si l’assurance moyens de paiement facturée chaque année vous apporte un réel plus (clés, papiers) qui n’est pas déjà dans votre assurance habitation.',
      });
    }

    if (has('habitation') && has('scolaire')) {
      list.push({
        id: 'hab-scol',
        title: 'Assurance habitation + Assurance scolaire / responsabilité civile',
        explanation:
          'Votre assurance habitation inclut presque toujours la responsabilité civile familiale pour tous les membres du foyer.',
        action:
          'Seule la garantie « individuelle accident » peut manquer pour les sorties facultatives : comparez avant de payer un contrat séparé complet.',
      });
    }

    if (has('auto') && has('cb-haut')) {
      list.push({
        id: 'auto-location',
        title: 'Carte bancaire haut de gamme + Rachat de franchise voiture de location',
        explanation:
          'Les cartes haut de gamme couvrent souvent le vol et les dommages des voitures de location payées avec la carte.',
        action:
          'En cas de location de véhicule, vérifiez la notice de votre carte avant d’accepter l’assurance quotidienne coûteuse au comptoir.',
      });
    }

    return list;
  }, [checkedInsurances]);

  return (
    <div className="space-y-8">
      {/* 1. Décodeur de promesses marketing et santé */}
      <section aria-labelledby="titre-decodeur-promesses" className="sp-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--sp-accent-soft)', color: 'var(--sp-accent-text)' }}
            aria-hidden="true"
          >
            <Tag className="h-5 w-5" />
          </div>
          <div>
            <h2 id="titre-decodeur-promesses" className="text-xl sm:text-2xl font-bold leading-snug">
              Décodeur de promesses commerciales et santé
            </h2>
            <p className="mt-1 text-base" style={{ color: 'var(--sp-text-muted)' }}>
              {PROMISE_ENTRIES.length} formules courantes décryptées en français clair, sans détour.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          <div className="relative">
            <Search
              className="h-5 w-5 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--sp-text-muted)' }}
              aria-hidden="true"
            />
            <label htmlFor="search-promises" className="sr-only">
              Rechercher une formule commerciale
            </label>
            <input
              id="search-promises"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un slogan (ex. immunité, gratuit, stock, engagement...)"
              className="sp-input !pl-11"
            />
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par catégorie">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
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
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-4 text-sm sp-tabular" style={{ color: 'var(--sp-text-muted)' }}>
          {filteredPromises.length} formule{filteredPromises.length > 1 ? 's' : ''} affichée{filteredPromises.length > 1 ? 's' : ''}
        </p>

        {filteredPromises.length === 0 ? (
          <p className="mt-4 sp-surface-muted p-5 text-base text-center" style={{ color: 'var(--sp-text-muted)' }}>
            Aucune formule ne correspond à cette recherche. Essayez un mot plus court ou sélectionnez « Toutes ».
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredPromises.map((entry) => (
              <article key={entry.id} className="sp-surface-muted p-4 sm:p-5 flex flex-col gap-2.5">
                <div className="text-xs font-semibold" style={{ color: 'var(--sp-accent-text)' }}>
                  {entry.category}
                </div>
                <h3 className="text-lg font-bold leading-snug">{entry.formula}</h3>
                <div className="space-y-2 text-sm sm:text-base">
                  <p>
                    <strong style={{ color: 'var(--sp-text)' }}>Ce qu’on veut vous faire croire : </strong>
                    <span style={{ color: 'var(--sp-text-muted)' }}>{entry.wantsYouToBelieve}</span>
                  </p>
                  <p>
                    <strong style={{ color: 'var(--sp-text)' }}>La réalité : </strong>
                    <span>{entry.reality}</span>
                  </p>
                  <p
                    className="pt-2 border-t font-medium"
                    style={{ borderColor: 'var(--sp-border)', color: 'var(--sp-safe-text)' }}
                  >
                    Réflexe malin : {entry.reflex}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 2. Carte interactive des 8 pièges du supermarché et des sites marchands */}
      <section aria-labelledby="titre-pieges-rayons" className="sp-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--sp-accent-soft)', color: 'var(--sp-accent-text)' }}
            aria-hidden="true"
          >
            <Store className="h-5 w-5" />
          </div>
          <div>
            <h2 id="titre-pieges-rayons" className="text-xl sm:text-2xl font-bold leading-snug">
              Les 8 pièges du supermarché et des sites marchands
            </h2>
            <p className="mt-1 text-base" style={{ color: 'var(--sp-text-muted)' }}>
              Touchez une carte pour voir comment le piège fonctionne et la parade simple à adopter.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {RETAIL_TRAPS.map((trap) => {
            const isOpen = expandedTrapId === trap.id;
            return (
              <div
                key={trap.id}
                className="sp-surface-muted overflow-hidden flex flex-col"
                style={
                  isOpen
                    ? { borderColor: 'var(--sp-accent)' }
                    : undefined
                }
              >
                <button
                  type="button"
                  onClick={() => setExpandedTrapId(isOpen ? null : trap.id)}
                  aria-expanded={isOpen}
                  className="w-full p-4 text-left flex flex-col gap-3 min-h-[48px] cursor-pointer"
                >
                  <div
                    className="w-full rounded-lg p-2"
                    style={{ backgroundColor: 'var(--sp-surface)' }}
                  >
                    <TrapIllustration type={trap.illustrationType} />
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold" style={{ color: 'var(--sp-accent-text)' }}>
                        {trap.place}
                      </span>
                      <h3 className="text-base font-bold leading-snug mt-0.5">{trap.title}</h3>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-5 w-5 shrink-0 mt-1" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-5 w-5 shrink-0 mt-1" aria-hidden="true" />
                    )}
                  </div>
                </button>
                {isOpen && (
                  <div
                    className="px-4 pb-4 pt-2 border-t text-sm space-y-2"
                    style={{ borderColor: 'var(--sp-border)' }}
                  >
                    <p>{trap.mechanism}</p>
                    <p className="font-semibold" style={{ color: 'var(--sp-safe-text)' }}>
                      Parade : {trap.defense}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Détecteur d'assurances doublons */}
      <section aria-labelledby="titre-doublons" className="sp-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--sp-accent-soft)', color: 'var(--sp-accent-text)' }}
            aria-hidden="true"
          >
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h2 id="titre-doublons" className="text-xl sm:text-2xl font-bold leading-snug">
              Détecteur d’assurances payées en double
            </h2>
            <p className="mt-1 text-base" style={{ color: 'var(--sp-text-muted)' }}>
              Cochez ce que vous possédez déjà : l’outil repère les doublons fréquents à vérifier dans vos contrats.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {INSURANCE_ITEMS.map((item) => {
            const checked = checkedInsurances.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleInsurance(item.id)}
                aria-pressed={checked}
                className="min-h-[52px] px-4 py-3 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer"
                style={
                  checked
                    ? {
                        backgroundColor: 'var(--sp-accent-soft)',
                        borderColor: 'var(--sp-accent)',
                      }
                    : {
                        backgroundColor: 'var(--sp-surface)',
                        borderColor: 'var(--sp-border-strong)',
                      }
                }
              >
                {checked ? (
                  <CheckSquare
                    className="h-5 w-5 shrink-0"
                    style={{ color: 'var(--sp-accent-text)' }}
                    aria-hidden="true"
                  />
                ) : (
                  <Square
                    className="h-5 w-5 shrink-0"
                    style={{ color: 'var(--sp-text-muted)' }}
                    aria-hidden="true"
                  />
                )}
                <span className="text-sm sm:text-base font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-6">
          {overlaps.length === 0 ? (
            <div
              className="rounded-xl p-4 sm:p-5 border flex items-center gap-3"
              style={{
                backgroundColor: 'var(--sp-safe-bg)',
                borderColor: 'var(--sp-safe-border)',
              }}
            >
              <ShieldCheck
                className="h-6 w-6 shrink-0"
                style={{ color: 'var(--sp-safe-text)' }}
                aria-hidden="true"
              />
              <p className="text-base">
                Aucun doublon évident détecté parmi les éléments cochés. Pensez tout de même à relire vos contrats une fois par an.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <h3 className="font-bold text-base sm:text-lg" style={{ color: 'var(--sp-accent-text)' }}>
                {overlaps.length} point{overlaps.length > 1 ? 's' : ''} de doublon fréquent à vérifier :
              </h3>
              {overlaps.map((alert) => (
                <article
                  key={alert.id}
                  className="rounded-xl p-4 sm:p-5 border"
                  style={{
                    backgroundColor: 'var(--sp-warn-bg)',
                    borderColor: 'var(--sp-warn-border)',
                  }}
                >
                  <h4 className="font-bold text-base" style={{ color: 'var(--sp-warn-text)' }}>
                    {alert.title}
                  </h4>
                  <p className="mt-1 text-sm sm:text-base">{alert.explanation}</p>
                  <p className="mt-2 text-sm sm:text-base font-semibold">
                    À faire : {alert.action}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
