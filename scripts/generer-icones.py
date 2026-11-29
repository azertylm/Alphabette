#!/usr/bin/env python3
"""
Génère les icônes PWA d'alphabette.fr et alphabette.eu depuis le « A » mécanique.
Source : assets/alphabette-a-mecanique.jpg (2048 × 2048) — pour changer d'icône, remplacer ce fichier puis :
    python3 scripts/generer-icones.py
Sortie : public/icons/ (icon-192, icon-512, icon-maskable-512, apple-touch-icon, favicon-16/32, favicon.ico).
Les coins blancs du cadre arrondi sont écartés ; l'icône « maskable » garde le « A » dans la zone de sécurité (80 %).
"""
from PIL import Image, ImageFilter
import os
racine = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = Image.open(os.path.join(racine, 'assets', 'alphabette-a-mecanique.jpg')).convert('RGB')
m = int(src.width * 0.082)
art = src.crop((m, m, src.width - m, src.width - m))
sortie = os.path.join(racine, 'public', 'icons'); os.makedirs(sortie, exist_ok=True)
def sz(im, n): return im.resize((n, n), Image.LANCZOS)
def composer(n, echelle):
    fond = sz(art, n).filter(ImageFilter.GaussianBlur(n * 0.05))
    k = int(n * echelle); fond.paste(sz(art, k), ((n - k) // 2, (n - k) // 2)); return fond
composer(512, 0.90).save(os.path.join(sortie, 'icon-512.png'), optimize=True)
composer(192, 0.90).save(os.path.join(sortie, 'icon-192.png'), optimize=True)
composer(180, 0.92).save(os.path.join(sortie, 'apple-touch-icon.png'), optimize=True)
composer(512, 0.62).save(os.path.join(sortie, 'icon-maskable-512.png'), optimize=True)
sz(art, 32).save(os.path.join(sortie, 'favicon-32.png'), optimize=True)
sz(art, 16).save(os.path.join(sortie, 'favicon-16.png'), optimize=True)
sz(art, 256).save(os.path.join(sortie, 'favicon.ico'), format='ICO', sizes=[(16, 16), (32, 32), (48, 48)])
print('Icônes écrites dans', sortie)
