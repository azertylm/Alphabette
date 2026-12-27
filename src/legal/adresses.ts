/** Adresses des pages légales, séparées de leur texte pour ne pas alourdir l'accueil. */
export const ADRESSES_LEGALES = ['/mentions-legales', '/confidentialite', '/cookies', '/conditions-de-vente', '/cgu', '/charte-createurs'] as const;
export type AdresseLegale = (typeof ADRESSES_LEGALES)[number];

/** Adresse sans barre finale ni « .html » ; /cgv mène aux conditions de vente. */
export function adresseNormalisee(pathname: string): string {
  const propre = pathname.replace(/\/+$/, '').replace(/\.html$/, '') || '/';
  return propre === '/cgv' ? '/conditions-de-vente' : propre;
}

export const estAdresseLegale = (pathname: string): boolean =>
  (ADRESSES_LEGALES as readonly string[]).includes(adresseNormalisee(pathname));
