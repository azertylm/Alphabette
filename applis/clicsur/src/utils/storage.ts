import type { ClicSurStorage } from '../types';

const STORAGE_KEY = 'clicsur_local_state_v1';

export const DEFAULT_OPENROUTER_MODEL = 'mistralai/mistral-small-3.2-24b-instruct';

export const DEFAULT_STORAGE: ClicSurStorage = {
  emergencyChecked: {},
  passwordReflexChecked: {},
  phonePreInstallChecked: {},
  tracesChecked: {},
  familySecretHint: '',
  openRouter: {
    apiKey: '',
    model: DEFAULT_OPENROUTER_MODEL,
  },
};

function sanitizeBoolMap(value: unknown): Record<string, boolean> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const result: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof k === 'string' && typeof v === 'boolean') {
      result[k] = v;
    }
  }
  return result;
}

export function loadStorage(): ClicSurStorage {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STORAGE };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const openRouterRaw = (parsed.openRouter as Record<string, unknown> | undefined) ?? {};
    return {
      emergencyChecked: sanitizeBoolMap(parsed.emergencyChecked),
      passwordReflexChecked: sanitizeBoolMap(parsed.passwordReflexChecked),
      phonePreInstallChecked: sanitizeBoolMap(parsed.phonePreInstallChecked),
      tracesChecked: sanitizeBoolMap(parsed.tracesChecked),
      familySecretHint:
        typeof parsed.familySecretHint === 'string' ? parsed.familySecretHint.slice(0, 240) : '',
      openRouter: {
        apiKey: typeof openRouterRaw.apiKey === 'string' ? openRouterRaw.apiKey.trim() : '',
        model:
          typeof openRouterRaw.model === 'string' && openRouterRaw.model.trim().length > 0
            ? openRouterRaw.model.trim()
            : DEFAULT_OPENROUTER_MODEL,
      },
    };
  } catch {
    return { ...DEFAULT_STORAGE };
  }
}

export function saveStorage(data: ClicSurStorage): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota or private-mode errors gracefully
  }
}

export function clearAllStorage(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function parseImportedBackup(rawJson: string): { ok: true; data: ClicSurStorage } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Le fichier ne correspond pas à une sauvegarde ClicSûr valide.' };
    }
    const payload = (parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed) as Record<string, unknown>;
    const openRouterRaw = (payload.openRouter as Record<string, unknown> | undefined) ?? {};

    const hasKnownKey =
      'emergencyChecked' in payload ||
      'passwordReflexChecked' in payload ||
      'phonePreInstallChecked' in payload ||
      'tracesChecked' in payload ||
      'familySecretHint' in payload ||
      'openRouter' in payload;

    if (!hasKnownKey) {
      return { ok: false, error: 'Aucune donnée ClicSûr reconnue dans ce fichier JSON.' };
    }

    return {
      ok: true,
      data: {
        emergencyChecked: sanitizeBoolMap(payload.emergencyChecked),
        passwordReflexChecked: sanitizeBoolMap(payload.passwordReflexChecked),
        phonePreInstallChecked: sanitizeBoolMap(payload.phonePreInstallChecked),
        tracesChecked: sanitizeBoolMap(payload.tracesChecked),
        familySecretHint:
          typeof payload.familySecretHint === 'string' ? payload.familySecretHint.slice(0, 240) : '',
        openRouter: {
          apiKey: typeof openRouterRaw.apiKey === 'string' ? openRouterRaw.apiKey.trim() : '',
          model:
            typeof openRouterRaw.model === 'string' && openRouterRaw.model.trim().length > 0
              ? openRouterRaw.model.trim()
              : DEFAULT_OPENROUTER_MODEL,
        },
      },
    };
  } catch {
    return { ok: false, error: 'Impossible de lire ce fichier : le format JSON est invalide.' };
  }
}
