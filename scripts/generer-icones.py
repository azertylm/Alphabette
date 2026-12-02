#!/usr/bin/env python3
"""
Génère toutes les vignettes d'alphabette.fr et d'alphabette.eu (« A » vectoriel net, fond uni, aucune texture).

  python3 scripts/generer-icones.py        (nécessite Pillow ; rsvg-convert pour les PNG)

Sorties
  public/icons/      → alphabette.fr (Vitrine)    : fond uni soutenu, « A » crème
  public/icons-eu/   → alphabette.eu (Laboratoire) : fond uni plus clair, « A » bordeaux + repère LAB
                       (copié vers eu/icons/ par scripts/build-static.mjs)
Chaque dossier contient : favicon.svg, favicon.ico, favicon-16/32.png, apple-touch-icon.png,
  icon-192/512.png (purpose any : coins arrondis) et icon-maskable-192/512.png (purpose maskable : fond plein
  sur toute la surface, contenu dans les 66 % centraux = zone de sécurité de la découpe circulaire d'Android),
  logo.svg (marque carrée pour l'en-tête des sites).
Un « A » : triangle plein, trou et barre, sans empattement ni texture → lisible dès 16 px.
Les couleurs viennent de SITES ci-dessous (mêmes valeurs que les manifestes et que la palette des deux sites).
"""
import os, shutil, subprocess, io
from PIL import Image

racine = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Contraste « A » sur fond (WCAG) : fr 10,7:1 ; eu 8,1:1
SITES = {
    'fr': dict(dossier='icons',    fond='#611d13', lettre='#f8eed6', lab=False),
    'eu': dict(dossier='icons-eu', fond='#f3e2b8', lettre='#7a1c2a', lab=True, cartouche='#7a1c2a', texte='#fffaf0'),
}
# « A » dessiné dans un carré de 100 : sommets de l'extérieur, puis du trou (règle pair-impair).
A_EXT = '50,14 86,86 74,86 66,70 34,70 26,86 14,86'
A_TROU = '50,38 41,56 59,56'
# Repère « LAB » en traits (aucune police nécessaire), grille de 10 × 14, trait 2,6.
LAB = ['M0,0 V14 H9', 'M13,14 L18,0 L23,14 M14.8,9.5 H21.2', 'M27,0 H31.5 Q36,0 36,3.5 Q36,7 31.5,7 H27 M31.5,7 Q37,7 37,10.5 Q37,14 32,14 H27 M27,0 V14']

def contenu(c, n, fond, plein):
    """Corps du SVG (sans balise <svg>) : fond uni + « A » (+ LAB) pour une toile carrée de n, arrondi plein ou nul."""
    taille = 0.40 if c['lab'] else 0.46            # largeur du « A » en fraction de la toile
    dy = -0.055 if c['lab'] else 0.0                # le « A » monte pour laisser la place à LAB
    k = taille * n / 72.0
    ox = n / 2 - 50 * k; oy = n / 2 - 50 * k + dy * n
    rx = 0 if plein else n * 0.22
    out = [f'<rect width="{n}" height="{n}" rx="{rx:.1f}" fill="{c["fond"]}"/>']
    out.append(f'<path fill="{c["lettre"]}" fill-rule="evenodd" transform="translate({ox:.2f} {oy:.2f}) scale({k:.4f})" '
               f'd="M{A_EXT.replace(" ", " L")} Z M{A_TROU.replace(" ", " L")} Z"/>')
    if c['lab']:
        w, h = 0.31 * n, 0.105 * n; cx, cy = n / 2, n / 2 + 0.215 * n
        out.append(f'<rect x="{cx - w / 2:.1f}" y="{cy - h / 2:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{h / 2:.1f}" fill="{c["cartouche"]}"/>')
        kk = (h * 0.52) / 14.0; lx = cx - 37 * kk / 2 - 0 ; ly = cy - 7 * kk
        out.append(f'<g transform="translate({lx:.2f} {ly:.2f}) scale({kk:.4f})" fill="none" stroke="{c["texte"]}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">'
                   + ''.join(f'<path d="{d}"/>' for d in LAB) + '</g>')
    return ''.join(out)

def svg(c, n=512, plein=False):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n} {n}" width="{n}" height="{n}">{contenu(c, n, c["fond"], plein)}</svg>\n'

def png(texte_svg, n):
    r = subprocess.run(['rsvg-convert', '-w', str(n), '-h', str(n)], input=texte_svg.encode(), capture_output=True, check=True)
    return Image.open(io.BytesIO(r.stdout)).convert('RGBA')

for site, c in SITES.items():
    sortie = os.path.join(racine, 'public', c['dossier'])
    shutil.rmtree(sortie, ignore_errors=True); os.makedirs(sortie)
    ecrire = lambda nom, t: open(os.path.join(sortie, nom), 'w', encoding='utf8').write(t)
    ecrire('favicon.svg', svg(c, 64, plein=False).replace('<rect width="64" height="64" rx="14.1"', '<rect width="64" height="64" rx="14"'))
    ecrire('logo.svg', svg(c, 64, plein=False))
    for n in (192, 512):
        png(svg(c, 512, plein=False), n).save(os.path.join(sortie, f'icon-{n}.png'), optimize=True)
        png(svg(c, 512, plein=True), n).convert('RGB').save(os.path.join(sortie, f'icon-maskable-{n}.png'), optimize=True)
    png(svg(c, 512, plein=True), 180).convert('RGB').save(os.path.join(sortie, 'apple-touch-icon.png'), optimize=True)
    for n in (16, 32):
        png(svg(c, 512, plein=False), n).save(os.path.join(sortie, f'favicon-{n}.png'), optimize=True)
    png(svg(c, 512, plein=False), 256).save(os.path.join(sortie, 'favicon.ico'), format='ICO', sizes=[(16, 16), (32, 32), (48, 48)])
    print(site, '→', sortie)
