export type TabId = 'verifier' | 'urgence' | 'motsdepasse' | 'telephone' | 'photos';

export type AlphabetteTheme = 'jour' | 'nuit';

export interface OpenRouterConfig {
  apiKey: string;
  model: string;
}

export interface ClicSurStorage {
  emergencyChecked: Record<string, boolean>;
  passwordReflexChecked: Record<string, boolean>;
  phonePreInstallChecked: Record<string, boolean>;
  tracesChecked: Record<string, boolean>;
  familySecretHint: string;
  openRouter: OpenRouterConfig;
}

export type RiskLevel = 'high' | 'medium' | 'low';

export interface ParsedLinkInfo {
  raw: string;
  protocol: string;
  isInsecureHttp: boolean;
  subdomain: string;
  rootDomain: string;
  path: string;
  isShortener: boolean;
  isRawIp: boolean;
  hasAtSymbol: boolean;
  hasPunycodeOrLookalike: boolean;
  suspiciousTld: boolean;
  impersonatedBrand: string | null;
  warnings: string[];
}

export interface AnalysisFinding {
  id: string;
  severity: 'high' | 'medium' | 'info';
  title: string;
  detail: string;
  category: 'link' | 'text' | 'attachment';
}

export interface MessageAnalysisResult {
  level: RiskLevel;
  headline: string;
  summary: string;
  links: ParsedLinkInfo[];
  findings: AnalysisFinding[];
  recommendedAction: string;
}

export interface ExifReport {
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  width: number;
  height: number;
  hasExif: boolean;
  cameraMake: string | null;
  cameraModel: string | null;
  dateTaken: string | null;
  software: string | null;
  hasGps: boolean;
  gpsSummary: string | null;
  extraNotes: string[];
}
