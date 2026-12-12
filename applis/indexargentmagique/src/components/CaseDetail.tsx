import { useEffect } from 'react';
import { octet, useOctetTap } from '../utils/octet';
import { TexteClair } from './TexteClair';
import { useState } from 'react';
import {
  ArrowLeft,
  BookmarkCheck,
  BookmarkPlus,
  ExternalLink,
  Scale,
  Search,
  Sparkles,
} from 'lucide-react';
import type { CaseItem, DetectorItem, ProfileRole } from '../types';
import { LegalStatusStamp } from './LegalStatusStamp';

interface CaseDetailProps {
  item: CaseItem;
  allCases: CaseItem[];
  detectors: DetectorItem[];
  profile: ProfileRole;
  isPinned: boolean;
  onBack: () => void;
  onSelectCaseByName: (name: string) => void;
  onOpenDetector: (detectorId: number) => void;
  onLaunchLiveApi: (query: string) => void;
  onLaunchMultiAI: (item: CaseItem) => void;
  onPinToNotebook: (item: CaseItem) => void;
}

const PROFILES: ProfileRole[] = ['Citoyen', 'Journaliste', 'Police financière', 'Parlementaire'];

export function CaseDetail({
  item,
  allCases,
  detectors,
  profile,
  isPinned,
  onBack,
  onSelectCaseByName,
  onOpenDetector,
  onLaunchLiveApi,
  onLaunchMultiAI,
  onPinToNotebook,
}: CaseDetailProps) {
  const [localRole, setLocalRole] = useState<ProfileRole>(profile);
  const activeRole = localRole;

  const linkedDetectors = item.mecanismesIds
    .map((id) => detectors.find((d) => d.id === id))
    .filter((d): d is DetectorItem => Boolean(d));

  const roleKey =
    activeRole === 'Journaliste'
      ? 'journaliste'
      : activeRole === 'Police financière'
        ? 'police'
        : activeRole === 'Parlementaire'
          ? 'parlementaire'
          : 'citoyen';

  // Mini SVG Graph Geometry (responsive viewBox)
  const linkedNames = item.nomsLies.slice(0, 6);
  const cx = 320;
  const cy = 155;
  const radiusX = 205;
  const radiusY = 105;

  // Fiche ouverte : Octet se pose sur son bord supérieur, loupe en main.
  useEffect(() => {
    const t = window.setTimeout(
      () => octet({ type: 'detector-signal', count: item.sources.length, selector: '#fiche-entete' }),
      150,
    );
    return () => window.clearTimeout(t);
  }, [item.id]);

  useOctetTap(() => ({
    term: item.nom,
    plainText: `Statut affiché sur cette fiche : ${item.statut}. Les sources officielles sont en bas de la fiche, à vérifier avant de citer.`,
    sourceUrl: item.sources[0]?.url,
  }));

  return (
    <article className="space-y-8 max-w-4xl mx-auto">
      {/* Always visible back button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="app-btn-secondary px-4 py-2.5 rounded-md text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour au Mur des Noms</span>
        </button>

        {item.isLocal && (
          <span
            className="text-xs font-semibold px-2.5 py-1 rounded-sm border"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-text)',
              borderColor: 'var(--accent-border)',
            }}
          >
            Fiche locale personnelle
          </span>
        )}
      </div>

      {/* BLOC 1 — EN-TÊTE D'IDENTITÉ */}
      <header
        id="fiche-entete" className="app-surface border rounded-md p-5 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-xs">
          <span className="font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
            {item.categorie}
          </span>
          <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>·</span>
          <span className="font-mono-num font-medium" style={{ color: 'var(--text-muted)' }}>
            Période : {item.periode}
          </span>
        </div>

        <div>
          <LegalStatusStamp statut={item.statut} />
        </div>

        <h1 className="font-editorial text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
          {item.nom}
        </h1>

        <p
          className="font-mono-num text-base sm:text-lg font-semibold"
          style={{ color: 'var(--accent-text)' }}
        >
          {item.chiffreCle}
        </p>

        <div className="pt-3 border-t space-y-2" style={{ borderColor: 'var(--border-hairline)' }}>
          <h2 className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
            L’histoire en 30 secondes
          </h2>
          <p className="text-base leading-relaxed" style={{ color: 'var(--text-primary)' }}>
            <TexteClair texte={item.resume30s} />
          </p>
        </div>
      </header>

      {/* BLOC 2 — COMMENT ÇA A MARCHÉ (RECETTE ÉTAPE PAR ÉTAPE) */}
      <section className="app-surface border rounded-md p-5 sm:p-8 space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent-text)' }}>
            La mécanique étape par étape
          </p>
          <h2 className="font-editorial text-2xl font-bold mt-1">
            Comment ça a marché
          </h2>
        </div>

        <ol className="relative space-y-6">
          {item.etapes.map((step, idx) => (
            <li key={idx} className="relative pl-12">
              {idx < item.etapes.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute left-[17px] top-9 bottom-[-24px] w-px"
                  style={{ backgroundColor: 'var(--border-strong)' }}
                />
              )}
              <span
                className="absolute left-0 top-0.5 w-9 h-9 rounded-full font-mono-num text-sm font-bold flex items-center justify-center border"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-text)',
                  borderColor: 'var(--accent-border)',
                }}
              >
                {idx + 1}
              </span>
              <div className="space-y-1">
                <h3 className="font-editorial text-lg font-bold">
                  {step.titre}
                </h3>
                <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {step.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* BLOC 3 — FAITS PUBLICS & DÉCISIONS OFFICIELLES */}
      <section className="app-surface border rounded-md p-5 sm:p-8 space-y-4">
        <div className="flex items-center gap-2">
          <Scale className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-text)' }} aria-hidden="true" />
          <h2 className="font-editorial text-2xl font-bold">
            Faits publics & décisions officielles
          </h2>
        </div>

        <ul className="space-y-3 list-disc pl-5 text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
          {item.faitsOfficiels.map((fact, idx) => (
            <li key={idx} className="leading-relaxed">
              {fact}
            </li>
          ))}
        </ul>

        {item.statut !== 'Condamnation définitive' && (
          <div
            className="p-4 rounded-sm border text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <strong>Rappel juridique obligatoire :</strong> Ce dossier relève du statut{' '}
            <em>« {item.statut} »</em>. En l’absence de condamnation pénale définitive, toute personne physique ou morale citée bénéficie pleinement de la{' '}
            <strong>présomption d’innocence</strong> (article 9-1 du Code civil). Une CJIP n’emporte pas déclaration de culpabilité, et un mécanisme fiscal légal n’est pas une infraction.
          </div>
        )}
      </section>

      {/* BLOC 4 — LES MÉCANISMES UTILISÉS (LIENS VERS LES 50 DÉTECTEURS) */}
      <section className="app-surface border rounded-md p-5 sm:p-8 space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent-text)' }}>
            Liés aux 50 détecteurs d’enquête
          </p>
          <h2 className="font-editorial text-2xl font-bold mt-1">
            Les mécanismes à l’œuvre
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {linkedDetectors.map((det) => (
            <button
              key={det.id}
              type="button"
              onClick={() => onOpenDetector(det.id)}
              className="min-h-[48px] text-left p-3.5 rounded-md border transition-colors hover:border-[var(--accent-text)] cursor-pointer flex flex-col gap-1"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <span className="font-mono-num text-xs font-semibold" style={{ color: 'var(--accent-text)' }}>
                Mécanisme #{det.id} · Axe {det.axe}
              </span>
              <span className="text-sm font-semibold leading-snug">
                {det.titre}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* BLOC 5 — MINI-GRAPHE ANTI-SILOS SVG */}
      <section className="app-surface border rounded-md p-5 sm:p-8 space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent-text)' }}>
            Graphe anti-silos
          </p>
          <h2 className="font-editorial text-2xl font-bold mt-1">
            Qui gravite autour ?
          </h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Cliquez sur un nœud connecté pour ouvrir directement sa fiche dans l’Index ou lancer une vérification Open Data.
          </p>
        </div>

        {linkedNames.length > 0 ? (
          <>
            <div
              className="w-full overflow-hidden rounded-md border"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
            >
              <svg
                viewBox="0 0 640 310"
                className="w-full h-auto block"
                role="img"
                aria-label={`Graphe des connexions autour de ${item.nom}`}
              >
                {linkedNames.map((name, idx) => {
                  const angle = (idx / linkedNames.length) * Math.PI * 2 - Math.PI / 2;
                  const x = cx + Math.cos(angle) * radiusX;
                  const y = cy + Math.sin(angle) * radiusY;
                  return (
                    <line
                      key={`line-${idx}`}
                      x1={cx}
                      y1={cy}
                      x2={x}
                      y2={y}
                      stroke="var(--border-strong)"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                    />
                  );
                })}

                {/* Center Node */}
                <g>
                  <rect
                    x={cx - 95}
                    y={cy - 26}
                    width="190"
                    height="52"
                    rx="6"
                    fill="var(--accent)"
                  />
                  <text
                    x={cx}
                    y={cy + 4}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="12"
                    fontWeight="700"
                  >
                    {item.nom.length > 26 ? `${item.nom.slice(0, 24)}…` : item.nom}
                  </text>
                </g>

                {/* Linked Nodes */}
                {linkedNames.map((name, idx) => {
                  const angle = (idx / linkedNames.length) * Math.PI * 2 - Math.PI / 2;
                  const x = cx + Math.cos(angle) * radiusX;
                  const y = cy + Math.sin(angle) * radiusY;
                  const existsInIndex = allCases.some((c) => c.nom === name);
                  return (
                    <g
                      key={`node-${idx}`}
                      onClick={() => onSelectCaseByName(name)}
                      className="cursor-pointer"
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectCaseByName(name);
                        }
                      }}
                    >
                      <rect
                        x={x - 98}
                        y={y - 22}
                        width="196"
                        height="44"
                        rx="5"
                        fill="var(--bg-surface)"
                        stroke={existsInIndex ? 'var(--accent-text)' : 'var(--border-strong)'}
                        strokeWidth="1.5"
                      />
                      <text
                        x={x}
                        y={y - 2}
                        textAnchor="middle"
                        fill="var(--text-primary)"
                        fontSize="11"
                        fontWeight="600"
                      >
                        {name.length > 28 ? `${name.slice(0, 26)}…` : name}
                      </text>
                      <text
                        x={x}
                        y={y + 13}
                        textAnchor="middle"
                        fill="var(--accent-text)"
                        fontSize="9.5"
                      >
                        {existsInIndex ? 'Ouvrir la fiche →' : 'Chercher en Open Data →'}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Accessible touch buttons list for 360px mobile */}
            <div className="flex flex-wrap gap-2">
              {linkedNames.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => onSelectCaseByName(name)}
                  className="app-btn-secondary px-3.5 py-2 rounded-md text-sm font-medium cursor-pointer"
                >
                  {name} →
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Aucun nom lié pré-enregistré sur cette fiche locale. Épinglez-la dans votre Carnet pour ajouter des connexions dans le Graphe anti-silos global.
          </p>
        )}
      </section>

      {/* BLOC 6 — CONSEILS D'ENQUÊTE & QUESTIONS D'AUDITION */}
      <section className="app-surface border rounded-md p-5 sm:p-8 space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent-text)' }}>
            Pistes d’enquête selon votre rôle
          </p>
          <h2 className="font-editorial text-2xl font-bold mt-1">
            Que vérifier maintenant ?
          </h2>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Choisir l'angle d'enquête">
          {PROFILES.map((role) => {
            const active = activeRole === role;
            return (
              <button
                key={role}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setLocalRole(role)}
                className="min-h-[48px] px-3.5 py-2 rounded-md text-sm font-semibold border cursor-pointer"
                style={
                  active
                    ? { backgroundColor: 'var(--accent)', color: '#FFFFFF', borderColor: 'var(--accent)' }
                    : { backgroundColor: 'var(--bg-subtle)', color: 'var(--text-primary)', borderColor: 'var(--border-hairline)' }
                }
              >
                {role}
              </button>
            );
          })}
        </div>

        <div
          className="p-4 rounded-md border text-base leading-relaxed"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <strong className="block mb-1 text-sm uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
            Angle {activeRole}
          </strong>
          {item.conseilsEnquete[roleKey]}
        </div>

        <div className="space-y-3 pt-2">
          <h3 className="font-editorial text-lg font-bold">
            Questions précises d’audition ou d’interview contradictoire
          </h3>
          <ol className="space-y-2.5 list-decimal pl-5 text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
            {item.questionsAudition.map((q, idx) => (
              <li key={idx} className="leading-relaxed">
                {q}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* BLOC 7 — SOURCES OFFICIELLES & 3 ACTIONS */}
      <section className="app-surface border rounded-md p-5 sm:p-8 space-y-5 om-sources">
        <h2 className="font-editorial text-2xl font-bold">
          Sources officielles vérifiables & Actions
        </h2>

        <ul className="space-y-2">
          {item.sources.map((src, idx) => (
            <li key={idx}>
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] px-3.5 py-2.5 rounded-md border flex items-center justify-between gap-3 text-sm font-medium transition-colors hover:border-[var(--accent-text)]"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <span>{src.label}</span>
                <ExternalLink className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-text)' }} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <button
            type="button"
            onClick={() => onLaunchLiveApi(item.requeteApi)}
            className="app-btn-primary px-4 py-3 rounded-md text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Search className="w-4 h-4 shrink-0" />
            <span>Vérifier en direct dans les API de l’État</span>
          </button>

          <button
            type="button"
            onClick={() => onLaunchMultiAI(item)}
            className="app-btn-secondary px-4 py-3 rounded-md text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-text)' }} />
            <span>Approfondir avec le Conseil Multi-IA (BYOK)</span>
          </button>

          <button
            type="button"
            onClick={() => onPinToNotebook(item)}
            className="app-btn-secondary px-4 py-3 rounded-md text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            style={
              isPinned
                ? {
                    backgroundColor: 'var(--accent-soft)',
                    borderColor: 'var(--accent-border)',
                    color: 'var(--accent-text)',
                  }
                : undefined
            }
          >
            {isPinned ? (
              <BookmarkCheck className="w-4 h-4 shrink-0" />
            ) : (
              <BookmarkPlus className="w-4 h-4 shrink-0" />
            )}
            <span>{isPinned ? 'Épinglé dans mon Carnet & Graphe' : 'Épingler dans mon Carnet & Graphe'}</span>
          </button>
        </div>
        <div className="pt-2">
          <a
            id="vers-vigie"
            href={`../vigiepublique/?q=${encodeURIComponent(item.nom.split(' (')[0])}`}
            className="app-btn-secondary w-full min-h-[48px] px-4 py-3 rounded-md text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            Vérifier dans Vigie Publique
          </a>
        </div>
      </section>
    </article>
  );
}
