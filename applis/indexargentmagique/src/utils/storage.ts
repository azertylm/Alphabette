import type { AISettings, CaseItem, InvestigationDossier, ProfileRole } from '../types';

const KEYS = {
  LOCAL_CASES: 'iam_local_cases_v1',
  AI_SETTINGS: 'iam_ai_settings_v1',
  DOSSIERS: 'iam_dossiers_v1',
  ACTIVE_DOSSIER: 'iam_active_dossier_v1',
  PROFILE: 'iam_profile_v1',
};

export const DEFAULT_AI_SETTINGS: AISettings = {
  provider: 'openrouter',
  apiKey: '',
  openRouterModels: [
    'mistralai/mistral-small-2603',
    '~anthropic/claude-haiku-latest',
    '~google/gemini-flash-latest',
    '~openai/gpt-mini-latest',
  ],
  mistralModel: 'mistral-small-latest',
  geminiModel: 'gemini-4-hydrogen',
};

export function createDefaultDossier(name = 'Enquête principale'): InvestigationDossier {
  return {
    id: `dos_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    nom: name,
    createdAt: new Date().toISOString(),
    pinnedCaseIds: [],
    facts: [],
    leads: [],
    timeline: [],
    nodes: [],
    edges: [],
  };
}

export function loadLocalCases(): CaseItem[] {
  try {
    const raw = localStorage.getItem(KEYS.LOCAL_CASES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalCases(cases: CaseItem[]): void {
  try {
    localStorage.setItem(KEYS.LOCAL_CASES, JSON.stringify(cases));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadAISettings(): AISettings {
  try {
    const raw = localStorage.getItem(KEYS.AI_SETTINGS);
    if (!raw) return { ...DEFAULT_AI_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_AI_SETTINGS,
      ...parsed,
      openRouterModels: Array.isArray(parsed.openRouterModels)
        ? parsed.openRouterModels
        : DEFAULT_AI_SETTINGS.openRouterModels,
    };
  } catch {
    return { ...DEFAULT_AI_SETTINGS };
  }
}

export function saveAISettings(settings: AISettings): void {
  try {
    localStorage.setItem(KEYS.AI_SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadDossiers(): InvestigationDossier[] {
  try {
    const raw = localStorage.getItem(KEYS.DOSSIERS);
    if (!raw) return [createDefaultDossier()];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return [createDefaultDossier()];
  } catch {
    return [createDefaultDossier()];
  }
}

export function saveDossiers(dossiers: InvestigationDossier[]): void {
  try {
    localStorage.setItem(KEYS.DOSSIERS, JSON.stringify(dossiers));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadActiveDossierId(dossiers: InvestigationDossier[]): string {
  try {
    const saved = localStorage.getItem(KEYS.ACTIVE_DOSSIER);
    if (saved && dossiers.some((d) => d.id === saved)) return saved;
  } catch {
    // Ignore
  }
  return dossiers[0]?.id ?? '';
}

export function saveActiveDossierId(id: string): void {
  try {
    localStorage.setItem(KEYS.ACTIVE_DOSSIER, id);
  } catch {
    // Ignore
  }
}

export function loadProfile(): ProfileRole {
  try {
    const saved = localStorage.getItem(KEYS.PROFILE) as ProfileRole | null;
    if (
      saved === 'Citoyen' ||
      saved === 'Journaliste' ||
      saved === 'Police financière' ||
      saved === 'Parlementaire'
    ) {
      return saved;
    }
  } catch {
    // Ignore
  }
  return 'Citoyen';
}

export function saveProfile(role: ProfileRole): void {
  try {
    localStorage.setItem(KEYS.PROFILE, role);
  } catch {
    // Ignore
  }
}

export interface FullBackupPayload {
  version: number;
  exportedAt: string;
  localCases: CaseItem[];
  dossiers: InvestigationDossier[];
  profile: ProfileRole;
}

export function exportLocalBackupJSON(
  localCases: CaseItem[],
  dossiers: InvestigationDossier[],
  profile: ProfileRole,
): string {
  const payload: FullBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    localCases,
    dossiers,
    profile,
  };
  return JSON.stringify(payload, null, 2);
}

export function clearAllLocalData(): void {
  try {
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore
  }
}
