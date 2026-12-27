import type { Recreation } from './types';

/** Une page du site recréé, d'un seul bloc, pour un cadre isolé (sandbox, sans accès à cette appli). */
export function assembler(r: Recreation, page: string, mesure = false): string {
  const script = mesure
    // Un cadre isolé peut se charger avant d'avoir sa taille : on attend une vraie largeur, sinon rien n'est affirmé.
    ? "addEventListener('load',function m(n){if(innerWidth<300){if(!(n>60))setTimeout(m,50,(+n||0)+1);return}parent.postMessage({mesure:document.documentElement.scrollWidth,cadre:innerWidth},'*')})"
    : `${r.fichiers['script.js']}
document.addEventListener('click',function(ev){var a=ev.target.closest&&ev.target.closest('a');if(!a)return;var h=a.getAttribute('href')||'';if(/^(https:|mailto:|tel:)/.test(h)){ev.preventDefault();parent.postMessage({externe:h},'*');return}ev.preventDefault();if(h.charAt(0)==='#'){var c=document.getElementById(h.slice(1));if(c)c.scrollIntoView();return}parent.postMessage({aller:h},'*')});`;
  return r.fichiers[page]
    .replace('<link rel="stylesheet" href="style.css">', () => `<style>${r.fichiers['style.css']}</style>`)
    .replace('<script src="script.js"></script>', () => `<script>${script.replace(/<\/script/gi, '<\\/script')}</script>`);
}

/** Étape 6, seconde partie : ouvre vraiment chaque page dans un cadre de 360 px et mesure sa largeur. */
export async function mesurer360(r: Recreation): Promise<{ pages: number; debordent: string[]; muettes: string[] }> {
  const noms = Object.keys(r.fichiers).filter((n) => n.endsWith('.html'));
  const debordent: string[] = [], muettes: string[] = [];
  for (const n of noms) {
    const largeur = await new Promise<number>((fin) => {
      const cadre = document.createElement('iframe');
      cadre.setAttribute('sandbox', 'allow-scripts');
      cadre.setAttribute('aria-hidden', 'true');
      cadre.tabIndex = -1;
      cadre.title = 'Mesure';
      cadre.style.cssText = 'position:fixed;left:0;top:0;width:360px;height:700px;border:0;opacity:0;pointer-events:none;z-index:-1';
      const ecoute = (ev: MessageEvent) => { if (ev.source === cadre.contentWindow && typeof ev.data?.mesure === 'number') clore(ev.data.mesure - ev.data.cadre); };
      const clore = (v: number) => { clearTimeout(garde); removeEventListener('message', ecoute); cadre.remove(); fin(v); };
      const garde = setTimeout(() => clore(NaN), 4000);
      addEventListener('message', ecoute);
      cadre.srcdoc = assembler(r, n, true);
      document.body.appendChild(cadre);
    });
    if (Number.isNaN(largeur)) muettes.push(n); else if (largeur > 1) debordent.push(n);
  }
  return { pages: noms.length, debordent, muettes };
}
