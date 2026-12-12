import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Droplets,
  HeartHandshake,
  PhoneCall,
  ShieldCheck,
  Snowflake,
  Sun,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { EMERGENCY_KIT_ITEMS, SUMMER_ROUTINE_SLOTS, WINTER_AUDIT_ITEMS } from '../data/maisonData';
import { MaisonJusteState } from '../types';

interface Props {
  state: MaisonJusteState;
  updateState: (updater: (prev: MaisonJusteState) => MaisonJusteState) => void;
  onNotify: (message: string) => void;
}

type MaisonSubTab = 'hiver' | 'ete' | 'serenite';

function formatCallStamp(iso: string): string {
  try {
    const d = new Date(iso);
    const today = new Date();
    const isSameDay =
      d.getFullYear() === today.getFullYear() &&
      d.getMonth() === today.getMonth() &&
      d.getDate() === today.getDate();
    const time = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    if (isSameDay) {
      return `Appelé aujourd’hui à ${time}`;
    }
    const date = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
    return `Dernier appel le ${date} à ${time}`;
  } catch {
    return 'Appel enregistré';
  }
}

export function ModuleMaison({ state, updateState, onNotify }: Props) {
  const [subTab, setSubTab] = useState<MaisonSubTab>('hiver');
  const [contactName, setContactName] = useState('');
  const [contactNote, setContactNote] = useState('');

  const winterDoneCount = useMemo(
    () => WINTER_AUDIT_ITEMS.filter((item) => state.winterAudit[item.id]).length,
    [state.winterAudit],
  );

  const kitDoneCount = useMemo(
    () => EMERGENCY_KIT_ITEMS.filter((item) => state.emergencyKit[item.id]).length,
    [state.emergencyKit],
  );
  const kitPercent = Math.round((kitDoneCount / EMERGENCY_KIT_ITEMS.length) * 100);

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = contactName.trim();
    if (!trimmed) return;
    updateState((prev) => ({
      ...prev,
      seniorContacts: [
        ...prev.seniorContacts,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: trimmed,
          note: contactNote.trim(),
          lastCallIso: null,
        },
      ],
    }));
    setContactName('');
    setContactNote('');
    onNotify(`${trimmed} a été ajouté à votre veille proches.`);
  };

  const handleMarkCalled = (id: string, name: string) => {
    updateState((prev) => ({
      ...prev,
      seniorContacts: prev.seniorContacts.map((c) =>
        c.id === id ? { ...c, lastCallIso: new Date().toISOString() } : c,
      ),
    }));
    onNotify(`Appel du jour enregistré pour ${name}.`);
  };

  const handleDeleteContact = (id: string) => {
    updateState((prev) => ({
      ...prev,
      seniorContacts: prev.seniorContacts.filter((c) => c.id !== id),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Sous-navigation Hiver / Été / Sérénité */}
      <div
        role="tablist"
        aria-label="Saisons et imprévus de la maison"
        className="grid grid-cols-3 gap-1 sm:gap-2 p-1 sm:p-1.5 rounded-2xl border"
        style={{ backgroundColor: 'var(--mj-surface-soft)', borderColor: 'var(--mj-border)' }}
      >
        {(
          [
            { id: 'hiver', label: 'Hiver', Icon: Snowflake },
            { id: 'ete', label: 'Été', Icon: Sun },
            { id: 'serenite', label: 'Sérénité', Icon: ShieldCheck },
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
                  ? {
                      backgroundColor: 'var(--mj-accent)',
                      color: 'var(--mj-on-accent)',
                    }
                  : {
                      backgroundColor: 'transparent',
                      color: 'var(--mj-text)',
                    }
              }
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 max-w-full">{label}</span>
            </button>
          );
        })}
      </div>

      {/* SOUS-ONGLET HIVER */}
      {subTab === 'hiver' && (
        <div className="space-y-6">
          <article aria-labelledby="hiver-audit-heading" className="mj-card p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="space-y-1">
                <h2 id="hiver-audit-heading" className="text-xl font-bold">
                  Chasse aux courants d’air pièce par pièce
                </h2>
                <p style={{ color: 'var(--mj-text-muted)' }}>
                  Des gestes simples et peu coûteux qui améliorent vite le confort sans gros travaux.
                </p>
              </div>
              <p className="font-bold tabular-nums shrink-0" style={{ color: 'var(--mj-accent-text)' }}>
                {winterDoneCount} / {WINTER_AUDIT_ITEMS.length} vérifiés
              </p>
            </div>

            <div className="space-y-3">
              {WINTER_AUDIT_ITEMS.map((item) => {
                const checked = !!state.winterAudit[item.id];
                return (
                  <label
                    key={item.id}
                    className="mj-surface-soft p-4 flex items-start gap-3 cursor-pointer min-h-[48px]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        updateState((prev) => ({
                          ...prev,
                          winterAudit: { ...prev.winterAudit, [item.id]: !checked },
                        }))
                      }
                      className="mt-1 w-6 h-6 shrink-0 accent-[#C2410C] cursor-pointer"
                    />
                    <span className="space-y-1">
                      <span className="block text-sm font-semibold" style={{ color: 'var(--mj-accent-text)' }}>
                        {item.room} · Budget indicatif : {item.budget}
                      </span>
                      <span className={`block font-bold ${checked ? 'line-through opacity-70' : ''}`}>
                        {item.title}
                      </span>
                      <span className="block text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                        {item.tip}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </article>

          <article aria-labelledby="ordre-travaux-heading" className="mj-card p-5 sm:p-6 space-y-4">
            <h2 id="ordre-travaux-heading" className="text-xl font-bold">
              L’ordre logique avant d’engager des travaux
            </h2>
            <ol className="space-y-3 text-base">
              <li className="mj-surface-soft p-3.5">
                <strong>1. Couper les fuites d’air et bien aérer :</strong> joints, bas de porte, aération 10 min par
                jour.
              </li>
              <li className="mj-surface-soft p-3.5">
                <strong>2. Isoler les combles et la toiture :</strong> c’est par le haut que s’échappe jusqu’à 30 % de
                la chaleur.
              </li>
              <li className="mj-surface-soft p-3.5">
                <strong>3. Isoler les murs et fenêtres si nécessaire :</strong> uniquement après avoir traité les pertes
                les plus faciles.
              </li>
              <li className="mj-surface-soft p-3.5">
                <strong>4. Changer le chauffage en dernier :</strong> une maison mieux isolée a besoin d’un appareil
                moins puissant, donc moins cher à acheter et à faire tourner.
              </li>
            </ol>
          </article>

          <article aria-labelledby="demarchage-heading" className="mj-card p-5 sm:p-6 space-y-4">
            <h2 id="demarchage-heading" className="text-xl font-bold">
              5 vérifications pour déjouer le démarchage rénovation abusif
            </h2>
            <ul className="space-y-2.5 list-disc pl-5">
              <li>
                <strong>Le démarchage téléphonique pour la rénovation énergétique est interdit</strong> par la loi : vous
                pouvez raccrocher sans culpabiliser.
              </li>
              <li>
                <strong>Ne signez jamais le jour même</strong> à domicile ou sur un salon, même sous prétexte d’une «
                aide qui se termine ce soir ».
              </li>
              <li>
                <strong>Méfiez-vous des offres « à 1 € » ou « 100 % payé par l’État » :</strong> les vraies aides
                laissent presque toujours un reste à charge transparent.
              </li>
              <li>
                <strong>Demandez un avis gratuit et neutre à France Rénov’</strong> (service public au 0 808 800 700 ou
                en mairie / espace conseil local) avant tout engagement.
              </li>
              <li>
                <strong>Comparez toujours 2 à 3 devis détaillés</strong> écrits, mentionnant le matériel exact et la
                qualification RGE de l’artisan.
              </li>
            </ul>
          </article>
        </div>
      )}

      {/* SOUS-ONGLET ÉTÉ */}
      {subTab === 'ete' && (
        <div className="space-y-6">
          <article aria-labelledby="ete-routine-heading" className="mj-card p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h2 id="ete-routine-heading" className="text-xl font-bold">
                  Routine horaire : fraîcheur sans climatisation
                </h2>
                <p style={{ color: 'var(--mj-text-muted)' }}>
                  Ces 4 réflexes aux bonnes heures permettent souvent de garder 3 à 5 °C de moins dans le logement.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  updateState((prev) => ({ ...prev, summerRoutine: {} }));
                  onNotify('Routine du jour remise à zéro.');
                }}
                className="mj-btn-secondary shrink-0"
              >
                Nouvelle journée
              </button>
            </div>

            <div className="space-y-3">
              {SUMMER_ROUTINE_SLOTS.map((slot) => {
                const checked = !!state.summerRoutine[slot.id];
                return (
                  <label
                    key={slot.id}
                    className="mj-surface-soft p-4 flex items-start gap-3 cursor-pointer min-h-[48px]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        updateState((prev) => ({
                          ...prev,
                          summerRoutine: { ...prev.summerRoutine, [slot.id]: !checked },
                        }))
                      }
                      className="mt-1 w-6 h-6 shrink-0 accent-[#C2410C] cursor-pointer"
                    />
                    <span className="space-y-1">
                      <span className="block text-sm font-semibold tabular-nums" style={{ color: 'var(--mj-accent-text)' }}>
                        {slot.period} · {slot.hours}
                      </span>
                      <span className={`block font-bold ${checked ? 'line-through opacity-70' : ''}`}>
                        {slot.title}
                      </span>
                      <span className="block text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                        {slot.detail}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </article>

          {/* Veille canicule pour un proche isolé */}
          <article aria-labelledby="veille-proches-heading" className="mj-card p-5 sm:p-6 space-y-5">
            <div className="space-y-1">
              <h2 id="veille-proches-heading" className="text-xl font-bold flex items-center gap-2">
                <HeartHandshake className="w-5 h-5 shrink-0" style={{ color: 'var(--mj-accent-text)' }} aria-hidden="true" />
                Veille canicule pour un proche isolé
              </h2>
              <p style={{ color: 'var(--mj-text-muted)' }}>
                Notez un parent ou un voisin âgé pour garder une trace simple de votre appel quotidien (mémorisé sur
                votre appareil uniquement).
              </p>
            </div>

            <form onSubmit={handleAddContact} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="contact-name" className="block text-sm font-semibold mb-1">
                  Prénom ou nom du proche
                </label>
                <input
                  id="contact-name"
                  type="text"
                  placeholder="Ex. Maman, M. Bernard"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="mj-input"
                  required
                />
              </div>
              <div>
                <label htmlFor="contact-note" className="block text-sm font-semibold mb-1">
                  Repère facultatif (téléphone, habitude)
                </label>
                <input
                  id="contact-note"
                  type="text"
                  placeholder="Ex. Préfère vers 10 h"
                  value={contactNote}
                  onChange={(e) => setContactNote(e.target.value)}
                  className="mj-input"
                />
              </div>
              <div className="flex items-end">
                <button type="submit" className="mj-btn-primary w-full">
                  <UserPlus className="w-5 h-5" aria-hidden="true" />
                  Ajouter
                </button>
              </div>
            </form>

            {state.seniorContacts.length === 0 ? (
              <p className="text-sm mj-surface-soft p-4" style={{ color: 'var(--mj-text-muted)' }}>
                Aucun proche enregistré pour le moment. Ajoutez un prénom ci-dessus pour suivre votre appel du jour.
              </p>
            ) : (
              <ul className="space-y-3">
                {state.seniorContacts.map((contact) => {
                  const calledToday =
                    contact.lastCallIso &&
                    new Date(contact.lastCallIso).toDateString() === new Date().toDateString();
                  return (
                    <li
                      key={contact.id}
                      className="mj-surface-soft p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <p className="font-bold text-lg">{contact.name}</p>
                        {contact.note && (
                          <p className="text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                            {contact.note}
                          </p>
                        )}
                        <p
                          className="text-sm font-medium"
                          style={{ color: calledToday ? 'var(--mj-ok-text)' : 'var(--mj-text-muted)' }}
                        >
                          {contact.lastCallIso ? formatCallStamp(contact.lastCallIso) : 'Pas encore d’appel enregistré'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMarkCalled(contact.id, contact.name)}
                          className="mj-btn-primary flex-1 sm:flex-none"
                        >
                          <PhoneCall className="w-4 h-4" aria-hidden="true" />
                          Appel fait
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteContact(contact.id)}
                          aria-label={`Retirer ${contact.name}`}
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

            {/* 4 signes de déshydratation */}
            <div
              className="p-4 rounded-xl border space-y-2"
              style={{
                backgroundColor: 'var(--mj-warn-bg)',
                borderColor: 'var(--mj-warn-border)',
                color: 'var(--mj-warn-text)',
              }}
            >
              <p className="font-bold flex items-center gap-2">
                <Droplets className="w-5 h-5 shrink-0" aria-hidden="true" />4 signes simples de déshydratation à
                surveiller
              </p>
              <ol className="list-decimal pl-5 space-y-1 text-sm">
                <li>Bouche, lèvres ou langue sèches (même sans sensation de soif chez les personnes âgées).</li>
                <li>Grande fatigue soudaine, somnolence inhabituelle ou confusion légère.</li>
                <li>Maux de tête, crampes ou étourdissements en se levant.</li>
                <li>Urines rares ou nettement plus foncées que d’habitude.</li>
              </ol>
              <p className="text-sm font-semibold pt-1">
                En cas de malaise ou de fièvre par forte chaleur : appelez le 15 (SAMU) ou le 112.
              </p>
            </div>
          </article>
        </div>
      )}

      {/* SOUS-ONGLET SÉRÉNITÉ */}
      {subTab === 'serenite' && (
        <article aria-labelledby="kit-heading" className="mj-card p-5 sm:p-6 space-y-5">
          <div className="space-y-1">
            <h2 id="kit-heading" className="text-xl font-bold">
              Kit coupure de courant ou d’eau (48 heures)
            </h2>
            <p style={{ color: 'var(--mj-text-muted)' }}>
              Avoir ces quelques essentiels regroupés dans un placard permet de traverser sereinement un orage ou une
              coupure imprévue.
            </p>
          </div>

          {/* Barre de progression calme */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm font-semibold">
              <span>Avancement de votre préparation</span>
              <span className="tabular-nums" style={{ color: 'var(--mj-accent-text)' }}>
                {kitDoneCount} / {EMERGENCY_KIT_ITEMS.length} ({kitPercent} %)
              </span>
            </div>
            <div
              className="h-3 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--mj-surface-soft)' }}
              role="progressbar"
              aria-valuenow={kitPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Pourcentage du kit 48 heures préparé"
            >
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{
                  width: `${kitPercent}%`,
                  backgroundColor: kitPercent === 100 ? 'var(--mj-ok-text)' : 'var(--mj-accent)',
                }}
              />
            </div>
            {kitPercent === 100 && (
              <p className="text-sm font-semibold flex items-center gap-1.5" style={{ color: 'var(--mj-ok-text)' }}>
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                Votre maison est sereinement prête pour 48 heures d’imprévu.
              </p>
            )}
          </div>

          <div className="space-y-3">
            {EMERGENCY_KIT_ITEMS.map((item) => {
              const checked = !!state.emergencyKit[item.id];
              return (
                <label
                  key={item.id}
                  className="mj-surface-soft p-4 flex items-start gap-3 cursor-pointer min-h-[48px]"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      updateState((prev) => ({
                        ...prev,
                        emergencyKit: { ...prev.emergencyKit, [item.id]: !checked },
                      }))
                    }
                    className="mt-1 w-6 h-6 shrink-0 accent-[#C2410C] cursor-pointer"
                  />
                  <span className="space-y-0.5">
                    <span className={`block font-semibold ${checked ? 'line-through opacity-70' : ''}`}>
                      {item.label}
                    </span>
                    <span className="block text-sm" style={{ color: 'var(--mj-text-muted)' }}>
                      {item.detail}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </article>
      )}
    </div>
  );
}
