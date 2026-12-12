import type { BoampNotice, EntrepriseRecord, LocalDocumentAnalysis } from '../types';

export interface EntrepriseSearchResult {
  results: EntrepriseRecord[];
  totalResults: number;
  queryUrl: string;
  fetchedAt: string;
}

export interface BoampSearchResult {
  notices: BoampNotice[];
  totalCount: number;
  queryUrl: string;
  fetchedAt: string;
}

const EFFECTIF_LABELS: Record<string, string> = {
  NN: 'Non renseigné / unité non employeuse',
  '00': '0 salarié',
  '01': '1 ou 2 salariés',
  '02': '3 à 5 salariés',
  '03': '6 à 9 salariés',
  '11': '10 à 19 salariés',
  '12': '20 à 49 salariés',
  '21': '50 à 99 salariés',
  '22': '100 à 199 salariés',
  '31': '200 à 249 salariés',
  '32': '250 à 499 salariés',
  '41': '500 à 999 salariés',
  '42': '1 000 à 1 999 salariés',
  '51': '2 000 à 4 999 salariés',
  '52': '5 000 à 9 999 salariés',
  '53': '10 000 salariés et plus',
};

const NATURE_JURIDIQUE_LABELS: Record<string, string> = {
  '1000': 'Entrepreneur individuel',
  '5499': 'SARL (Société à responsabilité limitée)',
  '5498': 'EURL / SARL unipersonnelle',
  '5599': "SA à conseil d'administration",
  '5699': 'SA à directoire',
  '5710': 'SAS (Société par actions simplifiée)',
  '5720': 'SASU (Société par actions simplifiée unipersonnelle)',
  '5800': 'Société européenne (SE)',
  '6540': 'Société civile immobilière (SCI)',
  '7120': "Service central d'un ministère",
  '7210': 'Commune et commune nouvelle',
  '7220': 'Département',
  '7230': 'Région',
  '7389': 'Établissement public administratif',
  '9220': 'Association déclarée',
  '9230': "Association déclarée reconnue d'utilité publique",
  '9300': 'Fondation',
};

const SECTION_NAF_LABELS: Record<string, string> = {
  A: 'Agriculture, sylviculture et pêche',
  B: 'Industries extractives',
  C: 'Industrie manufacturière',
  D: "Production et distribution d'électricité, gaz, vapeur",
  E: "Eau, assainissement, gestion des déchets",
  F: 'Construction',
  G: 'Commerce et réparation automobile',
  H: 'Transports et entreposage',
  I: 'Hébergement et restauration',
  J: 'Information et communication',
  K: "Activités financières et d'assurance",
  L: 'Activités immobilières',
  M: 'Activités spécialisées, scientifiques et techniques',
  N: 'Activités de services administratifs et de soutien',
  O: 'Administration publique',
  P: 'Enseignement',
  Q: 'Santé humaine et action sociale',
  R: 'Arts, spectacles et activités récréatives',
  S: 'Autres activités de services',
};

export function decodeEffectif(code?: string): string {
  if (!code) return 'Non communiqué';
  return EFFECTIF_LABELS[code] || `Code tranche ${code}`;
}

export function decodeNatureJuridique(code?: string): string {
  if (!code) return 'Non renseignée';
  return NATURE_JURIDIQUE_LABELS[code] || `Catégorie juridique INSEE ${code}`;
}

export function decodeSectionNaf(code?: string): string {
  if (!code) return 'Secteur non précisé';
  return SECTION_NAF_LABELS[code] || `Section ${code}`;
}

export function formatEuro(value?: number | null): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'Non publié';
  }
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDateFr(dateStr?: string): string {
  if (!dateStr) return 'Non renseignée';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function buildOfficialLinks(entity: EntrepriseRecord): { label: string; url: string; note: string }[] {
  const siren = encodeURIComponent(entity.siren);
  const nameQuery = encodeURIComponent(entity.nom_raison_sociale || entity.nom_complet);
  return [
    {
      label: 'Annuaire des Entreprises (État)',
      url: `https://annuaire-entreprises.data.gouv.fr/entreprise/${siren}`,
      note: 'Fiche officielle DINUM / INSEE / INPI',
    },
    {
      label: 'Pappers (Actes & RBE)',
      url: `https://www.pappers.fr/entreprise/${siren}`,
      note: 'Statuts, dépôts de comptes, bénéficiaires effectifs',
    },
    {
      label: 'Infogreffe (RCS)',
      url: `https://www.infogreffe.fr/entreprise/${siren}`,
      note: 'Registre officiel des greffes',
    },
    {
      label: 'HATVP (Intérêts & Lobbying)',
      url: `https://www.hatvp.fr/consulter-les-declarations/?search=${nameQuery}`,
      note: 'Déclarations et répertoire des représentants d’intérêts',
    },
    {
      label: 'Cour des comptes',
      url: `https://www.ccomptes.fr/fr/recherche?search_api_fulltext=${nameQuery}`,
      note: 'Rapports publics et référés',
    },
    {
      label: 'Journal Officiel (Légifrance)',
      url: `https://www.legifrance.gouv.fr/search/jorf?tab_selection=jorf&searchField=ALL&query=${nameQuery}`,
      note: 'Nominations, arrêtés, décrets',
    },
    {
      label: 'BOAMP (Marchés publics)',
      url: `https://www.boamp.fr/pages/recherche/?q=${nameQuery}`,
      note: 'Avis de marchés et d’attribution DILA',
    },
  ];
}

export async function searchEntreprises(query: string): Promise<EntrepriseSearchResult> {
  const trimmed = query.trim();
  const queryUrl = `https://recherche-entreprises.api.gouv.fr/search?q=${encodeURIComponent(trimmed)}&per_page=8`;

  const response = await fetch(queryUrl, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(
      `L'API Recherche d'Entreprises (État français) a renvoyé le code HTTP ${response.status}.`
    );
  }

  const data = (await response.json()) as {
    results?: EntrepriseRecord[];
    total_results?: number;
  };

  return {
    results: Array.isArray(data.results) ? data.results : [],
    totalResults: typeof data.total_results === 'number' ? data.total_results : 0,
    queryUrl,
    fetchedAt: new Date().toISOString(),
  };
}

function sanitizeOdsqlTerm(term: string): string {
  return term.replace(/["\\]/g, ' ').replace(/\s+/g, ' ').trim();
}

export async function searchBoamp(query: string): Promise<BoampSearchResult> {
  const safe = sanitizeOdsqlTerm(query);
  const wherePrimary = `search(objet,"${safe}") OR search(nomacheteur,"${safe}") OR search(donnees,"${safe}")`;
  const whereFallback = `search(objet,"${safe}") OR search(nomacheteur,"${safe}")`;

  const makeUrl = (where: string) =>
    `https://boamp-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/boamp/records?where=${encodeURIComponent(
      where
    )}&limit=10&order_by=dateparution%20desc`;

  let queryUrl = makeUrl(wherePrimary);
  let response = await fetch(queryUrl, { headers: { Accept: 'application/json' } });

  if (response.status === 400) {
    queryUrl = makeUrl(whereFallback);
    response = await fetch(queryUrl, { headers: { Accept: 'application/json' } });
  }

  if (!response.ok) {
    throw new Error(`L'API BOAMP (DILA / OpenDataSoft) a renvoyé le code HTTP ${response.status}.`);
  }

  const data = (await response.json()) as {
    total_count?: number;
    results?: Array<Record<string, unknown>>;
  };

  const rawList = Array.isArray(data.results) ? data.results : [];
  const notices: BoampNotice[] = rawList.map((item) => {
    const idweb = String(item.idweb || '');
    const rawUrl = typeof item.url_avis === 'string' && item.url_avis.startsWith('http')
      ? item.url_avis
      : idweb
        ? `https://www.boamp.fr/pages/avis/?q=idweb:"${encodeURIComponent(idweb)}"`
        : 'https://www.boamp.fr/';

    const typeMarcheRaw = Array.isArray(item.type_marche)
      ? item.type_marche.join(', ')
      : typeof item.type_marche === 'string'
        ? item.type_marche
        : undefined;

    const deptRaw = Array.isArray(item.code_departement)
      ? item.code_departement.join(', ')
      : typeof item.code_departement === 'string'
        ? item.code_departement
        : undefined;

    return {
      idweb: idweb || 'Sans référence',
      objet: String(item.objet || 'Objet non précisé dans le flux BOAMP'),
      nomacheteur: String(item.nomacheteur || 'Acheteur public non renseigné'),
      dateparution: typeof item.dateparution === 'string' ? item.dateparution : undefined,
      nature_libelle: typeof item.nature_libelle === 'string' ? item.nature_libelle : undefined,
      famille_libelle: typeof item.famille_libelle === 'string' ? item.famille_libelle : undefined,
      type_marche: typeMarcheRaw,
      code_departement: deptRaw,
      url_avis: rawUrl,
    };
  });

  return {
    notices,
    totalCount: typeof data.total_count === 'number' ? data.total_count : notices.length,
    queryUrl,
    fetchedAt: new Date().toISOString(),
  };
}

function passesLuhn(digits: string): boolean {
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (shouldDouble) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

const INVESTIGATIVE_KEYWORDS = [
  'LBO',
  'private equity',
  'holding',
  'CJIP',
  'CRPC',
  'HATVP',
  'Bpifrance',
  'BPI',
  'subvention',
  'dividende',
  'rachat d\'actions',
  'marché public',
  'avenant',
  'concession',
  'PPP',
  'partenariat public-privé',
  'pantouflage',
  'conflit d\'intérêts',
  'prix de transfert',
  'redevance',
  'offshore',
  'Luxembourg',
  'Delaware',
  'sale & leaseback',
  'bénéficiaire effectif',
  'RBE',
  'Cour des comptes',
  'PNF',
  'Parquet national financier',
  'CADA',
  'lanceur d\'alerte',
  'dette privée',
  'fonds secondaire',
  'delisting',
  'souveraineté',
  'brevet',
  'exonération',
  'niche fiscale',
];

export function analyzeLocalDocument(rawText: string, fileName: string): LocalDocumentAnalysis {
  const cleanText = rawText.trim();
  const words = cleanText ? cleanText.split(/\s+/).filter(Boolean) : [];

  const dateMatches = new Set<string>();
  const dateRegex =
    /\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}\s+(?:janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre)\s+\d{4})\b/gi;
  for (const m of cleanText.matchAll(dateRegex)) {
    dateMatches.add(m[0]);
    if (dateMatches.size >= 18) break;
  }

  const amountMatches = new Set<string>();
  const amountRegex =
    /\b\d[\d\s.,]{0,14}\s*(?:€|euros?|k€|M€|Md€|millions?\s+d['’]euros?|milliards?\s+d['’]euros?)\b/gi;
  for (const m of cleanText.matchAll(amountRegex)) {
    amountMatches.add(m[0].replace(/\s+/g, ' ').trim());
    if (amountMatches.size >= 18) break;
  }

  const sirenMatches = new Set<string>();
  const sirenRegex = /\b(\d{3}[\s.]?\d{3}[\s.]?\d{3}(?:[\s.]?\d{5})?)\b/g;
  for (const m of cleanText.matchAll(sirenRegex)) {
    const compact = m[1].replace(/[\s.]/g, '');
    if ((compact.length === 9 || compact.length === 14) && passesLuhn(compact)) {
      sirenMatches.add(compact);
    }
    if (sirenMatches.size >= 12) break;
  }

  const lower = cleanText.toLowerCase();
  const detectedTerms = INVESTIGATIVE_KEYWORDS.filter((kw) =>
    lower.includes(kw.toLowerCase())
  );

  return {
    fileName,
    rawText: cleanText,
    charCount: cleanText.length,
    wordCount: words.length,
    detectedDates: Array.from(dateMatches),
    detectedAmounts: Array.from(amountMatches),
    detectedSirens: Array.from(sirenMatches),
    detectedTerms,
    importedAt: new Date().toISOString(),
  };
}
