import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Plus, Search, Trash2, X } from 'lucide-react';
import type { CaseItem, Category, LegalStatus } from '../types';
import { LegalStatusStamp } from './LegalStatusStamp';

interface WallOfNamesProps {
  cases: CaseItem[];
  onSelectCase: (item: CaseItem) => void;
  onAddLocalCase: (newCase: CaseItem) => void;
  onDeleteLocalCase: (id: string) => void;
}

const CATEGORIES: ('Tous' | Category)[] = [
  'Tous',
  'Personnes',
  'Entreprises & Fonds',
  'Organismes & Systèmes',
  'Détournements & Affaires',
];

const STATUS_FILTERS: { id: 'Tous' | LegalStatus; label: string }[] = [
  { id: 'Tous', label: 'Tous statuts' },
  { id: 'Condamnation définitive', label: 'Condamnation' },
  { id: 'CJIP / Amende négociée (sans aveu de culpabilité)', label: 'CJIP / Amende' },
  { id: 'Rapport officiel (Cour des comptes / Sénat / AN)', label: 'Rapport officiel' },
  { id: 'Mécanisme légal documenté (optimisation / rente / LBO)', label: 'Mécanisme légal' },
  { id: "Procès ou enquête en cours (présomption d'innocence)", label: 'Enquête / Procès' },
];

import { octet } from '../utils/octet';

export function WallOfNames({
  cases,
  onSelectCase,
  onAddLocalCase,
  onDeleteLocalCase,
}: WallOfNamesProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Tous' | Category>('Tous');
  const [selectedStatus, setSelectedStatus] = useState<'Tous' | LegalStatus>('Tous');
  const [showAddForm, setShowAddForm] = useState(false);

  // Local case form state
  const [newNom, setNewNom] = useState('');
  const [newCat, setNewCat] = useState<Category>('Entreprises & Fonds');
  const [newStatut, setNewStatut] = useState<LegalStatus>(
    'Rapport officiel (Cour des comptes / Sénat / AN)',
  );
  const [newPeriode, setNewPeriode] = useState('2024–2026');
  const [newChiffre, setNewChiffre] = useState('');
  const [newAccroche, setNewAccroche] = useState('');
  const [newResume, setNewResume] = useState('');
  const [newSourceLabel, setNewSourceLabel] = useState('');
  const [newSourceUrl, setNewSourceUrl] = useState('');
  const [formError, setFormError] = useState('');

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { Tous: cases.length };
    for (const c of cases) {
      counts[c.categorie] = (counts[c.categorie] ?? 0) + 1;
    }
    return counts;
  }, [cases]);

  const filteredCases = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases.filter((c) => {
      if (selectedCategory !== 'Tous' && c.categorie !== selectedCategory) return false;
      if (selectedStatus !== 'Tous' && c.statut !== selectedStatus) return false;
      if (!q) return true;
      return (
        c.nom.toLowerCase().includes(q) ||
        c.accroche.toLowerCase().includes(q) ||
        c.chiffreCle.toLowerCase().includes(q) ||
        c.resume30s.toLowerCase().includes(q) ||
        c.categorie.toLowerCase().includes(q)
      );
    });
  }, [cases, query, selectedCategory, selectedStatus]);

  function handleCreateLocalCase(e: React.FormEvent) {
    e.preventDefault();
    if (!newNom.trim() || !newAccroche.trim()) {
      setFormError('Le nom et le résumé en une phrase sont obligatoires.');
      return;
    }
    const cleanUrl = newSourceUrl.trim();
    const safeUrl =
      cleanUrl && (cleanUrl.startsWith('https://') || cleanUrl.startsWith('http://'))
        ? cleanUrl
        : 'https://annuaire-entreprises.data.gouv.fr/';

    const item: CaseItem = {
      id: `local_${Date.now()}`,
      nom: newNom.trim(),
      categorie: newCat,
      statut: newStatut,
      periode: newPeriode.trim() || 'En cours',
      chiffreCle: newChiffre.trim() || 'Montant à documenter',
      accroche: newAccroche.trim(),
      resume30s: newResume.trim() || newAccroche.trim(),
      etapes: [
        {
          titre: 'Point de départ documenté',
          detail: newResume.trim() || newAccroche.trim(),
        },
        {
          titre: 'Vérifications publiques en cours',
          detail:
            "Recouper cette fiche locale avec l'API Recherche d'Entreprises, le BOAMP, la HATVP et les sources officielles primaires.",
        },
      ],
      faitsOfficiels: [
        `Fiche créée localement dans votre navigateur le ${new Date().toLocaleDateString('fr-FR')}.`,
        newSourceLabel.trim()
          ? `Source indiquée par l'auteur : ${newSourceLabel.trim()}`
          : 'Pensez à rattacher une source publique officielle vérifiable.',
      ],
      mecanismesIds: [40, 44, 50],
      nomsLies: [],
      conseilsEnquete: {
        journaliste:
          "Compléter cette fiche locale en lançant une recherche directe dans les API Entreprises et BOAMP, puis solliciter une réponse contradictoire.",
        police:
          "Vérifier l'identification complète (SIREN, dirigeants personnes morales, bénéficiaires effectifs) et la chronologie des flux.",
        parlementaire:
          "Croiser avec les documents budgétaires et vérifier l'existence de rapports de la Cour des comptes ou de questions écrites.",
        citoyen:
          "Utiliser le générateur CADA de la Boîte à outils pour demander les conventions ou rapports publics liés à ce dossier.",
      },
      questionsAudition: [
        `Quels documents officiels publics permettent d'étayer les montants et dates liés à ${newNom.trim()} ?`,
        "Quelles entités, holdings ou décideurs publics gravitent autour de ce dossier ?",
        "Une demande CADA ou un recoupement BOAMP a-t-il été effectué ?",
      ],
      sources: [
        {
          label: newSourceLabel.trim() || 'Annuaire des Entreprises (à vérifier)',
          url: safeUrl,
        },
      ],
      requeteApi: newNom.trim(),
      isLocal: true,
      createdAt: new Date().toISOString(),
    };

    onAddLocalCase(item);
    setNewNom('');
    setNewChiffre('');
    setNewAccroche('');
    setNewResume('');
    setNewSourceLabel('');
    setNewSourceUrl('');
    setFormError('');
    setShowAddForm(false);
  }

  // Aucune fiche : Octet le dit et propose de poursuivre dans Vigie Publique.
  const rien = filteredCases.length === 0 && query.trim().length > 1;
  useEffect(() => {
    if (!rien) return;
    const t = window.setTimeout(
      () =>
        octet({
          type: 'empty-or-error',
          message: 'Je n’ai aucune fiche à ce nom.',
          targetUrl: `../vigiepublique/?q=${encodeURIComponent(query.trim().slice(0, 120))}`,
          linkLabel: 'Chercher dans Vigie Publique',
        }),
      700,
    );
    return () => window.clearTimeout(t);
  }, [rien, query]);

  return (
    <section aria-label="Le Mur des Noms" className="space-y-6">
      {/* Intro line & Add Local Name button */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
        <div className="space-y-1 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent-text)' }}>
            Le Mur des Noms · {cases.length} dossiers documentés
          </p>
          <h2 className="text-2xl sm:text-3xl font-editorial font-bold tracking-tight">
            Cliquez sur un nom pour lire toute la mécanique
          </h2>
          <p className="text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
            Chaque fiche repose exclusivement sur des faits publics vérifiables (jugements, CJIP, rapports du Sénat ou de la Cour des comptes) avec distinction juridique stricte.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="app-btn-primary px-4 py-2.5 rounded-md font-semibold text-sm inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showAddForm ? 'Fermer le formulaire' : 'Ajouter un nom à mon index local'}</span>
        </button>
      </div>

      {/* Add Local Case Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateLocalCase}
          className="app-surface border rounded-md p-4 sm:p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-editorial font-bold">
                Nouvelle fiche locale personnelle
              </h3>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Stockée uniquement dans votre navigateur (localStorage). Elle apparaîtra dans le Mur des Noms avec la mention « Fiche locale personnelle ».
              </p>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="p-3 rounded-sm border text-sm font-medium"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-text)',
                borderColor: 'var(--accent-border)',
              }}
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">Nom (personne, entreprise, organisme ou affaire) *</span>
              <input
                type="text"
                value={newNom}
                onChange={(e) => setNewNom(e.target.value)}
                placeholder="Ex. : Société X ou Marché public Y"
                className="app-input w-full px-3.5 py-2.5 rounded-md text-base"
                required
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">Catégorie</span>
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as Category)}
                className="app-input w-full px-3.5 py-2.5 rounded-md text-base"
              >
                <option value="Personnes">Personnes</option>
                <option value="Entreprises & Fonds">Entreprises & Fonds</option>
                <option value="Organismes & Systèmes">Organismes & Systèmes</option>
                <option value="Détournements & Affaires">Détournements & Affaires</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">Statut juridique exact</span>
              <select
                value={newStatut}
                onChange={(e) => setNewStatut(e.target.value as LegalStatus)}
                className="app-input w-full px-3.5 py-2.5 rounded-md text-base"
              >
                <option value="Condamnation définitive">Condamnation définitive</option>
                <option value="CJIP / Amende négociée (sans aveu de culpabilité)">
                  CJIP / Amende négociée (sans aveu de culpabilité)
                </option>
                <option value="Rapport officiel (Cour des comptes / Sénat / AN)">
                  Rapport officiel (Cour des comptes / Sénat / AN)
                </option>
                <option value="Mécanisme légal documenté (optimisation / rente / LBO)">
                  Mécanisme légal documenté (optimisation / rente / LBO)
                </option>
                <option value="Procès ou enquête en cours (présomption d'innocence)">
                  Procès ou enquête en cours (présomption d'innocence)
                </option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="text-sm font-semibold">Chiffre clé sourcé</span>
                <input
                  type="text"
                  value={newChiffre}
                  onChange={(e) => setNewChiffre(e.target.value)}
                  placeholder="Ex. : 15 M€ de marché"
                  className="app-input w-full px-3 py-2.5 rounded-md text-sm"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-semibold">Période</span>
                <input
                  type="text"
                  value={newPeriode}
                  onChange={(e) => setNewPeriode(e.target.value)}
                  placeholder="2023–2026"
                  className="app-input w-full px-3 py-2.5 rounded-md text-sm"
                />
              </label>
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">Résumé choc en 1 phrase (affiché sur la carte) *</span>
            <input
              type="text"
              value={newAccroche}
              onChange={(e) => setNewAccroche(e.target.value)}
              placeholder="Décrivez factuellement le sujet ou la mécanique en une phrase directe."
              className="app-input w-full px-3.5 py-2.5 rounded-md text-base"
              required
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">L’histoire en 30 secondes (détails sourcés)</span>
            <textarea
              rows={3}
              value={newResume}
              onChange={(e) => setNewResume(e.target.value)}
              placeholder="Qui est impliqué, quels montants officiels, quelles décisions ou pistes de vérification..."
              className="app-input w-full px-3.5 py-2.5 rounded-md text-base"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">Source officielle (libellé)</span>
              <input
                type="text"
                value={newSourceLabel}
                onChange={(e) => setNewSourceLabel(e.target.value)}
                placeholder="Ex. : Rapport Chambre régionale des comptes"
                className="app-input w-full px-3.5 py-2.5 rounded-md text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">URL officielle (https://...)</span>
              <input
                type="url"
                value={newSourceUrl}
                onChange={(e) => setNewSourceUrl(e.target.value)}
                placeholder="https://www.ccomptes.fr/..."
                className="app-input w-full px-3.5 py-2.5 rounded-md text-sm"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button type="submit" className="app-btn-primary px-5 py-2.5 rounded-md font-semibold text-sm cursor-pointer">
              Enregistrer dans mon Mur des Noms
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="app-btn-secondary px-4 py-2.5 rounded-md font-medium text-sm cursor-pointer"
            >
              Annuler
            </button>
          </div>
        </form>
      )}

      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search
            className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--text-muted)' }}
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Taper un nom, une boîte, un organisme ou une affaire..."
            aria-label="Rechercher dans le Mur des Noms"
            className="app-input w-full pl-11 pr-4 py-3 rounded-md text-base"
          />
        </div>

        {/* Category Filter Buttons */}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par catégorie">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                aria-pressed={active}
                className="min-h-[48px] px-3.5 py-2 rounded-md text-sm font-semibold border transition-colors cursor-pointer inline-flex items-center gap-2"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--accent)',
                        color: '#FFFFFF',
                        borderColor: 'var(--accent)',
                      }
                    : {
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        borderColor: 'var(--border-hairline)',
                      }
                }
              >
                <span>{cat}</span>
                <span
                  className="font-mono-num text-xs opacity-85"
                >
                  ({categoryCounts[cat] ?? 0})
                </span>
              </button>
            );
          })}
        </div>

        {/* Discreet Secondary Legal Status Filter */}
        <div className="flex flex-wrap items-center gap-2 pt-1" role="group" aria-label="Filtrer par statut officiel">
          <span className="text-xs font-semibold uppercase tracking-wider mr-1" style={{ color: 'var(--text-muted)' }}>
            Statut :
          </span>
          {STATUS_FILTERS.map((st) => {
            const active = selectedStatus === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setSelectedStatus(st.id)}
                aria-pressed={active}
                className="min-h-[48px] px-3 py-1.5 rounded-sm text-xs font-medium border transition-colors cursor-pointer"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-text)',
                        borderColor: 'var(--accent-border)',
                        fontWeight: 700,
                      }
                    : {
                        backgroundColor: 'transparent',
                        color: 'var(--text-secondary)',
                        borderColor: 'var(--border-hairline)',
                      }
                }
              >
                {st.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results counter */}
      <div className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
        <span className="font-mono-num font-semibold" style={{ color: 'var(--text-primary)' }}>
          {filteredCases.length}
        </span>{' '}
        {filteredCases.length > 1 ? 'dossiers affichés' : 'dossier affiché'}
        {(query || selectedCategory !== 'Tous' || selectedStatus !== 'Tous') && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategory('Tous');
              setSelectedStatus('Tous');
            }}
            className="ml-3 underline font-semibold cursor-pointer min-h-[48px] px-2"
            style={{ color: 'var(--accent-text)' }}
          >
            Réinitialiser les filtres
          </button>
        )}
      </div>

      {/* Grid of Name Cards */}
      {filteredCases.length === 0 ? (
        <div className="app-surface border rounded-md p-8 text-center space-y-3">
          <p className="font-editorial text-xl font-bold">Aucun nom ne correspond à cette recherche</p>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Essayez un autre mot-clé, réinitialisez les filtres ou interrogez directement les registres officiels dans l’onglet « Chercher un nom (Live) ».
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCases.map((item) => (
            <article
              key={item.id}
              className="app-surface border rounded-md flex flex-col justify-between transition-colors hover:border-[var(--accent-text)] relative group"
            >
              <button
                type="button"
                onClick={() => onSelectCase(item)}
                className="text-left p-5 flex-1 flex flex-col justify-between gap-4 w-full cursor-pointer"
              >
                <div className="space-y-3">
                  {/* Top metadata line */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs">
                    <span className="font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                      {item.categorie}
                    </span>
                    <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>·</span>
                    <span className="font-mono-num" style={{ color: 'var(--text-muted)' }}>
                      {item.periode}
                    </span>
                    {item.isLocal && (
                      <>
                        <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>·</span>
                        <span className="font-semibold" style={{ color: 'var(--accent-text)' }}>
                          Fiche locale personnelle
                        </span>
                      </>
                    )}
                  </div>

                  <div>
                    <LegalStatusStamp statut={item.statut} compact />
                  </div>

                  {/* Center: THE NAME IN BIG EDITORIAL TYPOGRAPHY */}
                  <h3 className="font-editorial text-xl sm:text-2xl font-bold leading-tight tracking-tight">
                    {item.nom}
                  </h3>

                  {/* Key sourced figure */}
                  <p
                    className="font-mono-num text-sm font-semibold leading-snug"
                    style={{ color: 'var(--accent-text)' }}
                  >
                    {item.chiffreCle}
                  </p>

                  {/* 1 direct sentence */}
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {item.accroche}
                  </p>
                </div>

                <div
                  className="pt-3 border-t flex items-center justify-between text-sm font-semibold"
                  style={{ borderColor: 'var(--border-hairline)', color: 'var(--accent-text)' }}
                >
                  <span>Lire toute l’histoire</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </div>
              </button>

              {item.isLocal && (
                <div className="px-5 pb-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onDeleteLocalCase(item.id)}
                    className="min-h-[48px] px-3 text-xs font-semibold inline-flex items-center gap-1.5 rounded-sm border cursor-pointer"
                    style={{
                      color: 'var(--accent-text)',
                      borderColor: 'var(--accent-border)',
                      backgroundColor: 'var(--accent-soft)',
                    }}
                    aria-label={`Supprimer la fiche locale ${item.nom}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Supprimer cette fiche locale</span>
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
