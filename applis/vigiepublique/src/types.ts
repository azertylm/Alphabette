export type ThemeMode = 'jour' | 'nuit';

export type MainTab = 'enquete' | 'detecteurs' | 'outils' | 'carnet';

export type InvestigatorProfile =
  | 'journaliste'
  | 'police_magistrat'
  | 'parlementaire'
  | 'citoyen';

export type AiProvider = 'openrouter' | 'mistral' | 'gemini';

export interface MultiAiSlot {
  id: string;
  angle: string;
  model: string;
  enabled: boolean;
}

export interface AiConfig {
  provider: AiProvider;
  apiKey: string;
  model: string;
  multiAiEnabled: boolean;
  multiAiSlots: MultiAiSlot[];
}

export interface EntrepriseDirigeant {
  nom?: string;
  prenoms?: string;
  qualite?: string;
  date_de_naissance?: string;
  type_dirigeant?: string;
  denomination?: string;
  siren?: string;
}

export interface EntrepriseFinanceYear {
  ca?: number | null;
  resultat_net?: number | null;
}

export interface EntrepriseRecord {
  siren: string;
  nom_complet: string;
  nom_raison_sociale?: string;
  sigle?: string | null;
  date_creation?: string;
  etat_administratif?: string;
  nature_juridique?: string;
  activite_principale?: string;
  section_activite_principale?: string;
  tranche_effectif_salarie?: string;
  categorie_entreprise?: string;
  nombre_etablissements?: number;
  nombre_etablissements_ouverts?: number;
  siege?: {
    siret?: string;
    adresse?: string;
    code_postal?: string;
    libelle_commune?: string;
    departement?: string;
  };
  dirigeants?: EntrepriseDirigeant[];
  complements?: {
    est_ess?: boolean;
    est_service_public?: boolean;
    est_societe_mission?: boolean;
    est_rge?: boolean;
    est_organisme_formation?: boolean;
    est_association?: boolean;
    est_collectivite_territoriale?: boolean;
    est_qualiopi?: boolean;
    egapro_renseignee?: boolean;
    identifiant_association?: string | null;
  };
  finances?: Record<string, EntrepriseFinanceYear>;
}

export interface BoampNotice {
  idweb: string;
  objet: string;
  nomacheteur: string;
  dateparution?: string;
  nature_libelle?: string;
  famille_libelle?: string;
  type_marche?: string;
  code_departement?: string;
  url_avis: string;
}

export interface LocalDocumentAnalysis {
  fileName: string;
  rawText: string;
  charCount: number;
  wordCount: number;
  detectedDates: string[];
  detectedAmounts: string[];
  detectedSirens: string[];
  detectedTerms: string[];
  importedAt: string;
}

export interface DetectorItem {
  id: number;
  axe: 1 | 2 | 3 | 4 | 5;
  axeLabel: string;
  title: string;
  summary: string;
  dataToCross: string[];
  weakSignals: string[];
  officialSources: { label: string; url: string }[];
  sampleQuestions: string[];
}

export interface AiAnalysisResponse {
  provider: AiProvider;
  model: string;
  angle?: string;
  content: string;
  timestamp: string;
  error?: string;
}

export interface SavedDossierNote {
  id: string;
  title: string;
  siren?: string;
  createdAt: string;
  verifiedFacts: string;
  leadsToCheck: string;
  sourceLinks: { label: string; url: string }[];
}

export interface TimelineEntry {
  id: string;
  date: string; // YYYY-MM-DD
  kind: 'decision_publique' | 'mouvement_prive';
  actor: string;
  description: string;
  sourceUrl?: string;
}

export interface GraphRelation {
  id: string;
  entityA: string;
  relation: string;
  entityB: string;
  sourceUrl?: string;
}

export interface NotebookData {
  dossiers: SavedDossierNote[];
  timeline: TimelineEntry[];
  relations: GraphRelation[];
}

export interface TransparencyLogEntry {
  id: string;
  timestamp: string;
  source: string;
  detail: string;
  status: 'ok' | 'erreur' | 'local';
}
