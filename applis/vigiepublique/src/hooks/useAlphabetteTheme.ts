import { useEffect, useState } from 'react';
import type { ThemeMode } from '../types';

function readThemeFromDocument(): ThemeMode {
  const attr = document.documentElement.getAttribute('data-ab-theme');
  return attr === 'nuit' ? 'nuit' : 'jour';
}

export function useAlphabetteTheme(): ThemeMode {
  const [theme, setTheme] = useState<ThemeMode>(() =>
    typeof document !== 'undefined' ? readThemeFromDocument() : 'jour'
  );

  useEffect(() => {
    const sync = () => setTheme(readThemeFromDocument());
    sync();

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'attributes' && mutation.attributeName === 'data-ab-theme') {
          sync();
        }
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-ab-theme'],
    });

    return () => observer.disconnect();
  }, []);

  return theme;
}
