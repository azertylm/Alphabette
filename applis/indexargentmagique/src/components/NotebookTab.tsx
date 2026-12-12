import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  Download,
  FolderPlus,
  Network,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  CaseItem,
  EntityType,
  GraphEdge,
  GraphNode,
  InvestigationDossier,
  LeadStatus,
  RelationType,
  TimelineEvent,
} from '../types';
import { buildPrintableDossierHtml, detect90DayMatches } from '../utils/localTools';

interface NotebookTabProps {
  dossiers: InvestigationDossier[];
  activeDossier: InvestigationDossier;
  allCases: CaseItem[];
  onSelectDossier: (id: string) => void;
  onCreateDossier: (name: string) => void;
  onDeleteDossier: (id: string) => void;
  onUpdateDossier: (updated: InvestigationDossier) => void;
  onSelectCase: (item: CaseItem) => void;
  onSeedCaseIntoGraph: (item: CaseItem) => void;
}

const LEAD_STATUSES: LeadStatus[] = ['À vérifier', 'En cours', 'Vérifié', 'Écarté'];
const ENTITY_TYPES: EntityType[] = [
  'Personne',
  'Entreprise / Fonds',
  'Organisme public',
  'Média',
  'Affaire',
];
const RELATION_TYPES: RelationType[] = [
  'Dirigeant',
  'Actionnaire',
  'Marché public',
  'Subvention',
  'Pantouflage',
  'Média',
  'CJIP / Affaire',
];

import { octet, useOctetTap, RAPPEL_EXPORT } from '../utils/octet';

export function NotebookTab({
  dossiers,
  activeDossier,
  allCases,
  onSelectDossier,
  onCreateDossier,
  onDeleteDossier,
  onUpdateDossier,
  onSelectCase,
  onSeedCaseIntoGraph,
}: NotebookTabProps) {
  const [newDossierName, setNewDossierName] = useState('');
  const [showNewDossier, setShowNewDossier] = useState(false);

  // Facts form
  const [factText, setFactText] = useState('');
  const [factSource, setFactSource] = useState('');
  const [factProv, setFactProv] = useState('Rapport officiel');

  // Leads form
  const [leadText, setLeadText] = useState('');

  // Timeline form
  const [evDate, setEvDate] = useState('');
  const [evType, setEvType] = useState<TimelineEvent['type']>('DecisionPublique');
  const [evTitle, setEvTitle] = useState('');
  const [evDetail, setEvDetail] = useState('');
  const [evSource, setEvSource] = useState('');

  // Graph form
  const [nodeLabel, setNodeLabel] = useState('');
  const [nodeType, setNodeType] = useState<EntityType>('Entreprise / Fonds');
  const [edgeSource, setEdgeSource] = useState('');
  const [edgeTarget, setEdgeTarget] = useState('');
  const [edgeRelation, setEdgeRelation] = useState<RelationType>('Actionnaire');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [seedCaseId, setSeedCaseId] = useState(allCases[0]?.id ?? '');

  const sortedTimeline = useMemo(
    () => [...activeDossier.timeline].sort((a, b) => a.date.localeCompare(b.date)),
    [activeDossier.timeline],
  );

  const matches90 = useMemo(() => detect90DayMatches(activeDossier.timeline), [activeDossier.timeline]);

  const pinnedCases = useMemo(
    () =>
      activeDossier.pinnedCaseIds
        .map((id) => allCases.find((c) => c.id === id))
        .filter((c): c is CaseItem => Boolean(c)),
    [activeDossier.pinnedCaseIds, allCases],
  );

  // Compute direct & indirect connected nodes (BFS) when a node is selected
  const graphHighlight = useMemo(() => {
    const direct = new Set<string>();
    const indirect = new Set<string>();
    const activeEdges = new Set<string>();
    if (!selectedNodeId) return { direct, indirect, activeEdges };

    // Depth 1 (direct)
    for (const e of activeDossier.edges) {
      if (e.sourceId === selectedNodeId) {
        direct.add(e.targetId);
        activeEdges.add(e.id);
      } else if (e.targetId === selectedNodeId) {
        direct.add(e.sourceId);
        activeEdges.add(e.id);
      }
    }

    // Depth >= 2 (indirect)
    const queue = Array.from(direct);
    const visited = new Set<string>([selectedNodeId, ...queue]);
    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (const e of activeDossier.edges) {
        let next: string | null = null;
        if (e.sourceId === curr) next = e.targetId;
        else if (e.targetId === curr) next = e.sourceId;
        if (next) {
          activeEdges.add(e.id);
          if (!visited.has(next)) {
            visited.add(next);
            indirect.add(next);
            queue.push(next);
          }
        }
      }
    }
    return { direct, indirect, activeEdges };
  }, [selectedNodeId, activeDossier.edges]);

  // SVG Layout coordinates for nodes (circular layout responsive)
  const nodePositions = useMemo(() => {
    const count = activeDossier.nodes.length;
    const map = new Map<string, { x: number; y: number }>();
    const cx = 360;
    const cy = 200;
    if (count === 1) {
      map.set(activeDossier.nodes[0].id, { x: cx, y: cy });
      return map;
    }
    activeDossier.nodes.forEach((n, idx) => {
      const ring = idx < 8 ? 0 : 1;
      const ringCount = ring === 0 ? Math.min(count, 8) : count - 8;
      const ringIdx = ring === 0 ? idx : idx - 8;
      const rx = ring === 0 ? 230 : 120;
      const ry = ring === 0 ? 135 : 70;
      const angle = (ringIdx / Math.max(1, ringCount)) * Math.PI * 2 - Math.PI / 2;
      map.set(n.id, {
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
      });
    });
    return map;
  }, [activeDossier.nodes]);

  function handleAddFact(e: React.FormEvent) {
    e.preventDefault();
    if (!factText.trim() || !factSource.trim()) return;
    onUpdateDossier({
      ...activeDossier,
      facts: [
        {
          id: `f_${Date.now()}`,
          texte: factText.trim(),
          source: factSource.trim(),
          provenance: factProv,
          dateAjout: new Date().toLocaleDateString('fr-FR'),
        },
        ...activeDossier.facts,
      ],
    });
    setFactText('');
    setFactSource('');
  }

  function handleAddLead(e: React.FormEvent) {
    e.preventDefault();
    if (!leadText.trim()) return;
    onUpdateDossier({
      ...activeDossier,
      leads: [
        {
          id: `l_${Date.now()}`,
          texte: leadText.trim(),
          statut: 'À vérifier',
          dateAjout: new Date().toLocaleDateString('fr-FR'),
        },
        ...activeDossier.leads,
      ],
    });
    setLeadText('');
  }

  function handleAddTimelineEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!evDate || !evTitle.trim()) return;
    onUpdateDossier({
      ...activeDossier,
      timeline: [
        ...activeDossier.timeline,
        {
          id: `ev_${Date.now()}`,
          date: evDate,
          type: evType,
          titre: evTitle.trim(),
          detail: evDetail.trim(),
          source: evSource.trim() || 'Source à préciser',
        },
      ],
    });
    setEvTitle('');
    setEvDetail('');
    setEvSource('');
  }

  function handleAddNode(e: React.FormEvent) {
    e.preventDefault();
    if (!nodeLabel.trim()) return;
    const node: GraphNode = {
      id: `n_${Date.now()}`,
      label: nodeLabel.trim(),
      type: nodeType,
    };
    onUpdateDossier({
      ...activeDossier,
      nodes: [...activeDossier.nodes, node],
    });
    setNodeLabel('');
  }

  function handleAddEdge(e: React.FormEvent) {
    e.preventDefault();
    if (!edgeSource || !edgeTarget || edgeSource === edgeTarget) return;
    const edge: GraphEdge = {
      id: `e_${Date.now()}`,
      sourceId: edgeSource,
      targetId: edgeTarget,
      relation: edgeRelation,
    };
    onUpdateDossier({
      ...activeDossier,
      edges: [...activeDossier.edges, edge],
    });
  }

  useOctetTap(() => {
    const noeud = activeDossier.nodes.find((n) => n.id === selectedNodeId);
    if (!noeud)
      return {
        term: 'Carnet & Graphe',
        plainText: 'Touchez un acteur du graphe, puis touchez-moi pour un résumé. Tout reste sur votre appareil.',
      };
    const lien = activeDossier.edges.find((e) => e.sourceId === noeud.id || e.targetId === noeud.id);
    const autre = lien && activeDossier.nodes.find((n) => n.id === (lien.sourceId === noeud.id ? lien.targetId : lien.sourceId));
    const source = allCases.find((c) => c.id === noeud.caseId)?.sources[0]?.url;
    return {
      term: noeud.label,
      plainText: `${lien && autre ? `Lien noté : ${lien.relation} avec ${autre.label}.` : 'Aucun lien noté pour cet acteur.'} ${
        source ? 'La fiche cite une source publique.' : 'Aucune source publique n’est jointe.'
      }`,
      sourceUrl: source,
    };
  });

  function handleExportPrintableHtml() {
    octet({ type: 'deontology', message: RAPPEL_EXPORT });
    const html = buildPrintableDossierHtml(activeDossier, allCases);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = activeDossier.nom.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'dossier';
    a.href = url;
    a.download = `dossier-${safeName}-${new Date().toISOString().slice(0, 10)}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section aria-label="Carnet d'enquête local, Frise 90 jours et Graphe anti-silos" className="space-y-8">
      {/* Header & Multi-dossier bar */}
      <div className="space-y-4 pb-4 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent-text)' }}>
              100 % stocké dans votre navigateur (zéro serveur)
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold">
              Carnet d’enquête, Frise 90 jours & Graphe anti-silos
            </h2>
          </div>

          <button
            type="button"
            onClick={handleExportPrintableHtml}
            className="app-btn-primary px-4 py-2.5 rounded-md text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Exporter Dossier HTML / PDF</span>
          </button>
        </div>

        {/* Dossier Selector */}
        <div className="flex flex-wrap items-center gap-2">
          {dossiers.map((d) => {
            const active = d.id === activeDossier.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  onSelectDossier(d.id);
                  setSelectedNodeId(null);
                }}
                aria-pressed={active}
                className="min-h-[48px] px-3.5 py-2 rounded-md text-sm font-semibold border cursor-pointer"
                style={
                  active
                    ? { backgroundColor: 'var(--accent)', color: '#FFFFFF', borderColor: 'var(--accent)' }
                    : { backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', borderColor: 'var(--border-hairline)' }
                }
              >
                {d.nom}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowNewDossier((v) => !v)}
            className="app-btn-secondary px-3.5 py-2 rounded-md text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Nouveau dossier</span>
          </button>

          {dossiers.length > 1 && (
            <button
              type="button"
              onClick={() => onDeleteDossier(activeDossier.id)}
              className="min-h-[48px] px-3 py-2 rounded-md border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              style={{
                borderColor: 'var(--accent-border)',
                color: 'var(--accent-text)',
                backgroundColor: 'var(--accent-soft)',
              }}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Supprimer ce dossier</span>
            </button>
          )}
        </div>

        {showNewDossier && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newDossierName.trim()) return;
              onCreateDossier(newDossierName.trim());
              setNewDossierName('');
              setShowNewDossier(false);
            }}
            className="flex flex-col sm:flex-row gap-2 max-w-lg"
          >
            <input
              type="text"
              value={newDossierName}
              onChange={(e) => setNewDossierName(e.target.value)}
              placeholder="Nom du nouveau dossier d'enquête..."
              className="app-input flex-1 px-3.5 py-2 rounded-md text-sm"
              required
            />
            <button type="submit" className="app-btn-primary px-4 py-2 rounded-md text-sm font-semibold cursor-pointer">
              Créer
            </button>
          </form>
        )}
      </div>

      {/* Pinned Index Cases */}
      {pinnedCases.length > 0 && (
        <div className="app-surface border rounded-md p-5 space-y-3">
          <h3 className="font-editorial text-lg font-bold">
            Fiches de l’Index épinglées dans ce dossier ({pinnedCases.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {pinnedCases.map((c) => (
              <div
                key={c.id}
                className="inline-flex items-center border rounded-sm overflow-hidden"
                style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-subtle)' }}
              >
                <button
                  type="button"
                  onClick={() => onSelectCase(c)}
                  className="min-h-[48px] px-3 text-sm font-semibold cursor-pointer hover:underline"
                >
                  {c.nom} →
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateDossier({
                      ...activeDossier,
                      pinnedCaseIds: activeDossier.pinnedCaseIds.filter((id) => id !== c.id),
                    })
                  }
                  aria-label={`Retirer ${c.nom}`}
                  className="min-h-[48px] px-3 border-l text-xs font-bold cursor-pointer"
                  style={{ borderColor: 'var(--border-hairline)', color: 'var(--accent-text)' }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 1. FAITS PUBLICS SOURCÉS vs 2. PISTES À VÉRIFIER */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* FAITS PUBLICS SOURCÉS */}
        <div className="app-surface border rounded-md p-5 space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent-text)' }}>
              Bloc étanche 1 · Source obligatoire
            </p>
            <h3 className="font-editorial text-xl font-bold">
              Faits publics sourcés ({activeDossier.facts.length})
            </h3>
          </div>

          <form onSubmit={handleAddFact} className="space-y-2.5">
            <textarea
              rows={2}
              value={factText}
              onChange={(e) => setFactText(e.target.value)}
              placeholder="Fait vérifié (date, montant, décision officielle...)"
              className="app-input w-full px-3 py-2 rounded-md text-sm"
              required
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={factSource}
                onChange={(e) => setFactSource(e.target.value)}
                placeholder="Source obligatoire (URL ou référence) *"
                className="app-input px-3 py-2 rounded-md text-sm"
                required
              />
              <select
                value={factProv}
                onChange={(e) => setFactProv(e.target.value)}
                className="app-input px-3 py-2 rounded-md text-sm"
              >
                <option value="Rapport officiel">Rapport officiel</option>
                <option value="Décision judiciaire / CJIP">Décision judiciaire / CJIP</option>
                <option value="API Entreprises / RNE">API Entreprises / RNE</option>
                <option value="BOAMP / Commande publique">BOAMP / Commande publique</option>
                <option value="Document CADA">Document CADA</option>
                <option value="HATVP / JORF">HATVP / JORF</option>
              </select>
            </div>
            <button type="submit" className="app-btn-primary px-4 py-2 rounded-md text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer">
              <Plus className="w-4 h-4" />
              <span>Ajouter un fait sourcé</span>
            </button>
          </form>

          <ul className="space-y-2.5">
            {activeDossier.facts.length === 0 ? (
              <li className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Aucun fait enregistré pour l’instant. Vous pouvez aussi cliquer sur « + Carnet » dans l’onglet Live.
              </li>
            ) : (
              activeDossier.facts.map((f) => (
                <li
                  key={f.id}
                  className="app-subtle border rounded-sm p-3.5 space-y-1.5 text-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
                      {f.provenance} · {f.dateAjout}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateDossier({
                          ...activeDossier,
                          facts: activeDossier.facts.filter((x) => x.id !== f.id),
                        })
                      }
                      aria-label="Supprimer ce fait"
                      className="min-h-[48px] min-w-[48px] -my-3 -mr-2 flex items-center justify-center cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p>{f.texte}</p>
                  <p className="text-xs break-all" style={{ color: 'var(--text-muted)' }}>
                    Source : {f.source}
                  </p>
                </li>
              ))
            )}
          </ul>
        </div>

        {/* PISTES À VÉRIFIER */}
        <div className="app-surface border rounded-md p-5 space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
              Bloc étanche 2 · Présomption d’innocence
            </p>
            <h3 className="font-editorial text-xl font-bold">
              Pistes à vérifier ({activeDossier.leads.length})
            </h3>
          </div>

          <form onSubmit={handleAddLead} className="space-y-2.5">
            <textarea
              rows={2}
              value={leadText}
              onChange={(e) => setLeadText(e.target.value)}
              placeholder="Hypothèse, question d'audition ou vérification à effectuer..."
              className="app-input w-full px-3 py-2 rounded-md text-sm"
              required
            />
            <button type="submit" className="app-btn-secondary px-4 py-2 rounded-md text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer">
              <Plus className="w-4 h-4" />
              <span>Ajouter une piste</span>
            </button>
          </form>

          <ul className="space-y-2.5">
            {activeDossier.leads.length === 0 ? (
              <li className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Aucune piste enregistrée. Vous pouvez ajouter des check-lists depuis les 50 Mécanismes.
              </li>
            ) : (
              activeDossier.leads.map((l) => (
                <li
                  key={l.id}
                  className="app-subtle border rounded-sm p-3.5 space-y-2 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <select
                      aria-label="Statut de la piste"
                      value={l.statut}
                      onChange={(e) =>
                        onUpdateDossier({
                          ...activeDossier,
                          leads: activeDossier.leads.map((x) =>
                            x.id === l.id ? { ...x, statut: e.target.value as LeadStatus } : x,
                          ),
                        })
                      }
                      className="app-input px-2.5 py-1 rounded-sm text-xs font-semibold"
                    >
                      {LEAD_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateDossier({
                          ...activeDossier,
                          leads: activeDossier.leads.filter((x) => x.id !== l.id),
                        })
                      }
                      aria-label="Supprimer cette piste"
                      className="min-h-[48px] min-w-[48px] flex items-center justify-center cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p>{l.texte}</p>
                  {l.origine && (
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      Origine : {l.origine}
                    </p>
                  )}
                </li>
              ))
            )}
          </ul>
        </div>
      </div>

      {/* 3. FRISE CHRONOLOGIQUE 90 JOURS */}
      <div className="app-surface border rounded-md p-5 sm:p-7 space-y-5">
        <div className="flex items-start gap-2.5">
          <CalendarClock className="w-5 h-5 mt-1 shrink-0" style={{ color: 'var(--accent-text)' }} />
          <div>
            <h3 className="font-editorial text-2xl font-bold">
              Frise 90 jours « Décision publique ↔ Mouvement privé »
            </h3>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Tri chronologique automatique. Dès qu’une décision publique et un mouvement privé sont espacés de 90 jours ou moins, l’outil affiche une alerte factuelle de coïncidence chronologique à documenter.
            </p>
          </div>
        </div>

        <form onSubmit={handleAddTimelineEvent} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="date"
            value={evDate}
            onChange={(e) => setEvDate(e.target.value)}
            aria-label="Date de l'événement"
            className="app-input px-3 py-2 rounded-md text-sm font-mono-num"
            required
          />
          <select
            value={evType}
            onChange={(e) => setEvType(e.target.value as TimelineEvent['type'])}
            aria-label="Type d'événement"
            className="app-input px-3 py-2 rounded-md text-sm"
          >
            <option value="DecisionPublique">Décision publique</option>
            <option value="MouvementPrive">Mouvement privé</option>
          </select>
          <input
            type="text"
            value={evTitle}
            onChange={(e) => setEvTitle(e.target.value)}
            placeholder="Titre (ex. : Décret / Embauche) *"
            className="app-input px-3 py-2 rounded-md text-sm"
            required
          />
          <input
            type="text"
            value={evSource}
            onChange={(e) => setEvSource(e.target.value)}
            placeholder="Source (JORF, HATVP, BODACC)"
            className="app-input px-3 py-2 rounded-md text-sm"
          />
          <button type="submit" className="app-btn-primary px-4 py-2 rounded-md text-sm font-semibold cursor-pointer">
            + Ajouter à la frise
          </button>
          <input
            type="text"
            value={evDetail}
            onChange={(e) => setEvDetail(e.target.value)}
            placeholder="Précision factuelle courte (facultatif)"
            className="app-input px-3 py-2 rounded-md text-sm sm:col-span-2 lg:col-span-5"
          />
        </form>

        {/* Automatic <= 90 days factual detection */}
        {matches90.length > 0 && (
          <div
            className="p-4 rounded-md border space-y-2"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent-border)',
              color: 'var(--accent-text)',
            }}
          >
            <p className="text-sm font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Détection automatique : {matches90.length} proximité(s) ≤ 90 jours</span>
            </p>
            <ul className="space-y-1 text-sm">
              {matches90.map((m, idx) => (
                <li key={idx}>
                  <strong className="font-mono-num">Écart : {m.days} jours</strong> — coïncidence chronologique à documenter entre « {m.labelA} » et « {m.labelB} ».
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Sorted events */}
        {sortedTimeline.length > 0 ? (
          <ol className="space-y-3">
            {sortedTimeline.map((ev) => (
              <li
                key={ev.id}
                className="app-subtle border rounded-md p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono-num font-bold">{ev.date}</span>
                    <span>·</span>
                    <span
                      className="font-semibold uppercase tracking-wider"
                      style={{ color: ev.type === 'DecisionPublique' ? 'var(--accent-text)' : 'var(--text-primary)' }}
                    >
                      {ev.type === 'DecisionPublique' ? 'Décision publique' : 'Mouvement privé'}
                    </span>
                  </div>
                  <p className="text-sm font-bold">{ev.titre}</p>
                  {ev.detail && (
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {ev.detail}
                    </p>
                  )}
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Source : {ev.source}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateDossier({
                      ...activeDossier,
                      timeline: activeDossier.timeline.filter((x) => x.id !== ev.id),
                    })
                  }
                  aria-label="Supprimer cet événement"
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center shrink-0 cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm" style={{ color: 'var(--text-muted)' }}>
            <span>Aucun événement sur la frise. Ajoutez des dates publiques et privées pour activer le détecteur 90 jours.</span>
            <button
              type="button"
              onClick={() =>
                onUpdateDossier({
                  ...activeDossier,
                  timeline: [
                    {
                      id: `ev_demo_1_${Date.now()}`,
                      date: '2020-06-17',
                      type: 'DecisionPublique',
                      titre: 'Ordonnance n° 2020-739 réorganisant Bpifrance',
                      detail: 'Transformation en établissement bancaire unique (exemple public daté).',
                      source: 'Légifrance / JORF',
                    },
                    {
                      id: `ev_demo_2_${Date.now()}`,
                      date: '2020-08-10',
                      type: 'MouvementPrive',
                      titre: 'Exemple de mouvement privé à comparer (< 90 j)',
                      detail: 'Remplacez par vos propres dates vérifiées (BODACC, HATVP).',
                      source: 'Exemple pédagogique',
                    },
                  ],
                })
              }
              className="min-h-[48px] px-3 py-1.5 rounded-sm border text-xs font-semibold cursor-pointer"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              Charger un exemple 90 jours
            </button>
          </div>
        )}
      </div>

      {/* 4. GRAPHE ANTI-SILOS SVG GLOBAL */}
      <div className="app-surface border rounded-md p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Network className="w-5 h-5 mt-1 shrink-0" style={{ color: 'var(--accent-text)' }} />
            <div>
              <h3 className="font-editorial text-2xl font-bold">
                Graphe anti-silos SVG global ({activeDossier.nodes.length} entités · {activeDossier.edges.length} liens)
              </h3>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Pré-alimentez le graphe depuis n’importe quelle fiche de l’Index ou ajoutez vos propres entités et liens. Touchez un nœud pour éclairer toutes ses connexions directes et indirectes.
              </p>
            </div>
          </div>
        </div>

        {/* Pre-populate from Index */}
        <div className="flex flex-col sm:flex-row gap-2">
          <select
            value={seedCaseId}
            onChange={(e) => setSeedCaseId(e.target.value)}
            aria-label="Choisir une fiche de l'Index à injecter dans le graphe"
            className="app-input flex-1 px-3 py-2 rounded-md text-sm"
          >
            {allCases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nom} ({c.categorie})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              const found = allCases.find((c) => c.id === seedCaseId);
              if (found) onSeedCaseIntoGraph(found);
            }}
            className="app-btn-secondary px-4 py-2 rounded-md text-sm font-semibold shrink-0 cursor-pointer"
          >
            + Injecter cette fiche & ses liens
          </button>
        </div>

        {/* Manual Entity & Edge forms */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <form onSubmit={handleAddNode} className="app-subtle border rounded-md p-4 space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider">Ajouter une entité</h4>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={nodeLabel}
                onChange={(e) => setNodeLabel(e.target.value)}
                placeholder="Nom de l'entité..."
                className="app-input flex-1 px-3 py-2 rounded-md text-sm"
                required
              />
              <select
                value={nodeType}
                onChange={(e) => setNodeType(e.target.value as EntityType)}
                className="app-input px-3 py-2 rounded-md text-sm"
              >
                {ENTITY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="app-btn-primary px-4 py-2 rounded-md text-xs font-semibold cursor-pointer">
              + Ajouter l’entité
            </button>
          </form>

          <form onSubmit={handleAddEdge} className="app-subtle border rounded-md p-4 space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider">Ajouter un lien qualifié</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={edgeSource}
                onChange={(e) => setEdgeSource(e.target.value)}
                className="app-input px-2.5 py-2 rounded-md text-xs"
                required
              >
                <option value="">Source...</option>
                {activeDossier.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
              <select
                value={edgeRelation}
                onChange={(e) => setEdgeRelation(e.target.value as RelationType)}
                className="app-input px-2.5 py-2 rounded-md text-xs"
              >
                {RELATION_TYPES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <select
                value={edgeTarget}
                onChange={(e) => setEdgeTarget(e.target.value)}
                className="app-input px-2.5 py-2 rounded-md text-xs"
                required
              >
                <option value="">Cible...</option>
                {activeDossier.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={activeDossier.nodes.length < 2}
              className="app-btn-primary px-4 py-2 rounded-md text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              + Relier les deux entités
            </button>
          </form>
        </div>

        {/* SVG Graph Canvas */}
        {activeDossier.nodes.length > 0 ? (
          <div className="space-y-3">
            {selectedNodeId && (
              <div
                className="p-3 rounded-sm border text-xs flex flex-wrap items-center justify-between gap-2"
                style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent-text)' }}
              >
                <span>
                  Nœud sélectionné :{' '}
                  <strong>{activeDossier.nodes.find((n) => n.id === selectedNodeId)?.label}</strong> —{' '}
                  {graphHighlight.direct.size} lien(s) direct(s), {graphHighlight.indirect.size} lien(s) indirect(s) éclairés.
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedNodeId(null)}
                  className="underline font-bold cursor-pointer min-h-[48px] px-2"
                >
                  Tout afficher
                </button>
              </div>
            )}

            <div
              className="w-full overflow-hidden rounded-md border"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)' }}
            >
              <svg
                viewBox="0 0 720 400"
                className="w-full h-auto block"
                role="img"
                aria-label="Graphe anti-silos interactif du dossier"
              >
                {/* Edges */}
                {activeDossier.edges.map((e) => {
                  const p1 = nodePositions.get(e.sourceId);
                  const p2 = nodePositions.get(e.targetId);
                  if (!p1 || !p2) return null;
                  const isHighlighted = !selectedNodeId || graphHighlight.activeEdges.has(e.id);
                  const mx = (p1.x + p2.x) / 2;
                  const my = (p1.y + p2.y) / 2;
                  return (
                    <g key={e.id} opacity={isHighlighted ? 1 : 0.2}>
                      <line
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke={selectedNodeId && graphHighlight.activeEdges.has(e.id) ? 'var(--accent-text)' : 'var(--border-strong)'}
                        strokeWidth={selectedNodeId && graphHighlight.activeEdges.has(e.id) ? '2.2' : '1.4'}
                      />
                      <rect
                        x={mx - 42}
                        y={my - 9}
                        width="84"
                        height="18"
                        rx="3"
                        fill="var(--bg-surface)"
                        stroke="var(--border-hairline)"
                        strokeWidth="0.8"
                      />
                      <text
                        x={mx}
                        y={my + 3}
                        textAnchor="middle"
                        fill="var(--text-secondary)"
                        fontSize="9"
                        fontWeight="600"
                      >
                        {e.relation}
                      </text>
                    </g>
                  );
                })}

                {/* Nodes */}
                {activeDossier.nodes.map((n) => {
                  const pos = nodePositions.get(n.id);
                  if (!pos) return null;
                  const isSelected = selectedNodeId === n.id;
                  const isDirect = graphHighlight.direct.has(n.id);
                  const isIndirect = graphHighlight.indirect.has(n.id);
                  const dimmed = Boolean(selectedNodeId && !isSelected && !isDirect && !isIndirect);

                  return (
                    <g
                      key={n.id}
                      onClick={() => setSelectedNodeId(isSelected ? null : n.id)}
                      className="cursor-pointer"
                      opacity={dimmed ? 0.25 : 1}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedNodeId(isSelected ? null : n.id);
                        }
                      }}
                    >
                      <rect
                        x={pos.x - 74}
                        y={pos.y - 22}
                        width="148"
                        height="44"
                        rx="6"
                        fill={isSelected ? 'var(--accent)' : 'var(--bg-surface)'}
                        stroke={
                          isSelected || isDirect
                            ? 'var(--accent-text)'
                            : isIndirect
                              ? 'var(--text-primary)'
                              : 'var(--border-strong)'
                        }
                        strokeWidth={isSelected || isDirect ? '2.2' : '1.3'}
                      />
                      <text
                        x={pos.x}
                        y={pos.y - 3}
                        textAnchor="middle"
                        fill={isSelected ? '#FFFFFF' : 'var(--text-primary)'}
                        fontSize="10.5"
                        fontWeight="700"
                      >
                        {n.label.length > 22 ? `${n.label.slice(0, 20)}…` : n.label}
                      </text>
                      <text
                        x={pos.x}
                        y={pos.y + 12}
                        textAnchor="middle"
                        fill={isSelected ? '#FDE8E8' : 'var(--text-muted)'}
                        fontSize="8.5"
                      >
                        {n.type}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* List of entities with quick delete */}
            <div className="flex flex-wrap gap-2">
              {activeDossier.nodes.map((n) => (
                <div
                  key={n.id}
                  className="inline-flex items-center border rounded-sm overflow-hidden text-xs"
                  style={{
                    borderColor: selectedNodeId === n.id ? 'var(--accent-text)' : 'var(--border-hairline)',
                    backgroundColor: 'var(--bg-subtle)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedNodeId(selectedNodeId === n.id ? null : n.id)}
                    className="min-h-[48px] px-3 font-semibold cursor-pointer"
                  >
                    {n.label} ({n.type})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedNodeId === n.id) setSelectedNodeId(null);
                      onUpdateDossier({
                        ...activeDossier,
                        nodes: activeDossier.nodes.filter((x) => x.id !== n.id),
                        edges: activeDossier.edges.filter((e) => e.sourceId !== n.id && e.targetId !== n.id),
                      });
                    }}
                    aria-label={`Supprimer ${n.label} du graphe`}
                    className="min-h-[48px] px-2.5 border-l font-bold cursor-pointer"
                    style={{ borderColor: 'var(--border-hairline)', color: 'var(--accent-text)' }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Le graphe de ce dossier est vide. Cliquez sur « + Injecter cette fiche & ses liens » ci-dessus pour visualiser instantanément les connexions d’un dossier de l’Index.
          </p>
        )}
      </div>
    </section>
  );
}
