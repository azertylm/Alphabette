import { InputHTMLAttributes, useState } from 'react';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'min' | 'max' | 'type'> & {
  value: number;
  onValue: (n: number) => void;
  min?: number;
  max?: number;
};

const lire = (t: string) => Number(t.replace(/\s/g, '').replace(',', '.'));

/** Champ chiffré qui laisse taper librement (virgule comprise, champ vidé) et borne la valeur à la sortie. */
export function NumberField({ value, onValue, min = 0, max = 10_000_000, className = 'mj-input tabular-nums', ...rest }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      {...rest}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      className={className}
      value={draft ?? String(value).replace('.', ',')}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const t = e.target.value;
        setDraft(t);
        const n = lire(t);
        if (t.trim() && Number.isFinite(n) && n >= min && n <= max) onValue(n);
      }}
      onBlur={() => {
        if (draft !== null && draft.trim() && Number.isFinite(lire(draft))) onValue(Math.min(max, Math.max(min, lire(draft))));
        setDraft(null);
      }}
    />
  );
}
