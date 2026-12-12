import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_STATE } from '../data/maisonData';
import { MaisonJusteState } from '../types';

const STORAGE_KEY = 'maisonjuste_data_v1';

type Obj = Record<string, unknown>;
const estObjet = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const texte = (v: unknown, d = '') => (typeof v === 'string' ? v : d);
const nombre = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : d);

/** Ne garde d'un bloc de réglages que les valeurs du bon type. */
function reglages<T extends object>(defaut: T, brut: unknown): T {
  const out = { ...defaut } as Obj;
  if (estObjet(brut)) {
    for (const [cle, d] of Object.entries(defaut)) {
      const v = brut[cle];
      if (typeof v === typeof d && (typeof v !== 'number' || (Number.isFinite(v) && v >= 0))) out[cle] = v;
    }
  }
  return out as T;
}

const coches = (brut: unknown): Record<string, boolean> =>
  estObjet(brut) ? Object.fromEntries(Object.entries(brut).map(([k, v]) => [k, v === true])) : {};

const liste = <T,>(brut: unknown, lire: (o: Obj, id: string) => T): T[] =>
  Array.isArray(brut) ? brut.filter(estObjet).map((o, i) => lire(o, texte(o.id) || `repris-${i}`)) : [];

/** Reconstruit un état sûr à partir d'une mémoire abîmée ou d'un fichier importé. */
function mergeWithDefaults(raw: unknown): MaisonJusteState {
  if (!estObjet(raw)) return DEFAULT_STATE;
  const p = raw;
  const modele = texte(p.openRouterModel).trim();
  return {
    version: 1,
    kwhPrice: nombre(p.kwhPrice) || DEFAULT_STATE.kwhPrice,
    standby: estObjet(p.standby)
      ? Object.fromEntries(
          Object.entries(p.standby)
            .filter((e): e is [string, Obj] => estObjet(e[1]))
            .map(([k, v]) => [k, { checked: v.checked === true, qty: nombre(v.qty, 1) || 1, watts: nombre(v.watts) || undefined }]),
        )
      : DEFAULT_STATE.standby,
    heating: reglages(DEFAULT_STATE.heating, p.heating),
    winterAudit: coches(p.winterAudit),
    summerRoutine: coches(p.summerRoutine),
    seniorContacts: liste(p.seniorContacts, (o, id) => ({
      id,
      name: texte(o.name, 'Proche'),
      note: texte(o.note),
      lastCallIso: texte(o.lastCallIso) || null,
    })),
    emergencyKit: coches(p.emergencyKit),
    car: reglages(DEFAULT_STATE.car, p.car),
    commute: reglages(DEFAULT_STATE.commute, p.commute),
    ecoDrive: reglages(DEFAULT_STATE.ecoDrive, p.ecoDrive),
    appliances: liste(p.appliances, (o, id) => ({
      id,
      name: texte(o.name, 'Appareil'),
      room: texte(o.room, 'Autre'),
      purchaseDate: texte(o.purchaseDate),
      warrantyYears: nombre(o.warrantyYears, 2),
      notes: texte(o.notes),
      lastMaintenanceDate: texte(o.lastMaintenanceDate),
    })),
    subscriptions: liste(p.subscriptions, (o, id) => ({
      id,
      name: texte(o.name, 'Abonnement'),
      category: texte(o.category, 'Autre'),
      monthlyCost: nombre(o.monthlyCost),
      utility: o.utility === 'resilier' || o.utility === 'reduire' ? o.utility : 'indispensable',
    })),
    wishlist48h: liste(p.wishlist48h, (o, id) => ({
      id,
      name: texte(o.name, 'Achat'),
      price: nombre(o.price),
      createdAt: texte(o.createdAt) || new Date().toISOString(),
      status: o.status === 'skipped' || o.status === 'bought' ? o.status : 'waiting',
    })),
    openRouterKey: texte(p.openRouterKey),
    openRouterModel: modele && modele !== 'mistralai/mistral-small-latest' ? modele : DEFAULT_STATE.openRouterModel,
  };
}

function loadState(): MaisonJusteState {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return DEFAULT_STATE;
    return mergeWithDefaults(JSON.parse(saved));
  } catch {
    return DEFAULT_STATE;
  }
}

export function useMaisonState() {
  const [state, setState] = useState<MaisonJusteState>(() => loadState());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Stockage plein ou navigation privée stricte : on garde l'état en mémoire sans planter.
    }
  }, [state]);

  const updateState = useCallback((updater: (prev: MaisonJusteState) => MaisonJusteState) => {
    setState((prev) => updater(prev));
  }, []);

  const exportJson = useCallback(() => {
    const payload = {
      application: 'MaisonJuste',
      exportedAt: new Date().toISOString(),
      // La clé personnelle ne part jamais dans le fichier de sauvegarde.
      data: { ...state, openRouterKey: '' },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const datePart = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `maisonjuste-sauvegarde-${datePart}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [state]);

  const importJson = useCallback((text: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(text);
      const candidate = parsed && typeof parsed === 'object' && 'data' in parsed ? parsed.data : parsed;
      if (!estObjet(candidate) || !('kwhPrice' in candidate || 'appliances' in candidate || 'subscriptions' in candidate)) {
        return { ok: false, message: 'Ce fichier ne contient pas de sauvegarde MaisonJuste valide.' };
      }
      const merged = mergeWithDefaults(candidate);
      setState((prev) => ({ ...merged, openRouterKey: prev.openRouterKey }));
      return { ok: true, message: 'Sauvegarde importée avec succès sur cet appareil.' };
    } catch {
      return { ok: false, message: 'Impossible de lire ce fichier. Vérifiez qu’il s’agit bien d’un fichier JSON.' };
    }
  }, []);

  const resetAll = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignorer si indisponible
    }
    setState(DEFAULT_STATE);
  }, []);

  return {
    state,
    updateState,
    exportJson,
    importJson,
    resetAll,
  };
}
