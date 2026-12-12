import type { LegalStatus } from '../types';

interface LegalStatusStampProps {
  statut: LegalStatus;
  compact?: boolean;
}

export function getShortStatusLabel(statut: LegalStatus): string {
  switch (statut) {
    case 'Condamnation définitive':
      return 'Condamnation définitive';
    case 'CJIP / Amende négociée (sans aveu de culpabilité)':
      return 'CJIP / Amende négociée';
    case 'Rapport officiel (Cour des comptes / Sénat / AN)':
      return 'Rapport officiel';
    case 'Mécanisme légal documenté (optimisation / rente / LBO)':
      return 'Mécanisme légal documenté';
    case "Procès ou enquête en cours (présomption d'innocence)":
      return "Enquête / Procès (présomption d'innocence)";
  }
}

export function LegalStatusStamp({ statut, compact = false }: LegalStatusStampProps) {
  const isAccent = statut === 'Condamnation définitive';
  const label = compact ? getShortStatusLabel(statut) : statut;

  return (
    <span
      className="inline-block text-[11px] font-semibold tracking-wide px-2 py-0.5 rounded-sm border leading-snug"
      style={
        isAccent
          ? {
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-text)',
              borderColor: 'var(--accent-border)',
            }
          : {
              backgroundColor: 'var(--status-neutral-bg)',
              color: 'var(--status-neutral-text)',
              borderColor: 'var(--status-neutral-border)',
            }
      }
    >
      {label}
    </span>
  );
}
