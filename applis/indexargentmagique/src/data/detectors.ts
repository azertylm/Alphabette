import { DETECTORS_PART_1 } from './detectorsPart1';
import { DETECTORS_PART_2 } from './detectorsPart2';
import type { DetectorItem } from '../types';

export const DETECTORS: DetectorItem[] = [...DETECTORS_PART_1, ...DETECTORS_PART_2];

export const DETECTOR_AXES: { id: 1 | 2 | 3 | 4 | 5; label: string; shortLabel: string }[] = [
  { id: 1, label: 'Axe 1 — Argent public, BPI & Marchés publics', shortLabel: 'Argent public & BPI' },
  { id: 2, label: "Axe 2 — Anti-silos, Conflits d'intérêts & Pantouflage", shortLabel: 'Anti-silos & Pantouflage' },
  { id: 3, label: "Axe 3 — Finance de l'ombre, LBO & Souveraineté", shortLabel: 'Finance & LBO' },
  { id: 4, label: 'Axe 4 — Justice économique, Médias & Protection des sources', shortLabel: 'Justice & Médias' },
  { id: 5, label: "Axe 5 — Moteur d'aide à l'enquête & Transparence", shortLabel: "Aide à l'enquête" },
];
