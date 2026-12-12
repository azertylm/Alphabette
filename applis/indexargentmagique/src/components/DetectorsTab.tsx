import { useEffect, useMemo, useState } from 'react';
import { BookmarkPlus, Check, Search, Sparkles } from 'lucide-react';
import type { CaseItem, DetectorItem } from '../types';
import { DETECTOR_AXES } from '../data/detectors';

interface DetectorsTabProps {
  detectors: DetectorItem[];
  cases: CaseItem[];
  highlightedDetectorId: number | null;
  onSelectCase: (item: CaseItem) => void;
  onApplyToAI: (detector: DetectorItem) => void;
  onAddChecklistToNotebook: (detector: DetectorItem) => void;
}

import { useOctetTap } from '../utils/octet';
import { TexteClair } from './TexteClair';

export function DetectorsTab({
  detectors,
  cases,
  highlightedDetectorId,
  onSelectCase,
  onApplyToAI,
  onAddChecklistToNotebook,
}: DetectorsTabProps) {
  const [query, setQuery] = useState('');
  const [selectedAxe, setSelectedAxe] = useState<0 | 1 | 2 | 3 | 4 | 5>(0);
  const [addedIds, setAddedIds] = useState<number[]>([]);

  useEffect(() => {
    if (highlightedDetectorId) {
      setSelectedAxe(0);
      setQuery('');
      setTimeout(() => {
        const el = document.getElementById(`detector-card-${highlightedDetectorId}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
    }
  }, [highlightedDetectorId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return detectors.filter((d) => {
      if (selectedAxe !== 0 && d.axe !== selectedAxe) return false;
      if (!q) return true;
      return (
        d.titre.toLowerCase().includes(q) ||
        d.resumeSimple.toLowerCase().includes(q) ||
        d.axeLabel.toLowerCase().includes(q) ||
        d.signauxFaibles.some((s) => s.toLowerCase().includes(q)) ||
        String(d.id) === q
      );
    });
  }, [detectors, query, selectedAxe]);

  function handleAddChecklist(det: DetectorItem) {
    onAddChecklistToNotebook(det);
    setAddedIds((prev) => (prev.includes(det.id) ? prev : [...prev, det.id]));
  }

  useOctetTap(() => ({
    term: '50 Mécanismes',
    plainText: 'Touchez un mot souligné pour le lire en clair. Un mécanisme ou un signal ne prouve aucune infraction.',
  }));

  return (
    <section aria-label="Les 50 Mécanismes et Détecteurs" className="space-y-6">
      <div className="space-y-1 pb-4 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
        <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent-text)' }}>
          Référentiel complet · 50 détecteurs répartis sur 5 axes
        </p>
        <h2 className="font-editorial text-2xl sm:text-3xl font-bold">
          Toutes les mécaniques de captation ou de détournement expliquées simplement
        </h2>
        <p className="text-sm sm:text-base max-w-3xl" style={{ color: 'var(--text-secondary)' }}>
          Chaque mécanisme est directement relié aux noms de l’Index qui l’illustrent. Cliquez sur un nom pour ouvrir son histoire, ou envoyez le détecteur dans votre Carnet ou dans une analyse IA.
        </p>
      </div>

      {/* Search + 5 Axes filter */}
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
            placeholder="Rechercher un mécanisme (ex. : BPI, LBO, pantouflage, CJIP, CADA, sale & leaseback)..."
            aria-label="Rechercher parmi les 50 mécanismes"
            className="app-input w-full pl-11 pr-4 py-3 rounded-md text-base"
          />
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par axe">
          <button
            type="button"
            onClick={() => setSelectedAxe(0)}
            aria-pressed={selectedAxe === 0}
            className="min-h-[48px] px-3.5 py-2 rounded-md text-sm font-semibold border cursor-pointer"
            style={
              selectedAxe === 0
                ? { backgroundColor: 'var(--accent)', color: '#FFFFFF', borderColor: 'var(--accent)' }
                : { backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', borderColor: 'var(--border-hairline)' }
            }
          >
            Tous les axes (50)
          </button>
          {DETECTOR_AXES.map((ax) => {
            const active = selectedAxe === ax.id;
            return (
              <button
                key={ax.id}
                type="button"
                onClick={() => setSelectedAxe(ax.id)}
                aria-pressed={active}
                className="min-h-[48px] px-3.5 py-2 rounded-md text-sm font-semibold border cursor-pointer"
                style={
                  active
                    ? { backgroundColor: 'var(--accent)', color: '#FFFFFF', borderColor: 'var(--accent)' }
                    : { backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', borderColor: 'var(--border-hairline)' }
                }
              >
                Axe {ax.id} · {ax.shortLabel} (10)
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
        <span className="font-mono-num font-semibold" style={{ color: 'var(--text-primary)' }}>
          {filtered.length}
        </span>{' '}
        détecteurs affichés
      </p>

      {/* 50 Detector Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((det) => {
          const matchingCases = cases.filter((c) => c.mecanismesIds.includes(det.id));
          const isHighlighted = highlightedDetectorId === det.id;
          const isAdded = addedIds.includes(det.id);

          return (
            <article
              key={det.id}
              id={`detector-card-${det.id}`}
              className="app-surface border rounded-md p-5 flex flex-col justify-between gap-4"
              style={
                isHighlighted
                  ? { borderColor: 'var(--accent-text)', boxShadow: '0 0 0 1px var(--accent-text)' }
                  : undefined
              }
            >
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono-num font-bold" style={{ color: 'var(--accent-text)' }}>
                    #{String(det.id).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>·</span>
                  <span className="font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Axe {det.axe} — {det.axeLabel}
                  </span>
                </div>

                <h3 className="font-editorial text-xl font-bold leading-snug">{det.titre}</h3>

                <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  <TexteClair texte={det.resumeSimple} />
                </p>

                <div className="space-y-1.5 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                  <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    3 signaux faibles à repérer
                  </h4>
                  <ul className="space-y-1 text-sm list-disc pl-5" style={{ color: 'var(--text-secondary)' }}>
                    {det.signauxFaibles.map((sig, i) => (
                      <li key={i}>{sig}</li>
                    ))}
                  </ul>
                </div>

                <div className="text-xs space-y-1" style={{ color: 'var(--text-muted)' }}>
                  <p>
                    <strong style={{ color: 'var(--text-primary)' }}>Sources officielles :</strong>{' '}
                    {det.sourcesOfficielles}
                  </p>
                </div>

                <div className="space-y-1">
                  <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Questions clés d’enquête
                  </h4>
                  <ul className="space-y-1 text-xs sm:text-sm list-disc pl-5" style={{ color: 'var(--text-secondary)' }}>
                    {det.questionsCles.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>

                {/* Clickable linked Index Names */}
                {matchingCases.length > 0 && (
                  <div className="space-y-2 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                    <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
                      Noms de l’Index illustrant ce mécanisme ({matchingCases.length})
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {matchingCases.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => onSelectCase(c)}
                          className="min-h-[48px] px-3 py-1.5 rounded-sm border text-xs font-semibold cursor-pointer hover:border-[var(--accent-text)]"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          {c.nom} →
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="pt-3 border-t flex flex-wrap gap-2" style={{ borderColor: 'var(--border-hairline)' }}>
                <button
                  type="button"
                  onClick={() => onApplyToAI(det)}
                  className="app-btn-primary px-3.5 py-2 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 flex-1 justify-center cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Appliquer à une enquête IA</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddChecklist(det)}
                  className="app-btn-secondary px-3.5 py-2 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 flex-1 justify-center cursor-pointer"
                >
                  {isAdded ? (
                    <Check className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-text)' }} />
                  ) : (
                    <BookmarkPlus className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{isAdded ? 'Ajouté au Carnet' : 'Ajouter la check-list au Carnet'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
