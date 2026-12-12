import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, ExternalLink, Search } from 'lucide-react';
import { AXE_LABELS, DETECTORS } from '../data/detectors';
import type { DetectorItem } from '../types';

interface DetectorsModuleProps {
  activeDetectorId: number | null;
  onApplyDetector: (detector: DetectorItem) => void;
}

import { octet, termesReleves, useOctetTap } from '../utils/octet';

export function DetectorsModule({ activeDetectorId, onApplyDetector }: DetectorsModuleProps) {
  const [selectedAxe, setSelectedAxe] = useState<0 | 1 | 2 | 3 | 4 | 5>(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(1);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return DETECTORS.filter((d) => {
      if (selectedAxe !== 0 && d.axe !== selectedAxe) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q) ||
        d.weakSignals.some((s) => s.toLowerCase().includes(q)) ||
        d.dataToCross.some((s) => s.toLowerCase().includes(q)) ||
        String(d.id) === q
      );
    });
  }, [selectedAxe, searchTerm]);

  // Détecteurs dont le texte contient un mot réellement relevé dans votre document (analyse locale).
  useEffect(() => {
    const termes = termesReleves().map((t) => t.toLowerCase());
    const touches = DETECTORS.filter((d) => {
      const texte = [d.title, d.summary, ...d.weakSignals].join(' ').toLowerCase();
      return termes.some((t) => texte.includes(t));
    });
    octet({
      type: 'detector-signal',
      count: touches.length,
      selector: touches[0] ? `[data-detecteur="${touches[0].id}"]` : undefined,
      label: `${touches.length} grille(s) partagent un mot avec votre document. Ce n’est pas une preuve.`,
    });
  }, []);

  useOctetTap(() => {
    const d = DETECTORS.find((x) => x.id === expandedId) ?? filtered[0];
    if (!d) return null;
    const mesure = d.summary.split(/(?<=[.!?])\s/)[0].replace(/[.!?]+$/, '');
    return {
      term: d.title,
      plainText: `${mesure}. Un signal atypique n’est pas une preuve d’infraction.`,
      sourceUrl: d.officialSources[0]?.url,
    };
  });

  return (
    <div className="space-y-5">
      <section className="vp-card rounded-xl p-4 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-semibold">
            Catalogue des 50 détecteurs & grilles d’enquête
          </h2>
          <p className="text-xs sm:text-sm text-[var(--vp-text-muted)]">
            50 grilles méthodologiques classées en 5 axes. Cliquez sur un détecteur pour voir les
            données publiques à croiser, les signaux faibles à guetter et les sources officielles.
          </p>
        </div>

        {/* Barre de recherche locale */}
        <div className="relative">
          <Search
            className="w-4 h-4 text-[var(--vp-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filtrer par mot-clé (LBO, BPI, HATVP, BOAMP, CADA, CJIP, brevet...)"
            aria-label="Filtrer les 50 détecteurs"
            className="vp-input w-full min-h-[48px] pl-10 pr-3 rounded-lg text-sm"
          />
        </div>

        {/* Filtres par axe */}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par axe thématique">
          <button
            type="button"
            onClick={() => setSelectedAxe(0)}
            aria-pressed={selectedAxe === 0}
            className={`min-h-[44px] px-3.5 rounded-lg text-xs sm:text-sm font-medium border ${
              selectedAxe === 0
                ? 'vp-btn-primary border-transparent'
                : 'vp-btn-secondary'
            }`}
          >
            Tous (50)
          </button>
          {([1, 2, 3, 4, 5] as const).map((axeNum) => (
            <button
              key={axeNum}
              type="button"
              onClick={() => setSelectedAxe(axeNum)}
              aria-pressed={selectedAxe === axeNum}
              className={`min-h-[44px] px-3.5 rounded-lg text-xs sm:text-sm font-medium border ${
                selectedAxe === axeNum
                  ? 'vp-btn-primary border-transparent'
                  : 'vp-btn-secondary'
              }`}
            >
              Axe {axeNum} ({(axeNum - 1) * 10 + 1}–{axeNum * 10})
            </button>
          ))}
        </div>

        {selectedAxe !== 0 && (
          <p className="text-xs font-medium text-[var(--vp-accent-ink)]">
            {AXE_LABELS[selectedAxe]}
          </p>
        )}
      </section>

      {/* Liste des détecteurs */}
      <div className="space-y-2.5">
        <p className="text-xs text-[var(--vp-text-muted)] px-1">
          {filtered.length} grille(s) affichée(s) sur 50
        </p>

        {filtered.length === 0 ? (
          <div className="vp-card rounded-xl p-6 text-sm text-[var(--vp-text-muted)]">
            Aucun détecteur ne correspond à ce filtre. Effacez votre recherche pour afficher les 50 grilles.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {filtered.map((detector) => {
              const isExpanded = expandedId === detector.id;
              const isActive = activeDetectorId === detector.id;
              return (
                <article
                  key={detector.id}
                  data-detecteur={detector.id}
                  className={`vp-card rounded-xl overflow-hidden ${
                    isActive ? 'ring-1 ring-[var(--vp-accent-ink)]' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : detector.id)}
                    aria-expanded={isExpanded}
                    className="w-full min-h-[56px] px-4 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-[var(--vp-surface-muted)]"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs text-[var(--vp-text-muted)] font-mono-data">
                        <span>N°{String(detector.id).padStart(2, '0')}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-sans">{detector.axeLabel}</span>
                        {isActive && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="font-sans font-semibold text-[var(--vp-accent-ink)]">
                              Actif sur le dossier
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-sm sm:text-base font-semibold leading-snug">
                        {detector.title}
                      </h3>
                    </div>
                    <span className="shrink-0 text-[var(--vp-text-muted)]">
                      {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 pt-3 border-t border-[var(--vp-border)] space-y-4">
                      <p className="text-xs sm:text-sm leading-relaxed">{detector.summary}</p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="vp-surface-muted p-3.5 rounded-lg space-y-1.5">
                          <h4 className="text-xs font-semibold">Données publiques à croiser</h4>
                          <ul className="list-disc pl-4 text-xs text-[var(--vp-text-muted)] space-y-1">
                            {detector.dataToCross.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="vp-surface-muted p-3.5 rounded-lg space-y-1.5">
                          <h4 className="text-xs font-semibold">
                            Signaux faibles méthodologiques à guetter
                          </h4>
                          <ul className="list-disc pl-4 text-xs text-[var(--vp-text-muted)] space-y-1">
                            {detector.weakSignals.map((sig, idx) => (
                              <li key={idx}>{sig}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <h4 className="text-xs font-semibold">Questions types de vérification contradictoire</h4>
                        <ul className="list-disc pl-4 text-xs text-[var(--vp-text-muted)] space-y-1">
                          {detector.sampleQuestions.map((q, idx) => (
                            <li key={idx}>{q}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--vp-border)]">
                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <span className="font-semibold text-[var(--vp-text-muted)]">Sources :</span>
                          {detector.officialSources.map((src) => (
                            <a
                              key={src.url + src.label}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 underline text-[var(--vp-accent-ink)] min-h-[36px]"
                            >
                              {src.label}
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => onApplyDetector(detector)}
                          className="vp-btn-primary min-h-[48px] px-4 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
                        >
                          <span>Appliquer cette grille au dossier en cours</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
