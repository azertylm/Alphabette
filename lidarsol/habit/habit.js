/** Habit 3D : donne à n'importe quelle page de l'écosystème le décor, les volumes et les couleurs de LIDARSOL, sans toucher à son code. */
import { moteur } from './moteur.js';

const moi = document.querySelector('script[data-ls-cle]'), { lsCle: cle = 'generique', lsNom: nom = '', lsGarde: garde = '' } = moi?.dataset || {};
const r = document.documentElement, calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches || r.dataset.calme === 'oui' || 'abSimple' in r.dataset, jour = () => r.dataset.abTheme === 'jour';
const dansCadre = window.top !== window;
r.classList.add('ls');

/* ================================================================== Décor 3D */
(function decor() {
  if (dansCadre) return;
  const c = document.createElement('canvas'); c.id = 'ls-fond'; c.setAttribute('aria-hidden', 'true');
  const m = moteur(c); if (!m) return;
  let W = 0, H = 0, ratio = 1, q = Math.min(innerWidth, innerHeight) < 600 ? 1.25 : 1.4, sale = true;
  const taille = () => { W = innerWidth; H = innerHeight; ratio = Math.min(devicePixelRatio || 1, q); c.width = Math.round(W * ratio); c.height = Math.round(H * ratio); const z = parseFloat(getComputedStyle(r).zoom) || 1; c.style.width = W / z + 'px'; c.style.height = H / z + 'px'; sale = true; };
  let vu = false; try { vu = sessionStorage.getItem('ls_intro_' + cle) === '1'; sessionStorage.setItem('ls_intro_' + cle, '1'); } catch {}
  let intro = !vu && !calme(), t0 = 0, titre = null, defil = 0, defilL = 0;
  if (intro) { c.classList.add('ls-devant'); titre = document.createElement('div'); titre.id = 'ls-titre'; titre.setAttribute('aria-hidden', 'true'); titre.textContent = nom; }
  const poser = () => { document.body.prepend(c); if (titre) document.body.append(titre); taille(); lancer(); };
  const finIntro = () => { if (!intro) return; intro = false; c.style.opacity = 0; if (titre) titre.style.opacity = 0; setTimeout(() => { c.classList.remove('ls-devant'); titre?.remove(); c.style.opacity = ''; sale = true; }, 360); };
  c.addEventListener('pointerdown', finIntro); if (intro) setTimeout(finIntro, 2600);
  fetch(`/m/${cle}.bin`).then((x) => (x.ok ? x : fetch('/m/generique.bin'))).then((x) => x.arrayBuffer()).then((b) => { m.charger(b); t0 = performance.now(); sale = true; }).catch(finIntro);
  document.addEventListener('scroll', (e) => { const s = e.target === document ? document.scrollingElement : e.target; if (s && s.clientHeight > innerHeight * 0.4) { defil = s.scrollTop; sale = true; } }, { passive: true, capture: true });
  const dessiner = (ms) => {
    const t = ms / 1000, d = t0 ? (ms - t0) / 1000 : 0, haut = W < H, k = c.classList.contains('ls-devant'), fige = calme(), j = jour() ? 1 : 0; defilL += (defil - defilL) * (fige ? 1 : 0.12);
    const camera = { gain: 1.2, oeil: [0, 0.3, 6], cible: [0, 0.448, 5], fov: 0.8, hz: -0.35, t: fige ? 0 : t, jour: j };
    if (k) { m.dessiner({ ...camera, taille: haut ? 1.2 : 1.6, y: haut ? 0.55 : 0.72, rx: 0.16, ry: -0.95 + d * 0.5, scan: Math.min(2, -1.1 + d * 1.75), a: t0 ? 1 : 0, sol: haut ? -0.72 : -0.95, soleil: haut ? [0.12, 0.12] : [0.42, 0.1] }); if (t0 && d > 1.55) finIntro(); return; }
    const mont = Math.min(0.5, defilL * 0.00035); m.dessiner({ ...camera, taille: haut ? 1.0 : 1.7, x: haut ? 0.78 : 2.9 * Math.min(1.5, W / H / 1.6), y: (haut ? 1.45 : 0.55) + mont, rx: 0.2, ry: -0.5 + (fige ? 0 : 0.35 * Math.sin(t * 0.35)) + defilL * 0.0018, force: haut ? (j ? 0.26 : 0.30) : (j ? 0.46 : 0.52), brume: j ? [0.90, 0.912, 0.957] : [0.06, 0.066, 0.18], a: t0 ? 1 : 0, voile: j ? 0.55 : 0.62, sol: haut ? undefined : -1.12, soleil: haut ? [4, 0] : [0.95, 0.05 + mont * 0.6] });
  };
  let on = false, der = 0, lents = 0;
  const boucle = (ms) => { if (document.hidden) { on = false; return; } const pas = c.classList.contains('ls-devant') ? 0 : 30; if (ms - der >= pas && (!calme() || sale)) { const a = performance.now(); dessiner(ms); if (performance.now() - a > 24 && ++lents === 12 && q > 0.7) { q = 0.7; taille(); } sale = false; der = ms; } requestAnimationFrame(boucle); };
  const lancer = () => { if (!on && !document.hidden) { on = true; requestAnimationFrame(boucle); } };
  addEventListener('resize', taille); addEventListener('alphabette:theme', () => { sale = true; }); document.addEventListener('visibilitychange', lancer);
  new MutationObserver(() => setTimeout(taille, 50)).observe(r, { attributes: true, attributeFilter: ['data-ab-density', 'data-ab-theme'] });
  if (document.body) poser(); else document.addEventListener('DOMContentLoaded', poser);
  window.__lsFond = { image: dessiner };
})();

/* ================================================================== Couleurs et volumes */
const pinceau = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); pinceau.canvas.width = pinceau.canvas.height = 1; const memo = new Map();
/** N'importe quelle couleur CSS → [r, v, b, a] (0…1). */
function lire(s) { if (!s || s === 'transparent') return [0, 0, 0, 0]; let v = memo.get(s); if (v) return v; const m = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(s); if (m) v = [m[1] / 255, m[2] / 255, m[3] / 255, m[4] === undefined ? 1 : +m[4]]; else { pinceau.clearRect(0, 0, 1, 1); pinceau.fillStyle = '#000'; pinceau.fillStyle = s; pinceau.fillRect(0, 0, 1, 1); const d = pinceau.getImageData(0, 0, 1, 1).data; v = [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255]; } if (memo.size > 3000) memo.clear(); memo.set(s, v); return v; }
const li = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), lum = (c) => 0.2126 * li(c[0]) + 0.7152 * li(c[1]) + 0.0722 * li(c[2]), sat = (c) => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }, mix = (a, b, k) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k), css = (c, a = 1) => `rgba(${c.slice(0, 3).map((v) => Math.round(v * 255)).join(',')},${a})`;
const SAUT = '#ab-barres,#ls-fond,#ls-titre,.ab-tip,.ab-modale-fond,svg,canvas,img,video,iframe,picture,script,style,noscript,link,template,.leaflet-container,[data-octet],[id^="octet"],[class^="octet"],#oct-couche' + (garde ? ',' + garde : '');
const FOND = () => (jour() ? [0.9, 0.91, 0.957] : [0.09, 0.075, 0.18]);

function dalle(c, clic) { // couleur d'une surface neutre, traduite dans la matière de LIDARSOL
  const L = lum(c), s = sat(c); if (clic && L > 0.2 && s > 0.2) return null; // un bouton coloré reste coloré
  if (jour()) return L > 0.45 ? [mix(c, [1, 1, 1], 0.5), 0.92] : null;
  if (L > 0.35 && s < 0.45) return [s < 0.08 ? [0.115, 0.13, 0.32] : mix([0.10, 0.11, 0.28], c, 0.13), 0.9];
  if (L < 0.10 && s < 0.34) return [mix(mix(c, [0.09, 0.105, 0.28], 0.62), [1, 1, 1], Math.min(0.06, L * 0.6)), 0.86];
  return null;
}
const fonds = new WeakMap();
function fondDe(el) { for (let e = el; e && e !== document.body && e !== r; e = e.parentElement) { const f = fonds.get(e); if (f) return f; } return FOND(); }

function traiter(racine) {
  const els = racine.nodeType === 1 ? [racine, ...racine.querySelectorAll('*')] : []; if (!els.length) return;
  const liste = els.filter((e) => e !== r && e !== document.body && !e.closest(SAUT)); if (!liste.length) return;
  r.classList.add('ls-lecture');
  for (const e of liste) if (e.dataset.lsF !== undefined || e.dataset.lsC !== undefined || e.dataset.lsG !== undefined || e.dataset.lsB !== undefined || e.dataset.lsV !== undefined) { delete e.dataset.lsF; delete e.dataset.lsC; delete e.dataset.lsG; delete e.dataset.lsB; delete e.dataset.lsV; }
  const VW = innerWidth, VH = innerHeight, z = parseFloat(getComputedStyle(r).zoom) || 1, actes = [];
  for (const e of liste) { const clic = /^(BUTTON|A)$/.test(e.tagName); // lecture seule
    const s = getComputedStyle(e); if (s.display === 'none' || s.display === 'contents') continue;
    const c = lire(s.backgroundColor), w = e.offsetWidth * z, h = e.offsetHeight * z, fixe = s.position === 'fixed', a = { e }, img = s.backgroundImage; let f = null;
    const grand = !fixe && w >= VW * 0.88 && h >= VH * 0.62 && parseFloat(s.borderTopLeftRadius) < 4, deg = img !== 'none' && !img.includes('url(') && !/text/.test(s.webkitBackgroundClip || s.backgroundClip || ''), texteDegrade = img !== 'none' && /text/.test(s.webkitBackgroundClip || s.backgroundClip || '');
    if (img.includes('url(')) f = 'image';
    if (deg) { const st = (img.match(/(?:rgba?|oklch|oklab|hsla?|color|lab|lch)\([^()]*\)/g) || []).map(lire).filter((x) => x[3] > 0.25); if (st.length) { const moy = st.reduce((x, y) => x.map((v, i) => v + y[i] / st.length), [0, 0, 0]); if (grand) { a.g = 1; } else { const d = dalle(moy, clic); if (d && Math.max(...st.map(sat)) < 0.42) { a.g = 1; a.f = css(d[0], d[1]); f = d[0]; } else f = moy; } } else if (grand) a.g = 1; }
    if (c[3] > 0.04 && !a.f) { if (grand && (jour() ? lum(c) > 0.45 : sat(c) < 0.45)) a.f = 'transparent'; else if (c[3] > 0.3 || h < 90) { const d = (f && f !== 'image') || (jour() && c[3] < 0.6) ? null : dalle(c, clic); const voile = fixe && w >= VW * 0.95 && h >= VH * 0.9; if (d && !voile) { a.f = css(d[0], fixe || s.position === 'sticky' ? 0.97 : Math.min(d[1], Math.max(c[3], 0.72))); f = d[0]; } else if (c[3] > 0.5 && !f) f = c; } }
    if (f && f !== 'image') fonds.set(e, f); else if (f === 'image') fonds.set(e, null); else fonds.delete(e);
    const bord = parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none', rayonB = parseFloat(s.borderTopLeftRadius) || 0, plein = c[3] > 0.25 || a.f && a.f !== 'transparent' || deg || bord;
    if (bord && (a.f || sat(lire(s.borderTopColor)) < 0.2)) a.b = 1;
    const cliquable = /^(BUTTON|SUMMARY)$/.test(e.tagName) || e.getAttribute('role') === 'button' || (e.tagName === 'A' && /flex|block|grid/.test(s.display));
    if (plein && !grand && !texteDegrade) { if (cliquable && h >= 28 && h <= 96 && (c[3] > 0.25 || deg)) { const teinte = f && f !== 'image' ? f : c; if (sat(teinte) > 0.34 || (clic && !a.f && lum(teinte) > 0.2 && sat(teinte) > 0.2)) { a.v = 'touche'; a.t = css(teinte); } else a.v = 'petite'; } else if (rayonB >= 6 && w > 150 && h > 70 && w < VW * 1.02 && !fixe && s.overflowY !== 'auto' && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)) a.v = 'carte'; }
    let txt = false; for (const n of e.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) { txt = true; break; }
    if ((txt || /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)) && !texteDegrade) { a.c = lire(s.color); a.p = s.fontSize; a.gras = +s.fontWeight >= 600; }
    if (a.f || a.g || a.b || a.v || a.c) actes.push(a);
  }
  for (const a of actes) { // écriture
    const d = a.e.dataset, st = a.e.style; if (a.g) d.lsG = ''; if (a.f) { st.setProperty('--ls-f', a.f); d.lsF = ''; } if (a.b) d.lsB = '';
    if (a.v) { d.lsV = a.v === 'carte' && a.e.parentElement?.closest('[data-ls-v="carte"]') ? 'petite' : a.v; if (a.t) st.setProperty('--ls-t', a.t); if (d.lsV === 'carte') observer.observe(a.e); }
    if (a.c) { let surImage = false; for (let e = a.e; e && e !== document.body; e = e.parentElement) { if (fonds.has(e)) { surImage = fonds.get(e) === null; break; } } if (surImage) continue; const f = fondDe(a.e), sous = lum(f) > 0.4 ? [0.06, 0.05, 0.16] : [1, 1, 1]; if (a.c[3] < 0.2) continue; const reel = mix(f, a.c, a.c[3]); const neutre = sat(a.c) < 0.28, vise = neutre ? (parseFloat(a.p) >= 18 || a.gras ? 14 : 8.5) : 5.5; if (contraste(reel, f) < 4.6) { let n = reel; for (let k = 0.15; k <= 1; k += 0.1) { n = mix(reel, sous, k); if (contraste(n, f) >= vise) break; } st.setProperty('--ls-c', css(n)); d.lsC = ''; } }
  }
  void getComputedStyle(liste[0]).color; void document.body.offsetHeight; r.classList.remove('ls-lecture');
}

/* Les dalles se relèvent en 3D quand elles arrivent à l'écran (une seule fois chacune). */
const vues = new WeakSet(); let rang = 0;
const observer = new IntersectionObserver((l) => { for (const x of l) { if (!x.isIntersecting) continue; observer.unobserve(x.target); if (vues.has(x.target) || calme()) continue; vues.add(x.target); const el = x.target; if (getComputedStyle(el).transform !== 'none' || el.offsetHeight > innerHeight * 1.3) continue; const d = Math.min(rang++, 6) * 45; setTimeout(() => { rang = 0; }, 300); el.animate([{ transform: 'perspective(900px) translate3d(0,34px,-150px) rotateX(-20deg)', opacity: 0.2 }, { transform: 'perspective(900px) translate3d(0,0,0) rotateX(0)', opacity: 1 }], { duration: 560, delay: d, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'backwards' }); } }, { rootMargin: '0px 0px -6% 0px' });

/* À la souris, la dalle survolée s'incline vers le pointeur. */
if (matchMedia('(hover:hover) and (pointer:fine)').matches) { let act = null; const lacher = () => { if (act) { act.style.transform = act.__ls || ''; act = null; } }; document.addEventListener('pointermove', (e) => { if (calme() || e.buttons) return lacher(); const el = e.target.closest?.('[data-ls-v="carte"]'); if (el !== act) { lacher(); if (!el || el.offsetHeight > innerHeight * 0.75 || el.querySelector('canvas,iframe,video,input,textarea,select,.leaflet-container,[style*="fixed"]') || getComputedStyle(el).transform !== 'none') return; act = el; el.__ls = el.style.transform; } if (!act) return; const b = act.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5, k = Math.min(1, 420 / Math.max(b.width, b.height)); act.style.transform = `perspective(900px) rotateY(${(x * 11 * k).toFixed(2)}deg) rotateX(${(-y * 11 * k).toFixed(2)}deg) translateZ(8px)`; }, { passive: true }); document.addEventListener('pointerleave', lacher); }

/* ------------------------------------------------------------------ Suivi des changements de page */
let file = new Set(), prevu = false;
const passer = () => { prevu = false; const l = [...file]; file = new Set(); if (l.length > 60 || l.includes(document.body)) traiter(document.body); else for (const e of l) if (e.isConnected && !l.some((x) => x !== e && x.contains?.(e))) traiter(e); };
const prevoir = (e) => { file.add(e); if (!prevu) { prevu = true; setTimeout(() => requestAnimationFrame(passer), 24); } };
const objetBarre = () => { const t = document.querySelector('.ab-bar__titres,.ab-bar__identity'); if (!t || t.querySelector('.ls-objet')) return; const a = document.createElement('a'); a.className = 'ls-objet'; a.href = '/'; a.setAttribute('aria-label', 'Revenir au monde 3D de LIDARSOL'); a.title = 'Revenir au monde 3D'; a.innerHTML = `<img src="/r/${cle}.webp" alt="" width="44" height="44">`; t.prepend(a); };
function demarrer() {
  traiter(document.body); objetBarre();
  new MutationObserver((l) => { let barre = false; for (const m of l) { const e = m.target; if (e.nodeType === 1 && e.closest('#ab-barres,.ab-bar')) { barre = true; continue; } if (m.type === 'attributes') { if (e.matches?.(SAUT)) continue; prevoir(e); } else for (const x of m.addedNodes) { if (x.nodeType === 1) { if (x.id === 'ab-barres' || x.querySelector?.('.ab-bar')) barre = true; prevoir(x); } else if (x.nodeType === 3 && e.nodeType === 1) prevoir(e); } } if (barre) objetBarre(); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-theme', 'data-etat', 'aria-pressed', 'aria-selected'] });
  const tout = () => { for (const d of [30, 350, 900]) setTimeout(() => prevoir(document.body), d); };
  let classe = ''; new MutationObserver((l) => { const c = [...r.classList].filter((x) => !x.startsWith('ls')).join(' '); if (l.every((m) => m.attributeName === 'class') && c === classe) return; classe = c; tout(); }).observe(r, { attributes: true, attributeFilter: ['data-ab-theme', 'data-theme', 'class', 'data-mode'] }); addEventListener('alphabette:theme', tout); addEventListener('load', tout);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
