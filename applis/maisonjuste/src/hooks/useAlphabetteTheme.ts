import { useEffect, useState } from 'react';

export type AlphabetteTheme = 'jour' | 'nuit';

function detectTheme(): AlphabetteTheme {
  const root = document.documentElement;
  const attr = root.getAttribute('data-ab-theme');
  if (attr === 'nuit') return 'nuit';
  if (attr === 'jour') return 'jour';
  if (root.classList.contains('dark')) return 'nuit';
  return 'jour';
}

/**
 * Écoute les changements de l'attribut `data-ab-theme` ("jour" ou "nuit")
 * sur document.documentElement (géré exclusivement par alphabette-barre.js).
 */
export function useAlphabetteTheme(): AlphabetteTheme {
  const [theme, setTheme] = useState<AlphabetteTheme>(() => detectTheme());

  useEffect(() => {
    const root = document.documentElement;

    const sync = () => {
      const next = detectTheme();
      setTheme(next);
      if (next === 'nuit' && !root.classList.contains('dark')) {
        root.classList.add('dark');
      } else if (next === 'jour' && root.classList.contains('dark')) {
        root.classList.remove('dark');
      }
    };

    sync();

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.attributeName === 'data-ab-theme' || mutation.attributeName === 'class') {
          sync();
          break;
        }
      }
    });

    observer.observe(root, {
      attributes: true,
      attributeFilter: ['data-ab-theme', 'class'],
    });

    return () => observer.disconnect();
  }, []);

  return theme;
}
