export type TabId = 'demarchage' | 'cases' | 'contrats' | 'promesses' | 'droits';

export interface CallLogEntry {
  id: string;
  date: string;
  phone: string;
  reason: string;
}

export interface AvoidedTrapEntry {
  id: string;
  date: string;
  category:
    | 'Appel refusé'
    | 'Forfait renégocié'
    | 'Promo inutile laissée en rayon'
    | 'Assurance doublon annulée'
    | 'Autre piège évité';
  note: string;
  amount: number;
}

export interface SavedSimulation {
  id: string;
  date: string;
  title: string;
  summary: string;
  savings: number;
}

export interface OpenRouterConfig {
  apiKey: string;
  model: string;
}

export interface LocalBackupPayload {
  version: 1;
  exportedAt: string;
  calls: CallLogEntry[];
  traps: AvoidedTrapEntry[];
  simulations: SavedSimulation[];
}

export interface PrintDocument {
  mode: 'stop-pub' | 'letter';
  title?: string;
  content?: string;
}
