import type { BoampRecord, CompanyResult } from '../types';

export const INSEE_EFFECTIF_LABELS: Record<string, string> = {
  NN: 'Non employeur ou non renseigné',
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

export function translateEffectif(code?: string): string {
  if (!code) return 'Non renseigné';
  return INSEE_EFFECTIF_LABELS[code] ?? `Code INSEE ${code}`;
}

export function formatEuros(val: number | null | undefined): string {
  if (val === null || val === undefined || Number.isNaN(val)) return 'Non publié';
  const abs = Math.abs(val);
  const sign = val < 0 ? '−' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} Md€`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(2).replace('.', ',')} M€`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs).toLocaleString('fr-FR')} €`;
  }
  return `${sign}${abs.toLocaleString('fr-FR')} €`;
}

export function getLatestFinances(company: CompanyResult): {
  year: string;
  ca: number | null;
  resultat_net: number | null;
  marginPct: number | null;
} | null {
  if (!company.finances) return null;
  const years = Object.keys(company.finances).sort((a, b) => Number(b) - Number(a));
  if (years.length === 0) return null;
  const year = years[0];
  const row = company.finances[year];
  const ca = typeof row?.ca === 'number' ? row.ca : null;
  const resultat_net = typeof row?.resultat_net === 'number' ? row.resultat_net : null;
  const marginPct = ca && ca !== 0 && resultat_net !== null ? (resultat_net / ca) * 100 : null;
  return { year, ca, resultat_net, marginPct };
}

export function detectCompanySignals(company: CompanyResult): string[] {
  const signals: string[] = [];
  const moralDirectors = (company.dirigeants ?? []).filter(
    (d) => d.type_dirigeant === 'personne morale' || Boolean(d.denomination),
  );
  if (moralDirectors.length > 0) {
    signals.push(
      `Direction assurée par ${moralDirectors.length} personne(s) morale(s) (holding ou société dirigeante) : utilisez « Remonter la cascade » pour identifier le niveau supérieur.`,
    );
  }
  const latest = getLatestFinances(company);
  if (!latest || (latest.ca === null && latest.resultat_net === null)) {
    signals.push(
      "Comptes annuels non présents dans l'API publique (option légale de confidentialité PME ou non-dépôt au greffe — à vérifier sur data.inpi.fr).",
    );
  } else if (latest.ca && latest.ca > 5_000_000 && latest.resultat_net !== null && latest.marginPct !== null && latest.marginPct < 0.5 && latest.marginPct > -0.5) {
    signals.push(
      `Marge nette très faible (${latest.marginPct.toFixed(2).replace('.', ',')} %) malgré un chiffre d'affaires important (${formatEuros(latest.ca)} en ${latest.year}) : piste factuelle à vérifier dans l'annexe des comptes.`,
    );
  }
  return signals;
}

export async function searchEntreprisesLive(query: string): Promise<{
  results: CompanyResult[];
  total: number;
  error?: string;
}> {
  const cleaned = query.trim();
  if (!cleaned) return { results: [], total: 0 };
  const url = `https://recherche-entreprises.api.gouv.fr/search?q=${encodeURIComponent(cleaned)}&per_page=8`;
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) {
      return {
        results: [],
        total: 0,
        error: `API Recherche d'Entreprises indisponible (HTTP ${res.status}).`,
      };
    }
    const data = await res.json();
    const results: CompanyResult[] = Array.isArray(data?.results) ? data.results : [];
    const total = typeof data?.total_results === 'number' ? data.total_results : results.length;
    return { results, total };
  } catch (err) {
    return {
      results: [],
      total: 0,
      error: `Impossible de joindre recherche-entreprises.api.gouv.fr (${err instanceof Error ? err.message : 'erreur réseau'}).`,
    };
  }
}

export async function searchBoampLive(query: string): Promise<{
  records: BoampRecord[];
  total: number;
  error?: string;
}> {
  const cleaned = query.trim();
  if (!cleaned) return { records: [], total: 0 };
  const safeQuery = cleaned.replace(/["\\]/g, ' ').trim();
  const where = `search(objet,"${safeQuery}") OR search(nomacheteur,"${safeQuery}")`;
  const url = `https://boamp-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/boamp/records?where=${encodeURIComponent(where)}&limit=10&order_by=dateparution%20desc`;
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) {
      return {
        records: [],
        total: 0,
        error: `API BOAMP indisponible (HTTP ${res.status}).`,
      };
    }
    const data = await res.json();
    const records: BoampRecord[] = Array.isArray(data?.results) ? data.results : [];
    const total = typeof data?.total_count === 'number' ? data.total_count : records.length;
    return { records, total };
  } catch (err) {
    return {
      records: [],
      total: 0,
      error: `Impossible de joindre l'API BOAMP (${err instanceof Error ? err.message : 'erreur réseau'}).`,
    };
  }
}

export interface OfficialGateway {
  label: string;
  description: string;
  url: string;
}

export function buildOfficialGateways(query: string, siren?: string): OfficialGateway[] {
  const q = encodeURIComponent(query.trim());
  const cleanSiren = siren ? siren.replace(/\D/g, '') : '';
  return [
    {
      label: 'Annuaire des Entreprises',
      description: 'Fiche officielle DINUM, dirigeants, actes et conventions collectives',
      url: cleanSiren
        ? `https://annuaire-entreprises.data.gouv.fr/entreprise/${cleanSiren}`
        : `https://annuaire-entreprises.data.gouv.fr/rechercher?terme=${q}`,
    },
    {
      label: 'INPI / RNE (Registre National)',
      description: 'Statuts, comptes déposés et bénéficiaires effectifs (RBE)',
      url: cleanSiren
        ? `https://data.inpi.fr/entreprises/${cleanSiren}`
        : `https://data.inpi.fr/search?advancedSearch=%7B%7D&filter=%7B%7D&nbResultsPerPage=20&order=asc&page=1&q=${q}&type=companies`,
    },
    {
      label: 'HATVP — Déclarations & Lobbys',
      description: "Déclarations d'intérêts des responsables publics et répertoire des lobbys",
      url: `https://www.hatvp.fr/le-repertoire/liste-des-representants-dinterets/?recherche=${q}`,
    },
    {
      label: 'Légifrance / JORF',
      description: 'Décrets, nominations en cabinet, déports et lois officielles',
      url: `https://www.legifrance.gouv.fr/search/all?tab_selection=all&searchField=ALL&query=${q}`,
    },
    {
      label: 'Cour des comptes',
      description: 'Rapports publics, audits et observations des chambres régionales',
      url: `https://www.ccomptes.fr/fr/recherche?search_api_fulltext=${q}`,
    },
    {
      label: 'Sénat',
      description: "Commissions d'enquête, auditions sous serment et rapports budgétaires",
      url: `https://www.senat.fr/recherche/resultats.html?q=${q}`,
    },
    {
      label: 'Assemblée nationale',
      description: 'Questions écrites, commissions et rapports législatifs',
      url: `https://www.assemblee-nationale.fr/dyn/recherche?q=${q}`,
    },
    {
      label: 'AFA — Registre des CJIP',
      description: "Conventions judiciaires d'intérêt public publiées en France",
      url: 'https://www.agence-francaise-anticorruption.gouv.fr/fr/les-conventions-judiciaires-dinteret-public',
    },
    {
      label: 'OpenSanctions',
      description: 'Listes internationales de sanctions, PPE et exclusions (Banque mondiale, etc.)',
      url: `https://www.opensanctions.org/search/?q=${q}`,
    },
  ];
}
