import { useEffect, useState } from 'react';
import type { AlphabetteTheme } from '../types';

function readCurrentTheme(): AlphabetteTheme {
  const html = document.documentElement;
  const attr = html.getAttribute('data-ab-theme');
  if (attr === 'nuit') return 'nuit';
  if (attr === 'jour') return 'jour';
  return html.classList.contains('dark') ? 'nuit' : 'jour';
}

/**
 * Synchronizes with Alphabette bar's `data-ab-theme` ("jour" | "nuit")
 * via MutationObserver on document.documentElement.
 */
export function useAlphabetteTheme(): AlphabetteTheme {
  const [theme, setTheme] = useState<AlphabetteTheme>(() => readCurrentTheme());

  useEffect(() => {
    const html = document.documentElement;

    const syncTheme = () => {
      const next = readCurrentTheme();
      setTheme(next);
      if (next === 'nuit' && !html.classList.contains('dark')) {
        html.classList.add('dark');
      } else if (next === 'jour' && html.classList.contains('dark')) {
        html.classList.remove('dark');
      }
    };

    syncTheme();

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.attributeName === 'data-ab-theme' || m.attributeName === 'class') {
          syncTheme();
          break;
        }
      }
    });

    observer.observe(html, {
      attributes: true,
      attributeFilter: ['data-ab-theme', 'class'],
    });

    return () => observer.disconnect();
  }, []);

  return theme;
}
