import type { CaseItem, InvestigationDossier } from '../types';

export function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface DocumentAnalysisResult {
  amounts: string[];
  sirens: string[];
  jurisdictions: { name: string; count: number }[];
  keywords: { term: string; count: number }[];
  wordCount: number;
}

const SENSITIVE_JURISDICTIONS = [
  'Luxembourg',
  'Delaware',
  'Irlande',
  'Pays-Bas',
  'Panama',
  'Suisse',
  'Monaco',
  'Singapour',
  'Caïmans',
  'Cayman',
  'Jersey',
  'Guernesey',
  'Émirats',
  'Dubaï',
  'Bermudes',
  'Liechtenstein',
  'Malte',
  'Chypre',
  'Îles Vierges',
  'Hong Kong',
  'Belgique',
];

const FINANCIAL_KEYWORDS = [
  'LBO',
  'holding',
  'redevance',
  'redevances',
  'prix de transfert',
  'sale & leaseback',
  'cession-bail',
  'fonds secondaire',
  'fonds de continuation',
  'dividendes',
  'rachat d’actions',
  'carried interest',
  'CJIP',
  'CRPC',
  'avenant',
  'sans mise en concurrence',
  'pantouflage',
  'HATVP',
  'Bpifrance',
  'BPI',
  'subvention',
  'crédit d’impôt',
  'CIR',
  'fiducie',
  'trust',
  'offshore',
  'bénéficiaire effectif',
  'delisting',
  'OPA',
  'PPP',
  'concession',
  'CumCum',
  'CumEx',
  'management fees',
];

export function analyzeLocalDocument(text: string): DocumentAnalysisResult {
  const words = text.trim().split(/\s+/).filter(Boolean);

  // Extract amounts (€, M€, Md€, millions/milliards d'euros)
  const amountRegex =
    /(?:\d{1,3}(?:[\s\u00A0.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(?:Md€|M€|k€|€|milliards?\s+d['’]euros?|millions?\s+d['’]euros?|euros?)/gi;
  const rawAmounts = text.match(amountRegex) ?? [];
  const amounts = Array.from(new Set(rawAmounts.map((a) => a.trim()))).slice(0, 40);

  // Extract SIREN (9 digits) and SIRET (14 digits) avoiding years/phone numbers when possible
  const sirenRegex = /\b(?:\d{3}[\s\u00A0]?\d{3}[\s\u00A0]?\d{3}(?:[\s\u00A0]?\d{5})?)\b/g;
  const rawSirens = text.match(sirenRegex) ?? [];
  const cleanSirens = new Set<string>();
  for (const raw of rawSirens) {
    const digits = raw.replace(/\D/g, '');
    if (digits.length === 9 || digits.length === 14) {
      // Exclude obvious French phone numbers starting with 01-09 followed by 8 digits (length 10 isn't matched anyway, 06 etc is 10)
      if (!/^00000/.test(digits)) {
        cleanSirens.add(digits);
      }
    }
  }

  const lower = text.toLowerCase();
  const jurisdictions = SENSITIVE_JURISDICTIONS.map((name) => {
    const re = new RegExp(`\\b${name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'gi');
    const matches = lower.match(re);
    return { name, count: matches ? matches.length : 0 };
  })
    .filter((j) => j.count > 0)
    .sort((a, b) => b.count - a.count);

  const keywords = FINANCIAL_KEYWORDS.map((term) => {
    const normalized = term.toLowerCase().replace(/’/g, "['’]").replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b${normalized}\\b`, 'gi');
    const matches = text.match(re);
    return { term, count: matches ? matches.length : 0 };
  })
    .filter((k) => k.count > 0)
    .sort((a, b) => b.count - a.count);

  return {
    amounts,
    sirens: Array.from(cleanSirens).slice(0, 30),
    jurisdictions,
    keywords,
    wordCount: words.length,
  };
}

export interface LobbyCompareSegment {
  text: string;
  matched: boolean;
}

export interface LobbyCompareResult {
  overlapPct: number;
  matchedNgramsCount: number;
  totalPublicNgrams: number;
  publicSegments: LobbyCompareSegment[];
  lobbySegments: LobbyCompareSegment[];
  sharedPhrases: string[];
}

function normalizeToken(tok: string): string {
  return tok
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function tokenizeWithPositions(text: string): { raw: string; norm: string; start: number; end: number }[] {
  const tokens: { raw: string; norm: string; start: number; end: number }[] = [];
  const regex = /[A-Za-zÀ-ÖØ-öø-ÿ0-9’'-]+/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    const norm = normalizeToken(m[0]);
    if (norm.length > 0) {
      tokens.push({ raw: m[0], norm, start: m.index, end: m.index + m[0].length });
    }
  }
  return tokens;
}

function buildSegments(
  text: string,
  tokens: { start: number; end: number }[],
  matchedTokenIndices: Set<number>,
): LobbyCompareSegment[] {
  if (!text) return [];
  const ranges: { start: number; end: number }[] = [];
  tokens.forEach((t, idx) => {
    if (matchedTokenIndices.has(idx)) {
      const prev = ranges[ranges.length - 1];
      if (prev && t.start - prev.end <= 3) {
        prev.end = t.end;
      } else {
        ranges.push({ start: t.start, end: t.end });
      }
    }
  });

  const segments: LobbyCompareSegment[] = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start > cursor) {
      segments.push({ text: text.slice(cursor, r.start), matched: false });
    }
    segments.push({ text: text.slice(r.start, r.end), matched: true });
    cursor = r.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), matched: false });
  }
  return segments;
}

export function compareLobbyTexts(publicText: string, lobbyText: string): LobbyCompareResult {
  const N = 4;
  const pubTokens = tokenizeWithPositions(publicText);
  const lobTokens = tokenizeWithPositions(lobbyText);

  const lobNgrams = new Map<string, number[]>();
  for (let i = 0; i <= lobTokens.length - N; i++) {
    const key = lobTokens
      .slice(i, i + N)
      .map((t) => t.norm)
      .join(' ');
    const list = lobNgrams.get(key) ?? [];
    list.push(i);
    lobNgrams.set(key, list);
  }

  const pubMatchedIdx = new Set<number>();
  const lobMatchedIdx = new Set<number>();
  const sharedPhraseSet = new Set<string>();
  let matchedNgramsCount = 0;
  const totalPublicNgrams = Math.max(0, pubTokens.length - N + 1);

  for (let i = 0; i <= pubTokens.length - N; i++) {
    const key = pubTokens
      .slice(i, i + N)
      .map((t) => t.norm)
      .join(' ');
    const lobPositions = lobNgrams.get(key);
    if (lobPositions) {
      matchedNgramsCount++;
      for (let k = 0; k < N; k++) pubMatchedIdx.add(i + k);
      for (const lp of lobPositions) {
        for (let k = 0; k < N; k++) lobMatchedIdx.add(lp + k);
      }
      const phrase = publicText.slice(pubTokens[i].start, pubTokens[i + N - 1].end);
      if (sharedPhraseSet.size < 20) sharedPhraseSet.add(phrase);
    }
  }

  const overlapPct = totalPublicNgrams > 0 ? Math.round((matchedNgramsCount / totalPublicNgrams) * 1000) / 10 : 0;

  return {
    overlapPct,
    matchedNgramsCount,
    totalPublicNgrams,
    publicSegments: buildSegments(publicText, pubTokens, pubMatchedIdx),
    lobbySegments: buildSegments(lobbyText, lobTokens, lobMatchedIdx),
    sharedPhrases: Array.from(sharedPhraseSet),
  };
}

export function generateCadaLetter(params: {
  expediteur: string;
  adresseExpediteur: string;
  administration: string;
  objetDocument: string;
  periode: string;
  formatPrefere: string;
}): string {
  const today = new Date().toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return `${params.expediteur || '[Votre Prénom Nom]'}
${params.adresseExpediteur || '[Votre adresse postale ou courriel]'}

À l’attention de : ${params.administration || '[Nom du ministère, de la mairie ou de l’organisme public]'}
Personne responsable de l’accès aux documents administratifs (PRADA)

Fait le ${today}

Objet : Demande de communication de documents administratifs (articles L.300-1, L.311-1 et suivants du CRPA)

Madame, Monsieur,

En application des articles L.300-1, L.311-1 et L.311-9 du Code des relations entre le public et l’administration (CRPA), j’ai l’honneur de solliciter la communication des documents administratifs suivants :

- Documents demandés : ${params.objetDocument || '[Préciser précisément les contrats, conventions, rapports, grilles d’évaluation ou annexes financières]'}
- Période / référence concernée : ${params.periode || '[Préciser l’année ou la référence du marché / programme]'}

Conformément à l’article L.311-6 et à l’article L.311-7 du CRPA, si certaines mentions ponctuelles devaient relever d’un secret protégé par la loi (vie privée, secret des affaires strictement caractérisé), je vous remercie de bien vouloir procéder à leur occultation partielle et de me communiquer l’intégralité du reste des documents.

Conformément à l’article L.311-9 du CRPA, je souhaite recevoir ces documents de préférence ${params.formatPrefere || 'par voie électronique (format numérique ouvert et réutilisable, sans frais)'}.

Je vous rappelle qu’en application de l’article R.311-12 du CRPA, l’absence de réponse dans un délai d’un mois à compter de la réception de la présente demande vaut décision implicite de refus, ouvrant droit à la saisine de la Commission d’accès aux documents administratifs (CADA).

Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.

${params.expediteur || '[Votre signature]'}`;
}

export function detect90DayMatches(
  events: InvestigationDossier['timeline'],
): { eventAId: string; eventBId: string; days: number; labelA: string; labelB: string }[] {
  const sorted = [...events].filter((e) => e.date).sort((a, b) => a.date.localeCompare(b.date));
  const matches: { eventAId: string; eventBId: string; days: number; labelA: string; labelB: string }[] = [];
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      if (sorted[i].type === sorted[j].type) continue;
      const d1 = new Date(sorted[i].date).getTime();
      const d2 = new Date(sorted[j].date).getTime();
      if (Number.isNaN(d1) || Number.isNaN(d2)) continue;
      const diffDays = Math.round(Math.abs(d2 - d1) / (1000 * 60 * 60 * 24));
      if (diffDays <= 90) {
        matches.push({
          eventAId: sorted[i].id,
          eventBId: sorted[j].id,
          days: diffDays,
          labelA: sorted[i].titre,
          labelB: sorted[j].titre,
        });
      }
    }
  }
  return matches;
}

export function buildPrintableDossierHtml(dossier: InvestigationDossier, allCases: CaseItem[]): string {
  const pinnedCases = dossier.pinnedCaseIds
    .map((id) => allCases.find((c) => c.id === id))
    .filter((c): c is CaseItem => Boolean(c));

  const nowStr = new Date().toLocaleString('fr-FR');
  const matches90 = detect90DayMatches(dossier.timeline);
  const sortedTimeline = [...dossier.timeline].sort((a, b) => a.date.localeCompare(b.date));
  const nodeMap = new Map(dossier.nodes.map((n) => [n.id, n]));

  const casesHtml =
    pinnedCases.length > 0
      ? pinnedCases
          .map(
            (c) => `
          <article class="card">
            <div class="meta">${escapeHtml(c.categorie)} · ${escapeHtml(c.statut)} · ${escapeHtml(c.periode)}</div>
            <h3>${escapeHtml(c.nom)}</h3>
            <p class="accent">${escapeHtml(c.chiffreCle)}</p>
            <p>${escapeHtml(c.resume30s)}</p>
            <h4>Questions d'audition associées</h4>
            <ul>${c.questionsAudition.map((q) => `<li>${escapeHtml(q)}</li>`).join('')}</ul>
            <h4>Sources officielles</h4>
            <ul>${c.sources.map((s) => `<li>${escapeHtml(s.label)} — ${escapeHtml(s.url)}</li>`).join('')}</ul>
          </article>`,
          )
          .join('')
      : '<p class="muted">Aucune fiche de l’Index épinglée dans ce dossier.</p>';

  const factsHtml =
    dossier.facts.length > 0
      ? `<ul>${dossier.facts
          .map(
            (f) =>
              `<li><strong>[${escapeHtml(f.provenance)}]</strong> ${escapeHtml(f.texte)} <br/><span class="muted">Source : ${escapeHtml(f.source)} (${escapeHtml(f.dateAjout)})</span></li>`,
          )
          .join('')}</ul>`
      : '<p class="muted">Aucun fait sourcé enregistré.</p>';

  const leadsHtml =
    dossier.leads.length > 0
      ? `<ul>${dossier.leads
          .map(
            (l) =>
              `<li><strong>[${escapeHtml(l.statut)}]</strong> ${escapeHtml(l.texte)} ${l.origine ? `<span class="muted">(${escapeHtml(l.origine)})</span>` : ''}</li>`,
          )
          .join('')}</ul>`
      : '<p class="muted">Aucune piste à vérifier enregistrée.</p>';

  const timelineHtml =
    sortedTimeline.length > 0
      ? `<ul>${sortedTimeline
          .map(
            (ev) =>
              `<li><strong>${escapeHtml(ev.date)}</strong> — [${ev.type === 'DecisionPublique' ? 'Décision publique' : 'Mouvement privé'}] <strong>${escapeHtml(ev.titre)}</strong> : ${escapeHtml(ev.detail)} <span class="muted">(Source : ${escapeHtml(ev.source)})</span></li>`,
          )
          .join('')}</ul>`
      : '<p class="muted">Aucun événement chronologique enregistré.</p>';

  const matches90Html =
    matches90.length > 0
      ? `<div class="alert-box"><strong>Alertes chronologiques (&le; 90 jours — coïncidences à documenter) :</strong><ul>${matches90
          .map(
            (m) =>
              `<li>Écart : ${m.days} jours — « ${escapeHtml(m.labelA)} » ↔ « ${escapeHtml(m.labelB)} »</li>`,
          )
          .join('')}</ul></div>`
      : '';

  const relationsHtml =
    dossier.edges.length > 0
      ? `<ul>${dossier.edges
          .map((e) => {
            const a = nodeMap.get(e.sourceId)?.label ?? e.sourceId;
            const b = nodeMap.get(e.targetId)?.label ?? e.targetId;
            return `<li>${escapeHtml(a)} — <strong>[${escapeHtml(e.relation)}]</strong> → ${escapeHtml(b)}</li>`;
          })
          .join('')}</ul>`
      : '<p class="muted">Aucune relation enregistrée dans le graphe.</p>';

  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>Dossier d'enquête — ${escapeHtml(dossier.nom)}</title>
  <style>
    body { font-family: Georgia, serif; color: #1c1917; background: #fff; max-width: 840px; margin: 32px auto; padding: 0 20px; line-height: 1.55; }
    h1 { font-size: 28px; margin-bottom: 4px; color: #1c1917; }
    h2 { font-size: 19px; border-bottom: 1px solid #d6cfc2; padding-bottom: 6px; margin-top: 28px; color: #991b1b; font-family: system-ui, sans-serif; }
    h3 { font-size: 17px; margin: 8px 0 4px; }
    h4 { font-size: 14px; font-family: system-ui, sans-serif; margin: 12px 0 4px; }
    .meta { font-family: system-ui, sans-serif; font-size: 12px; color: #57534e; text-transform: uppercase; letter-spacing: 0.04em; }
    .accent { color: #991b1b; font-weight: 700; font-family: ui-monospace, monospace; }
    .muted { color: #57534e; font-size: 13px; }
    .card { border: 1px solid #ded8cd; padding: 14px 16px; margin: 12px 0; border-radius: 4px; page-break-inside: avoid; }
    .alert-box { border: 1px solid #991b1b; background: #fef2f2; padding: 12px 14px; margin-top: 12px; font-family: system-ui, sans-serif; font-size: 14px; }
    .deontologie { margin-top: 32px; border-top: 2px solid #1c1917; padding-top: 12px; font-family: system-ui, sans-serif; font-size: 12px; color: #44403c; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  <div class="meta">L’Index de l’Argent Magique · Dossier local exporté le ${escapeHtml(nowStr)}</div>
  <h1>${escapeHtml(dossier.nom)}</h1>
  <p class="muted">Document généré 100 % localement depuis le navigateur — aucune donnée n’a transité par un serveur tiers.</p>

  <h2>1. Faits publics sourcés</h2>
  ${factsHtml}

  <h2>2. Pistes d’enquête à vérifier (présomption d’innocence)</h2>
  ${leadsHtml}

  <h2>3. Frise chronologique « Décision publique ↔ Mouvement privé »</h2>
  ${timelineHtml}
  ${matches90Html}

  <h2>4. Relations du Graphe anti-silos (${dossier.nodes.length} entités, ${dossier.edges.length} liens)</h2>
  ${relationsHtml}

  <h2>5. Fiches Histoires de l’Index épinglées (${pinnedCases.length})</h2>
  ${casesHtml}

  <footer class="deontologie">
    <strong>Rappel déontologique et juridique :</strong> Ce document distingue strictement les faits publics sourcés (décisions judiciaires définitives, CJIP sans aveu de culpabilité, rapports publics officiels) des pistes d’enquête à vérifier. Toute personne non définitivement condamnée bénéficie de la présomption d’innocence (article 9-1 du Code civil). Avant toute publication, chaque élément doit faire l’objet d’une vérification sur source primaire et d’un recueil contradictoire.
  </footer>
</body>
</html>`;
}
