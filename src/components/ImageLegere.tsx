import React from 'react';
import liste from '../data/images-avif.json';

/** Image avec sa variante AVIF si elle est à jour (scripts/images-avif.mjs) ; sinon, et dans un navigateur ancien, l'image d'origine. */
export function ImageLegere({ src, sizes, ...reste }: React.ImgHTMLAttributes<HTMLImageElement> & { src: string; sizes: string }) {
  const v = (liste.images as Record<string, { nom: string; largeurs: number[] }>)[src];
  const image = <img src={src} {...reste} />;
  if (!v) return image;
  return (
    <picture style={{ display: 'contents' }}>
      <source type="image/avif" sizes={sizes} srcSet={v.largeurs.map((l) => `/avif/${v.nom}-${l}.avif ${l}w`).join(', ')} />
      {image}
    </picture>
  );
}
