import type { NotebookData } from '../types';

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function safeHref(url?: string): string {
  if (!url) return '#';
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return escapeHtml(trimmed);
  }
  return '#';
}

export function downloadPrintableHtml(filename: string, htmlContent: string): void {
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function buildSingleDossierHtml(params: {
  title: string;
  siren?: string;
  profileLabel: string;
  verifiedFactsText: string;
  leadsText: string;
  sourceLinks: { label: string; url: string }[];
}): string {
  const generatedAt = new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'full',
    timeStyle: 'medium',
  }).format(new Date());

  const linksHtml = params.sourceLinks
    .map(
      (l) =>
        `<li><a href="${safeHref(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
          l.label
        )}</a> — <code>${escapeHtml(l.url)}</code></li>`
    )
    .join('');

  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>Dossier Vigie Publique — ${escapeHtml(params.title)}</title>
  <style>
    body { font-family: Georgia, 'Times New Roman', serif; color: #18181B; max-width: 960px; margin: 32px auto; padding: 0 20px; line-height: 1.6; }
    h1, h2 { color: #1E3A8A; }
    .meta { font-family: system-ui, sans-serif; font-size: 13px; color: #52525B; border-bottom: 1px solid #DCD9CF; padding-bottom: 12px; margin-bottom: 24px; }
    .notice { background: #F4F6FA; border: 1px solid #C5C0B2; padding: 14px 16px; font-family: system-ui, sans-serif; font-size: 13px; margin-bottom: 24px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    @media (max-width: 720px) { .grid { grid-template-columns: 1fr; } }
    .col { border: 1px solid #DCD9CF; padding: 18px; }
    .col h2 { margin-top: 0; font-size: 18px; border-bottom: 1px solid #DCD9CF; padding-bottom: 8px; }
    pre { white-space: pre-wrap; font-family: system-ui, sans-serif; font-size: 14px; margin: 0; }
    ul { font-family: system-ui, sans-serif; font-size: 13px; padding-left: 18px; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  <h1>Vigie Publique — Dossier de travail : ${escapeHtml(params.title)}</h1>
  <div class="meta">
    Horodatage : ${escapeHtml(generatedAt)}
    ${params.siren ? ` · SIREN : ${escapeHtml(params.siren)}` : ''}
    · Profil d'enquête : ${escapeHtml(params.profileLabel)}
  </div>
  <div class="notice">
    <strong>Rappel déontologique :</strong> Ce dossier distingue strictement les faits publics vérifiés issus de sources officielles des pistes méthodologiques à vérifier. Aucun élément de ce document ne constitue une accusation ; toute hypothèse requiert vérification contradictoire et respect de la présomption d'innocence.
  </div>
  <div class="grid">
    <section class="col">
      <h2>1. Faits publics vérifiés</h2>
      <pre>${escapeHtml(params.verifiedFactsText)}</pre>
    </section>
    <section class="col">
      <h2>2. Pistes d'enquête à vérifier</h2>
      <pre>${escapeHtml(params.leadsText || 'Aucune analyse IA enregistrée à ce stade.')}</pre>
    </section>
  </div>
  <section style="margin-top:24px;">
    <h2>Sources officielles de vérification</h2>
    <ul>${linksHtml || '<li>Aucun lien enregistré.</li>'}</ul>
  </section>
</body>
</html>`;
}

export function buildNotebookExportHtml(notebook: NotebookData): string {
  const generatedAt = new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'full',
    timeStyle: 'medium',
  }).format(new Date());

  const dossiersHtml = notebook.dossiers
    .map(
      (d) => `<article class="box">
      <h3>${escapeHtml(d.title)} ${d.siren ? `(SIREN ${escapeHtml(d.siren)})` : ''}</h3>
      <p class="small">Enregistré le ${escapeHtml(new Date(d.createdAt).toLocaleString('fr-FR'))}</p>
      <h4>Faits publics vérifiés</h4>
      <pre>${escapeHtml(d.verifiedFacts)}</pre>
      <h4>Pistes d'enquête à vérifier</h4>
      <pre>${escapeHtml(d.leadsToCheck)}</pre>
    </article>`
    )
    .join('');

  const timelineHtml = [...notebook.timeline]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(
      (t) => `<tr>
      <td>${escapeHtml(t.date)}</td>
      <td>${t.kind === 'decision_publique' ? 'Décision publique' : 'Mouvement privé'}</td>
      <td>${escapeHtml(t.actor)}</td>
      <td>${escapeHtml(t.description)}</td>
    </tr>`
    )
    .join('');

  const relationsHtml = notebook.relations
    .map(
      (r) =>
        `<li><strong>${escapeHtml(r.entityA)}</strong> — ${escapeHtml(r.relation)} — <strong>${escapeHtml(
          r.entityB
        )}</strong>${r.sourceUrl ? ` (<a href="${safeHref(r.sourceUrl)}">source</a>)` : ''}</li>`
    )
    .join('');

  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>Carnet d'Enquête Local — Vigie Publique</title>
  <style>
    body { font-family: Georgia, serif; color: #18181B; max-width: 960px; margin: 32px auto; padding: 0 20px; line-height: 1.55; }
    h1, h2, h3 { color: #1E3A8A; }
    .small { font-family: system-ui, sans-serif; font-size: 13px; color: #52525B; }
    .box { border: 1px solid #DCD9CF; padding: 16px; margin-bottom: 18px; }
    pre { white-space: pre-wrap; font-family: system-ui, sans-serif; font-size: 13.5px; }
    table { width: 100%; border-collapse: collapse; font-family: system-ui, sans-serif; font-size: 13.5px; }
    th, td { border: 1px solid #DCD9CF; padding: 8px; text-align: left; }
    th { background: #F4F6FA; }
  </style>
</head>
<body>
  <h1>Vigie Publique — Carnet d'enquête horodaté</h1>
  <p class="small">Export généré localement le ${escapeHtml(generatedAt)}. Document de travail strictement soumis à la présomption d'innocence et à la vérification contradictoire.</p>
  <h2>Fiches & Notes (${notebook.dossiers.length})</h2>
  ${dossiersHtml || '<p class="small">Aucune fiche enregistrée.</p>'}
  <h2>Frise chronologique (${notebook.timeline.length})</h2>
  ${
    notebook.timeline.length > 0
      ? `<table><thead><tr><th>Date</th><th>Nature</th><th>Acteur</th><th>Description</th></tr></thead><tbody>${timelineHtml}</tbody></table>`
      : '<p class="small">Aucun événement chronologique enregistré.</p>'
  }
  <h2>Relations cartographiées (${notebook.relations.length})</h2>
  <ul>${relationsHtml || '<li class="small">Aucune relation enregistrée.</li>'}</ul>
</body>
</html>`;
}
