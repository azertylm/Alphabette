import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Download,
  ExternalLink,
  FileText,
  Network,
  Plus,
  Trash2,
} from 'lucide-react';
import { buildNotebookExportHtml, downloadPrintableHtml } from '../utils/exportHtml';
import type {
  GraphRelation,
  NotebookData,
  SavedDossierNote,
  TimelineEntry,
} from '../types';

interface NotebookModuleProps {
  notebook: NotebookData;
  onChangeNotebook: (next: NotebookData) => void;
}

type NotebookSubTab = 'dossiers' | 'chronologie' | 'graphe';

function diffDays(dateA: string, dateB: string): number {
  const a = new Date(dateA).getTime();
  const b = new Date(dateB).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return Infinity;
  return Math.round(Math.abs(b - a) / (1000 * 60 * 60 * 24));
}

import { octet, useOctetTap, RAPPEL_EXPORT } from '../utils/octet';

export function NotebookModule({ notebook, onChangeNotebook }: NotebookModuleProps) {
  const [subTab, setSubTab] = useState<NotebookSubTab>('dossiers');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // Manual note form
  const [noteTitle, setNoteTitle] = useState('');
  const [noteFacts, setNoteFacts] = useState('');
  const [noteLeads, setNoteLeads] = useState('');
  const [noteSourceUrl, setNoteSourceUrl] = useState('');

  // Timeline form
  const [tlDate, setTlDate] = useState('');
  const [tlKind, setTlKind] = useState<TimelineEntry['kind']>('decision_publique');
  const [tlActor, setTlActor] = useState('');
  const [tlDesc, setTlDesc] = useState('');
  const [tlUrl, setTlUrl] = useState('');

  // Graph relation form
  const [entityA, setEntityA] = useState('');
  const [relationLabel, setRelationLabel] = useState('');
  const [entityB, setEntityB] = useState('');
  const [relSourceUrl, setRelSourceUrl] = useState('');
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

  useOctetTap(() => {
    const lien = notebook.relations.find((r) => r.entityA === selectedNode || r.entityB === selectedNode);
    if (!lien)
      return {
        term: 'Carnet & Graphe',
        plainText: 'Touchez un acteur du graphe, puis touchez-moi pour un résumé. Tout reste sur votre appareil.',
      };
    return {
      term: selectedNode ?? lien.entityA,
      plainText: `Lien noté : ${lien.entityA}, ${lien.relation}, ${lien.entityB}. ${
        lien.sourceUrl ? 'Une source publique est jointe.' : 'Aucune source publique n’est renseignée pour ce lien.'
      }`,
      sourceUrl: lien.sourceUrl,
    };
  });

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || (!noteFacts.trim() && !noteLeads.trim())) return;
    const entry: SavedDossierNote = {
      id: `note-${Date.now()}`,
      title: noteTitle.trim(),
      createdAt: new Date().toISOString(),
      verifiedFacts: noteFacts.trim() || 'Non renseigné.',
      leadsToCheck: noteLeads.trim() || 'Non renseigné.',
      sourceLinks:
        noteSourceUrl.trim().startsWith('http')
          ? [{ label: 'Source vérifiée', url: noteSourceUrl.trim() }]
          : [],
    };
    onChangeNotebook({ ...notebook, dossiers: [entry, ...notebook.dossiers] });
    setNoteTitle('');
    setNoteFacts('');
    setNoteLeads('');
    setNoteSourceUrl('');
  };

  const handleDeleteDossier = (id: string) => {
    onChangeNotebook({
      ...notebook,
      dossiers: notebook.dossiers.filter((d) => d.id !== id),
    });
  };

  const handleAddTimeline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tlDate || !tlActor.trim() || !tlDesc.trim()) return;
    const item: TimelineEntry = {
      id: `tl-${Date.now()}`,
      date: tlDate,
      kind: tlKind,
      actor: tlActor.trim(),
      description: tlDesc.trim(),
      sourceUrl: tlUrl.trim().startsWith('http') ? tlUrl.trim() : undefined,
    };
    onChangeNotebook({ ...notebook, timeline: [...notebook.timeline, item] });
    setTlDate('');
    setTlActor('');
    setTlDesc('');
    setTlUrl('');
  };

  const handleDeleteTimeline = (id: string) => {
    onChangeNotebook({
      ...notebook,
      timeline: notebook.timeline.filter((t) => t.id !== id),
    });
  };

  const handleAddRelation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entityA.trim() || !relationLabel.trim() || !entityB.trim()) return;
    const rel: GraphRelation = {
      id: `rel-${Date.now()}`,
      entityA: entityA.trim(),
      relation: relationLabel.trim(),
      entityB: entityB.trim(),
      sourceUrl: relSourceUrl.trim().startsWith('http') ? relSourceUrl.trim() : undefined,
    };
    onChangeNotebook({ ...notebook, relations: [...notebook.relations, rel] });
    setEntityA('');
    setRelationLabel('');
    setEntityB('');
    setRelSourceUrl('');
  };

  const handleDeleteRelation = (id: string) => {
    onChangeNotebook({
      ...notebook,
      relations: notebook.relations.filter((r) => r.id !== id),
    });
  };

  const sortedTimeline = useMemo(
    () => [...notebook.timeline].sort((a, b) => a.date.localeCompare(b.date)),
    [notebook.timeline]
  );

  // Deterministic circular SVG layout for entity connection graph
  const graphLayout = useMemo(() => {
    const nodeNames = Array.from(
      new Set(notebook.relations.flatMap((r) => [r.entityA, r.entityB]))
    );
    const width = 640;
    const height = 380;
    const cx = width / 2;
    const cy = height / 2;
    const radiusX = nodeNames.length <= 2 ? 170 : 210;
    const radiusY = nodeNames.length <= 2 ? 40 : 125;

    const nodes = nodeNames.map((name, idx) => {
      const angle = (idx / Math.max(nodeNames.length, 1)) * Math.PI * 2 - Math.PI / 2;
      const x = nodeNames.length === 1 ? cx : cx + Math.cos(angle) * radiusX;
      const y = nodeNames.length === 1 ? cy : cy + Math.sin(angle) * radiusY;
      const degree = notebook.relations.filter(
        (r) => r.entityA === name || r.entityB === name
      ).length;
      return { name, x, y, degree };
    });

    const nodeMap = new Map(nodes.map((n) => [n.name, n]));
    const edges = notebook.relations
      .map((rel) => {
        const from = nodeMap.get(rel.entityA);
        const to = nodeMap.get(rel.entityB);
        if (!from || !to) return null;
        return { rel, from, to };
      })
      .filter((e): e is { rel: GraphRelation; from: (typeof nodes)[number]; to: (typeof nodes)[number] } =>
        Boolean(e)
      );

    return { width, height, nodes, edges };
  }, [notebook.relations]);

  const handleExportHtml = () => {
    octet({ type: 'deontology', message: RAPPEL_EXPORT });
    const html = buildNotebookExportHtml(notebook);
    downloadPrintableHtml(
      `vigie-publique-carnet-${new Date().toISOString().slice(0, 10)}.html`,
      html
    );
  };

  const handleExportJson = () => {
    octet({ type: 'deontology', message: RAPPEL_EXPORT });
    const blob = new Blob([JSON.stringify(notebook, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vigie-publique-carnet-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleConfirmClearAll = () => {
    onChangeNotebook({ dossiers: [], timeline: [], relations: [] });
    setSelectedNode(null);
    setConfirmClearAll(false);
  };

  return (
    <div className="space-y-5">
      {/* En-tête du carnet & actions d'export / effacement */}
      <section className="vp-card rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold">
              Carnet d’enquête 100 % local & graphe de connexions
            </h2>
            <p className="text-xs sm:text-sm text-[var(--vp-text-muted)] mt-1">
              Toutes vos fiches, dates et relations restent stockées uniquement dans le{' '}
              <code className="font-mono-data">localStorage</code> de cet appareil. Zéro serveur.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportHtml}
              className="vp-btn-secondary min-h-[44px] px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              Export HTML
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="vp-btn-secondary min-h-[44px] px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              Export JSON
            </button>
          </div>
        </div>

        {/* Sous-onglets du carnet */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'dossiers'}
            onClick={() => setSubTab('dossiers')}
            className={`min-h-[48px] px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 border ${
              subTab === 'dossiers' ? 'vp-btn-primary border-transparent' : 'vp-btn-secondary'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            Fiches & notes ({notebook.dossiers.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'chronologie'}
            onClick={() => setSubTab('chronologie')}
            className={`min-h-[48px] px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 border ${
              subTab === 'chronologie' ? 'vp-btn-primary border-transparent' : 'vp-btn-secondary'
            }`}
          >
            <CalendarClock className="w-4 h-4 shrink-0" />
            Frise 90 jours ({notebook.timeline.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'graphe'}
            onClick={() => setSubTab('graphe')}
            className={`min-h-[48px] px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 border ${
              subTab === 'graphe' ? 'vp-btn-primary border-transparent' : 'vp-btn-secondary'
            }`}
          >
            <Network className="w-4 h-4 shrink-0" />
            Graphe liens ({notebook.relations.length})
          </button>
        </div>
      </section>

      {/* SOUS-ONGLET 1 : FICHES & NOTES */}
      {subTab === 'dossiers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleAddNote} className="lg:col-span-5 vp-card rounded-xl p-4 sm:p-5 space-y-3">
            <h3 className="text-base font-semibold">Ajouter une note structurée</h3>
            <div>
              <label htmlFor="nb-title" className="block text-xs font-semibold mb-1">
                Titre du dossier ou de l’entité
              </label>
              <input
                id="nb-title"
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Ex. Marché informatique 2025 — Société X"
                className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm"
              />
            </div>
            <div>
              <label htmlFor="nb-facts" className="block text-xs font-semibold mb-1">
                Faits publics vérifiés (datés et sourcés)
              </label>
              <textarea
                id="nb-facts"
                rows={3}
                value={noteFacts}
                onChange={(e) => setNoteFacts(e.target.value)}
                placeholder="Ex. Avis BOAMP n°..., montant attribué, noms figurant au RCS..."
                className="vp-input w-full p-3 rounded-lg text-sm"
              />
            </div>
            <div>
              <label htmlFor="nb-leads" className="block text-xs font-semibold mb-1">
                Pistes à vérifier / questions contradictoires
              </label>
              <textarea
                id="nb-leads"
                rows={3}
                value={noteLeads}
                onChange={(e) => setNoteLeads(e.target.value)}
                placeholder="Ex. Demander les avenants par CADA, vérifier les réserves HATVP..."
                className="vp-input w-full p-3 rounded-lg text-sm"
              />
            </div>
            <div>
              <label htmlFor="nb-url" className="block text-xs font-semibold mb-1">
                Lien officiel de référence (facultatif)
              </label>
              <input
                id="nb-url"
                type="url"
                value={noteSourceUrl}
                onChange={(e) => setNoteSourceUrl(e.target.value)}
                placeholder="https://..."
                className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={!noteTitle.trim()}
              className="vp-btn-primary w-full min-h-[48px] px-4 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              Enregistrer dans le carnet local
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {notebook.dossiers.length === 0 ? (
              <div className="vp-card rounded-xl p-6 text-sm text-[var(--vp-text-muted)]">
                Aucune fiche enregistrée. Vous pouvez sauvegarder une recherche Open Data depuis
                l’onglet « Enquête Open Data » ou créer une note manuelle ci-contre.
              </div>
            ) : (
              notebook.dossiers.map((dossier) => (
                <article key={dossier.id} className="vp-card rounded-xl p-4 sm:p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="text-base font-semibold">{dossier.title}</h4>
                      <p className="text-xs font-mono-data text-[var(--vp-text-muted)] mt-0.5">
                        {dossier.siren ? `SIREN ${dossier.siren} · ` : ''}
                        {new Date(dossier.createdAt).toLocaleString('fr-FR')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteDossier(dossier.id)}
                      aria-label={`Supprimer ${dossier.title}`}
                      className="vp-btn-secondary min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="vp-surface-muted p-3 rounded-lg space-y-1">
                      <p className="font-semibold text-[var(--vp-accent-ink)]">Faits publics vérifiés</p>
                      <p className="whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                        {dossier.verifiedFacts}
                      </p>
                    </div>
                    <div className="vp-surface-muted p-3 rounded-lg space-y-1">
                      <p className="font-semibold">Pistes d’enquête à vérifier</p>
                      <p className="whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                        {dossier.leadsToCheck}
                      </p>
                    </div>
                  </div>

                  {dossier.sourceLinks.length > 0 && (
                    <div className="flex flex-wrap gap-3 text-xs pt-1">
                      {dossier.sourceLinks.slice(0, 6).map((lnk, idx) => (
                        <a
                          key={idx}
                          href={lnk.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 underline text-[var(--vp-accent-ink)]"
                        >
                          {lnk.label}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {/* SOUS-ONGLET 2 : FRISE CHRONOLOGIQUE (DÉCISION PUBLIQUE ↔ MOUVEMENT PRIVÉ) */}
      {subTab === 'chronologie' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddTimeline}
            className="lg:col-span-5 vp-card rounded-xl p-4 sm:p-5 space-y-3"
          >
            <h3 className="text-base font-semibold">
              Ajouter un jalon (Décision publique ↔ Mouvement privé)
            </h3>
            <p className="text-xs text-[var(--vp-text-muted)]">
              Signale automatiquement les écarts inférieurs ou égaux à 90 jours entre une décision
              publique et un mouvement privé (Détecteur n°20).
            </p>
            <div>
              <label htmlFor="tl-date" className="block text-xs font-semibold mb-1">
                Date exacte (pièce officielle)
              </label>
              <input
                id="tl-date"
                type="date"
                value={tlDate}
                onChange={(e) => setTlDate(e.target.value)}
                required
                className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm font-mono-data"
              />
            </div>
            <div>
              <label htmlFor="tl-kind" className="block text-xs font-semibold mb-1">
                Nature de l’événement
              </label>
              <select
                id="tl-kind"
                value={tlKind}
                onChange={(e) => setTlKind(e.target.value as TimelineEntry['kind'])}
                className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm"
              >
                <option value="decision_publique">Décision publique (arrêté, marché, subvention, décret)</option>
                <option value="mouvement_prive">Mouvement privé (nomination, cession, création société, mandat)</option>
              </select>
            </div>
            <div>
              <label htmlFor="tl-actor" className="block text-xs font-semibold mb-1">
                Acteur / Institution / Société
              </label>
              <input
                id="tl-actor"
                type="text"
                value={tlActor}
                onChange={(e) => setTlActor(e.target.value)}
                placeholder="Ex. Direction générale / Société X"
                required
                className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm"
              />
            </div>
            <div>
              <label htmlFor="tl-desc" className="block text-xs font-semibold mb-1">
                Description factuelle
              </label>
              <textarea
                id="tl-desc"
                rows={3}
                value={tlDesc}
                onChange={(e) => setTlDesc(e.target.value)}
                placeholder="Ex. Attribution du lot 2 (BOAMP n°...) ou publication au BODACC..."
                required
                className="vp-input w-full p-3 rounded-lg text-sm"
              />
            </div>
            <div>
              <label htmlFor="tl-url" className="block text-xs font-semibold mb-1">
                URL de preuve (facultatif)
              </label>
              <input
                id="tl-url"
                type="url"
                value={tlUrl}
                onChange={(e) => setTlUrl(e.target.value)}
                placeholder="https://www.legifrance.gouv.fr/..."
                className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm"
              />
            </div>
            <button
              type="submit"
              className="vp-btn-primary w-full min-h-[48px] px-4 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Ajouter à la frise
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {sortedTimeline.length === 0 ? (
              <div className="vp-card rounded-xl p-6 text-sm text-[var(--vp-text-muted)]">
                Aucun jalon chronologique enregistré. Ajoutez des dates sourcées pour mesurer
                objectivement les intervalles entre décisions publiques et mouvements privés.
              </div>
            ) : (
              sortedTimeline.map((item, idx) => {
                const prev = idx > 0 ? sortedTimeline[idx - 1] : null;
                const gap = prev ? diffDays(prev.date, item.date) : null;
                const closeOpposite =
                  prev && prev.kind !== item.kind && gap !== null && gap <= 90;

                return (
                  <React.Fragment key={item.id}>
                    {closeOpposite && (
                      <div className="px-3.5 py-2 rounded-lg border border-[var(--vp-accent-ink)] bg-[var(--vp-accent-soft)] text-xs font-medium">
                        Proximité chronologique constatée : <strong>{gap} jour(s)</strong> entre un
                        jalon public et un jalon privé (indice calendaire neutre à vérifier).
                      </div>
                    )}
                    <article className="vp-card rounded-xl p-4 flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="text-xs text-[var(--vp-text-muted)]">
                          <span className="font-mono-data font-semibold text-[var(--vp-text)]">
                            {item.date}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-semibold text-[var(--vp-accent-ink)]">
                            {item.kind === 'decision_publique'
                              ? 'Décision publique'
                              : 'Mouvement privé'}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{item.actor}</span>
                        </div>
                        <p className="text-xs sm:text-sm leading-relaxed">{item.description}</p>
                        {item.sourceUrl && (
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs underline text-[var(--vp-accent-ink)]"
                          >
                            Source officielle
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteTimeline(item.id)}
                        aria-label={`Supprimer l’événement du ${item.date}`}
                        className="vp-btn-secondary min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </article>
                  </React.Fragment>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* SOUS-ONGLET 3 : GRAPHE SVG DE CONNEXIONS */}
      {subTab === 'graphe' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddRelation}
            className="lg:col-span-4 vp-card rounded-xl p-4 sm:p-5 space-y-3"
          >
            <h3 className="text-base font-semibold">Ajouter une relation vérifiée</h3>
            <div>
              <label htmlFor="gr-a" className="block text-xs font-semibold mb-1">
                Entité A (personne, société, institution)
              </label>
              <input
                id="gr-a"
                type="text"
                value={entityA}
                onChange={(e) => setEntityA(e.target.value)}
                placeholder="Ex. Holding Alpha"
                required
                className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm"
              />
            </div>
            <div>
              <label htmlFor="gr-rel" className="block text-xs font-semibold mb-1">
                Nature factuelle du lien
              </label>
              <input
                id="gr-rel"
                type="text"
                value={relationLabel}
                onChange={(e) => setRelationLabel(e.target.value)}
                placeholder="Ex. détient 100 %, dirigeant, marché BOAMP..."
                required
                className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm"
              />
            </div>
            <div>
              <label htmlFor="gr-b" className="block text-xs font-semibold mb-1">
                Entité B
              </label>
              <input
                id="gr-b"
                type="text"
                value={entityB}
                onChange={(e) => setEntityB(e.target.value)}
                placeholder="Ex. Filiale Bêta SAS"
                required
                className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm"
              />
            </div>
            <div>
              <label htmlFor="gr-url" className="block text-xs font-semibold mb-1">
                URL de preuve (RCS, HATVP, BOAMP...)
              </label>
              <input
                id="gr-url"
                type="url"
                value={relSourceUrl}
                onChange={(e) => setRelSourceUrl(e.target.value)}
                placeholder="https://..."
                className="vp-input w-full min-h-[48px] px-3 rounded-lg text-sm"
              />
            </div>
            <button
              type="submit"
              className="vp-btn-primary w-full min-h-[48px] px-4 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Relier dans le graphe
            </button>
          </form>

          <div className="lg:col-span-8 space-y-4">
            <div className="vp-card rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold">
                  Carte SVG interactive ({graphLayout.nodes.length} acteur(s) ·{' '}
                  {graphLayout.edges.length} lien(s))
                </h4>
                {selectedNode && (
                  <button
                    type="button"
                    onClick={() => setSelectedNode(null)}
                    className="text-xs underline text-[var(--vp-accent-ink)]"
                  >
                    Réinitialiser la sélection ({selectedNode})
                  </button>
                )}
              </div>

              {graphLayout.nodes.length === 0 ? (
                <p className="text-xs sm:text-sm text-[var(--vp-text-muted)] py-8 text-center">
                  Ajoutez au moins une relation (Entité A — lien — Entité B) pour tracer votre
                  graphe local d’acteurs.
                </p>
              ) : (
                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${graphLayout.width} ${graphLayout.height}`}
                    role="img"
                    aria-label="Graphe local des connexions entre entités"
                    className="w-full h-auto min-w-[300px] max-h-[400px] rounded-lg bg-[var(--vp-surface-muted)] border border-[var(--vp-border)]"
                  >
                    {graphLayout.edges.map(({ rel, from, to }) => {
                      const isHighlighted =
                        !selectedNode ||
                        rel.entityA === selectedNode ||
                        rel.entityB === selectedNode;
                      const midX = (from.x + to.x) / 2;
                      const midY = (from.y + to.y) / 2;
                      return (
                        <g key={rel.id} opacity={isHighlighted ? 1 : 0.25}>
                          <line
                            x1={from.x}
                            y1={from.y}
                            x2={to.x}
                            y2={to.y}
                            stroke="var(--vp-accent-ink)"
                            strokeWidth={isHighlighted ? 2 : 1.2}
                          />
                          <rect
                            x={midX - 58}
                            y={midY - 11}
                            width={116}
                            height={22}
                            rx={4}
                            fill="var(--vp-surface)"
                            stroke="var(--vp-border)"
                          />
                          <text
                            x={midX}
                            y={midY + 4}
                            textAnchor="middle"
                            fontSize="10.5"
                            fill="var(--vp-text)"
                          >
                            {rel.relation.length > 18
                              ? `${rel.relation.slice(0, 17)}…`
                              : rel.relation}
                          </text>
                        </g>
                      );
                    })}

                    {graphLayout.nodes.map((node) => {
                      const isSelected = selectedNode === node.name;
                      const label =
                        node.name.length > 18 ? `${node.name.slice(0, 17)}…` : node.name;
                      return (
                        <g
                          key={node.name}
                          onClick={() =>
                            setSelectedNode((prev) => (prev === node.name ? null : node.name))
                          }
                          className="cursor-pointer"
                        >
                          <circle
                            cx={node.x}
                            cy={node.y}
                            r={22}
                            fill={isSelected ? 'var(--vp-accent)' : 'var(--vp-surface)'}
                            stroke="var(--vp-accent-ink)"
                            strokeWidth={isSelected ? 3 : 2}
                          />
                          <text
                            x={node.x}
                            y={node.y + 4}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="600"
                            fill={isSelected ? '#FFFFFF' : 'var(--vp-text)'}
                          >
                            {node.degree}
                          </text>
                          <text
                            x={node.x}
                            y={node.y + 38}
                            textAnchor="middle"
                            fontSize="12"
                            fontWeight="600"
                            fill="var(--vp-text)"
                          >
                            {label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              )}
            </div>

            {notebook.relations.length > 0 && (
              <div className="vp-card rounded-xl p-4 space-y-2">
                <h4 className="text-sm font-semibold">
                  Liste des relations {selectedNode ? `impliquant « ${selectedNode} »` : ''}
                </h4>
                <ul className="divide-y divide-[var(--vp-border)] text-xs sm:text-sm">
                  {notebook.relations
                    .filter(
                      (r) =>
                        !selectedNode || r.entityA === selectedNode || r.entityB === selectedNode
                    )
                    .map((r) => (
                      <li key={r.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <span className="font-semibold">{r.entityA}</span>
                          <span className="text-[var(--vp-text-muted)]"> — {r.relation} — </span>
                          <span className="font-semibold">{r.entityB}</span>
                          {r.sourceUrl && (
                            <a
                              href={r.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-2 inline-flex items-center gap-1 text-xs underline text-[var(--vp-accent-ink)]"
                            >
                              source
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteRelation(r.id)}
                          aria-label={`Supprimer le lien entre ${r.entityA} et ${r.entityB}`}
                          className="vp-btn-secondary min-h-[36px] min-w-[36px] rounded flex items-center justify-center shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Effacement complet immédiat avec confirmation intégrée (sans window.confirm) */}
      <section className="vp-card rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-[var(--vp-text-muted)]">
          <strong>Confidentialité locale :</strong> effacez toutes les fiches, jalons et liens de ce
          navigateur en un clic en fin de session.
        </div>
        {!confirmClearAll ? (
          <button
            type="button"
            onClick={() => setConfirmClearAll(true)}
            className="vp-btn-secondary min-h-[48px] px-4 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0"
          >
            <Trash2 className="w-4 h-4" />
            Effacer tout le carnet local
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleConfirmClearAll}
              className="min-h-[48px] px-4 rounded-lg text-xs sm:text-sm font-semibold bg-red-700 text-white hover:bg-red-800"
            >
              Confirmer l’effacement total
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearAll(false)}
              className="vp-btn-secondary min-h-[48px] px-4 rounded-lg text-xs sm:text-sm"
            >
              Annuler
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
