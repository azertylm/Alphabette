export type Category =
  | 'Personnes'
  | 'Entreprises & Fonds'
  | 'Organismes & Systèmes'
  | 'Détournements & Affaires';

export type LegalStatus =
  | 'Condamnation définitive'
  | 'CJIP / Amende négociée (sans aveu de culpabilité)'
  | 'Rapport officiel (Cour des comptes / Sénat / AN)'
  | 'Mécanisme légal documenté (optimisation / rente / LBO)'
  | "Procès ou enquête en cours (présomption d'innocence)";

export type ProfileRole =
  | 'Citoyen'
  | 'Journaliste'
  | 'Police financière'
  | 'Parlementaire';

export type AppTab =
  | 'noms'
  | 'live'
  | 'mecanismes'
  | 'outils'
  | 'carnet';

export interface CaseStep {
  titre: string;
  detail: string;
}

export interface CaseSource {
  label: string;
  url: string;
}

export interface CaseGuidance {
  journaliste: string;
  police: string;
  parlementaire: string;
  citoyen: string;
}

export interface CaseItem {
  id: string;
  nom: string;
  categorie: Category;
  statut: LegalStatus;
  periode: string;
  chiffreCle: string;
  accroche: string;
  resume30s: string;
  etapes: CaseStep[];
  faitsOfficiels: string[];
  mecanismesIds: number[];
  nomsLies: string[];
  conseilsEnquete: CaseGuidance;
  questionsAudition: string[];
  sources: CaseSource[];
  requeteApi: string;
  isLocal?: boolean;
  createdAt?: string;
}

export interface DetectorItem {
  id: number;
  axe: 1 | 2 | 3 | 4 | 5;
  axeLabel: string;
  titre: string;
  resumeSimple: string;
  signauxFaibles: [string, string, string];
  sourcesOfficielles: string;
  questionsCles: [string, string];
  promptSpecialise: string;
}

export interface GlossaryItem {
  id: string;
  terme: string;
  enUnePhrase: string;
  exempleConcret: string;
  pourquoiSurveille: string;
}

export type LeadStatus = 'À vérifier' | 'En cours' | 'Vérifié' | 'Écarté';

export interface NotebookFact {
  id: string;
  texte: string;
  source: string;
  provenance: string;
  dateAjout: string;
}

export interface NotebookLead {
  id: string;
  texte: string;
  statut: LeadStatus;
  origine?: string;
  dateAjout: string;
}

export interface TimelineEvent {
  id: string;
  date: string; // YYYY-MM-DD
  type: 'DecisionPublique' | 'MouvementPrive';
  titre: string;
  detail: string;
  source: string;
}

export type EntityType =
  | 'Personne'
  | 'Entreprise / Fonds'
  | 'Organisme public'
  | 'Média'
  | 'Affaire';

export type RelationType =
  | 'Dirigeant'
  | 'Actionnaire'
  | 'Marché public'
  | 'Subvention'
  | 'Pantouflage'
  | 'Média'
  | 'CJIP / Affaire';

export interface GraphNode {
  id: string;
  label: string;
  type: EntityType;
  caseId?: string;
}

export interface GraphEdge {
  id: string;
  sourceId: string;
  targetId: string;
  relation: RelationType;
}

export interface InvestigationDossier {
  id: string;
  nom: string;
  createdAt: string;
  pinnedCaseIds: string[];
  facts: NotebookFact[];
  leads: NotebookLead[];
  timeline: TimelineEvent[];
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export type AIProvider = 'openrouter' | 'mistral' | 'gemini';

export interface AISettings {
  provider: AIProvider;
  apiKey: string;
  openRouterModels: string[];
  mistralModel: string;
  geminiModel: string;
}

export interface AIModelResult {
  model: string;
  angle: string;
  ok: boolean;
  content?: string;
  error?: string;
  statusCode?: number;
  latencyMs: number;
}

export interface CompanyDirigeant {
  nom?: string;
  prenoms?: string;
  qualite?: string;
  denomination?: string;
  siren?: string;
  type_dirigeant?: string;
}

export interface CompanyFinanceYear {
  ca: number | null;
  resultat_net: number | null;
}

export interface CompanyResult {
  siren: string;
  nom_complet: string;
  nom_raison_sociale?: string;
  date_creation?: string;
  tranche_effectif_salarie?: string;
  nombre_etablissements?: number;
  nombre_etablissements_ouverts?: number;
  activite_principale?: string;
  siege?: {
    adresse?: string;
    code_postal?: string;
    libelle_commune?: string;
  };
  dirigeants?: CompanyDirigeant[];
  finances?: Record<string, CompanyFinanceYear>;
  complements?: {
    est_ess?: boolean;
    est_service_public?: boolean;
    est_association?: boolean;
    est_societe_mission?: boolean;
  };
}

export interface BoampRecord {
  idweb?: string;
  dateparution?: string;
  nomacheteur?: string;
  objet?: string;
  nature_libelle?: string;
  type_avis?: string[];
  url_avis?: string;
}
