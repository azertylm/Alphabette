import type {
  AvoidedTrapEntry,
  CallLogEntry,
  LocalBackupPayload,
  OpenRouterConfig,
  SavedSimulation,
} from '../types';

const KEYS = {
  calls: 'sanspiege_calls_v1',
  traps: 'sanspiege_traps_v1',
  simulations: 'sanspiege_simulations_v1',
  openrouter: 'sanspiege_openrouter_v1',
} as const;

export const DEFAULT_OPENROUTER_MODEL = 'mistralai/mistral-small-latest';

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Stockage local plein ou bloqué par le navigateur
  }
}

export function loadCalls(): CallLogEntry[] {
  const data = safeRead<unknown>(KEYS.calls, []);
  return Array.isArray(data) ? (data as CallLogEntry[]) : [];
}

export function saveCalls(calls: CallLogEntry[]): void {
  safeWrite(KEYS.calls, calls);
}

export function loadTraps(): AvoidedTrapEntry[] {
  const data = safeRead<unknown>(KEYS.traps, []);
  return Array.isArray(data) ? (data as AvoidedTrapEntry[]) : [];
}

export function saveTraps(traps: AvoidedTrapEntry[]): void {
  safeWrite(KEYS.traps, traps);
}

export function loadSimulations(): SavedSimulation[] {
  const data = safeRead<unknown>(KEYS.simulations, []);
  return Array.isArray(data) ? (data as SavedSimulation[]) : [];
}

export function saveSimulations(simulations: SavedSimulation[]): void {
  safeWrite(KEYS.simulations, simulations);
}

export function loadOpenRouterConfig(): OpenRouterConfig {
  const data = safeRead<Partial<OpenRouterConfig>>(KEYS.openrouter, {});
  return {
    apiKey: typeof data.apiKey === 'string' ? data.apiKey : '',
    model:
      typeof data.model === 'string' && data.model.trim().length > 0
        ? data.model.trim()
        : DEFAULT_OPENROUTER_MODEL,
  };
}

export function saveOpenRouterConfig(config: OpenRouterConfig): void {
  safeWrite(KEYS.openrouter, {
    apiKey: config.apiKey.trim(),
    model: config.model.trim() || DEFAULT_OPENROUTER_MODEL,
  });
}

export function buildBackupPayload(
  calls: CallLogEntry[],
  traps: AvoidedTrapEntry[],
  simulations: SavedSimulation[]
): LocalBackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    calls,
    traps,
    simulations,
  };
}

export function parseBackupPayload(jsonText: string): LocalBackupPayload | null {
  try {
    const parsed = JSON.parse(jsonText) as Partial<LocalBackupPayload>;
    if (!parsed || typeof parsed !== 'object') return null;

    const calls: CallLogEntry[] = Array.isArray(parsed.calls)
      ? parsed.calls
          .filter(
            (item): item is CallLogEntry =>
              Boolean(item) &&
              typeof item.id === 'string' &&
              typeof item.date === 'string' &&
              typeof item.phone === 'string' &&
              typeof item.reason === 'string'
          )
          .slice(0, 500)
      : [];

    const traps: AvoidedTrapEntry[] = Array.isArray(parsed.traps)
      ? parsed.traps
          .filter(
            (item): item is AvoidedTrapEntry =>
              Boolean(item) &&
              typeof item.id === 'string' &&
              typeof item.date === 'string' &&
              typeof item.category === 'string' &&
              typeof item.note === 'string' &&
              typeof item.amount === 'number' &&
              Number.isFinite(item.amount)
          )
          .slice(0, 500)
      : [];

    const simulations: SavedSimulation[] = Array.isArray(parsed.simulations)
      ? parsed.simulations
          .filter(
            (item): item is SavedSimulation =>
              Boolean(item) &&
              typeof item.id === 'string' &&
              typeof item.date === 'string' &&
              typeof item.title === 'string' &&
              typeof item.summary === 'string' &&
              typeof item.savings === 'number' &&
              Number.isFinite(item.savings)
          )
          .slice(0, 200)
      : [];

    if (!Array.isArray(parsed.calls) && !Array.isArray(parsed.traps) && !Array.isArray(parsed.simulations)) {
      return null;
    }

    return {
      version: 1,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
      calls,
      traps,
      simulations,
    };
  } catch {
    return null;
  }
}

export function clearAllLocalData(): void {
  try {
    Object.values(KEYS).forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Ignore
  }
}

export function formatEuros(value: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/** Date du jour à l'heure de l'appareil (et non en temps universel), au format AAAA-MM-JJ. */
export function todayISO(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
