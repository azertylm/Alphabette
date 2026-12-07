#!/usr/bin/env python3
"""Fabrique les éditions des Tomes 1 à 3 du Cycle du Caillou Bleu (Valentin Richaud) à partir des HTML d'auteur.

Entrée  : scripts/livres/tomes123/sources/tome{1,2,3}.html (éditions HTML autonomes fournies par l'auteur)
Sortie  : public/le-cycle-du-caillou-bleu/tome-N/ : HTML autonome, PDF A5, PDF A4, ePub 3, couverture-tomeN.jpg
          (Tome 3 : couverture extraite du HTML ; Tomes 1 et 2 : couverture sobre composée)
Usage   : python3 -I scripts/livres/tomes123/construire.py [1 2 3]
Outils  : google-chrome (PDF + couverture), pandoc (ePub).
"""
import base64, pathlib, re, shutil, subprocess, sys, tempfile
ICI = pathlib.Path(__file__).resolve().parent
RACINE = ICI.parents[2]
BASE = RACINE / 'public' / 'le-cycle-du-caillou-bleu'
TOMES = {
  1: dict(titre='Le Miracle du Caillou Bleu', nom='Le_Miracle_du_Caillou_Bleu', html='le_miracle_du_caillou_bleu_tome1.html'),
  2: dict(titre='Le retour est un aller simple', nom='Le_retour_est_un_aller_simple', html='le_retour_est_un_aller_simple_tome2.html'),
  3: dict(titre='La clé de l’autre', nom='La_cle_de_l_autre', html='la_cle_de_l_autre_tome3.html'),
}
CHROME = shutil.which('google-chrome') or shutil.which('chromium')
ANTI = 'html{zoom:1!important}'

def chrome(*a):
    subprocess.run([CHROME, '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-pdf-header-footer', *a],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=300)

def couverture(n, t, dest, src):
    fournie = ICI / 'assets' / f'couverture-tome{n}.jpg'
    if fournie.exists(): shutil.copyfile(fournie, dest); return
    m = re.search(r'data:image/jpeg;base64,([A-Za-z0-9+/=]+)', src)
    from PIL import Image
    if m:
        tmp = dest.with_suffix('.tmp.jpg'); tmp.write_bytes(base64.b64decode(m.group(1)))
        im = Image.open(tmp).convert('RGB'); tmp.unlink()
        im = im.resize((1333, round(im.height * 1333 / im.width)), Image.LANCZOS); im.save(dest, 'JPEG', quality=86, optimize=True, progressive=True)
        return
    with tempfile.TemporaryDirectory() as d:
        f = pathlib.Path(d) / 'c.html'
        f.write_text(f'''<!doctype html><meta charset="utf-8"><style>
html,body{{margin:0;width:1333px;height:1999px;overflow:hidden}}
body{{background:radial-gradient(ellipse at 50% 28%,#2b4a6b 0%,#14243a 62%,#0b1524 100%);color:#f6efdf;font-family:Georgia,'Times New Roman',serif;text-align:center;position:relative}}
.k{{position:absolute;top:210px;left:0;right:0;font-size:46px;letter-spacing:.28em;text-transform:uppercase;color:#d9c68f}}
h1{{position:absolute;top:520px;left:120px;right:120px;margin:0;font-size:168px;line-height:1.08;font-weight:400}}
.l{{position:absolute;top:1160px;left:50%;width:240px;margin-left:-120px;border-top:4px solid #d9c68f}}
.a{{position:absolute;bottom:200px;left:0;right:0;font-size:78px;letter-spacing:.04em;white-space:nowrap}}
.s{{position:absolute;bottom:330px;left:0;right:0;font-size:46px;color:#d9c68f}}</style>
<div class="k">Le Cycle du Caillou Bleu</div><h1>{t}</h1><div class="l"></div><div class="s">Tome {n}</div><div class="a">Valentin Richaud</div>''', encoding='utf8')
        png = pathlib.Path(d) / 'c.png'
        chrome('--window-size=1333,1999', f'--screenshot={png}', f.as_uri())
        Image.open(png).convert('RGB').save(dest, 'JPEG', quality=86, optimize=True, progressive=True)

def pdf(src, dest, fmt):
    marges = {'A5': '16mm 14mm 19mm 14mm', 'A4': '22mm 22mm 26mm 22mm'}[fmt]
    css = f'<style>@page{{size:{fmt};margin:{marges}}}{ANTI}</style>'
    with tempfile.TemporaryDirectory() as d:
        f = pathlib.Path(d) / 'p.html'
        f.write_text(src.replace('</head>', css + '</head>', 1), encoding='utf8')
        chrome(f'--print-to-pdf={dest}', '--generate-pdf-document-outline', f.as_uri())

def epub(src, dest, t, cov):
    with tempfile.TemporaryDirectory() as d:
        d = pathlib.Path(d)
        from bs4 import BeautifulSoup
        soup = BeautifulSoup(re.sub(r'data:image/[a-z]+;base64,[A-Za-z0-9+/=]+', '', src), 'html.parser')
        for x in soup(['script', 'style', 'header', 'nav', 'button', 'img', 'svg', 'noscript', 'h1']): x.decompose()
        for x in soup.select('.cover,[class*=toolbar],[class*=barre],[class*=sommaire],[id*=sommaire],[class*=toc],[id*=toc],[class*=sidebar],[id*=drawer]'): x.decompose()
        for x in soup.find_all(['section', 'main', 'div', 'article', 'span']):
            if x.name == 'span' or x.name in ('section', 'main', 'article') or not x.get('class') or True: x.unwrap()
        vus = set()
        for x in soup.find_all(id=True):
            if x['id'] in vus: del x['id']
            else: vus.add(x['id'])
        for a in soup.find_all('a'):
            if (a.get('href') or '').startswith('#') or not a.get('href'): a.unwrap()
        for x in soup.find_all(True):
            for k in list(x.attrs):
                if k in ('onclick', 'style', 'class') or k.startswith('data-'): del x[k]
        for x in soup.find_all(True):
            if x.get('id'): del x['id']
        for x in reversed(soup.find_all(['h2', 'h3', 'h4'])): x.name = {'h2': 'h1', 'h3': 'h2', 'h4': 'h3'}[x.name]
        (d / 'e.html').write_text(str(soup), encoding='utf8')
        subprocess.run(['pandoc', str(d / 'e.html'), '-f', 'html-auto_identifiers', '-t', 'epub3', '-o', str(dest), '--metadata', f'title={t}',
                        '--metadata', 'author=Valentin Richaud', '--metadata', 'lang=fr', '--epub-cover-image', str(cov),
                        '--toc', '--toc-depth=2', '--split-level=1'], check=True)

def maj_fiche_tailles(n, sortie, noms):
    pass

def main(sel):
    for n in sel:
        T = TOMES[n]; src = (ICI / 'sources' / f'tome{n}.html').read_text(encoding='utf8')
        out = BASE / f'tome-{n}'; out.mkdir(parents=True, exist_ok=True)
        (out / T['html']).write_text(src, encoding='utf8')
        cov = out / f'couverture-tome{n}.jpg'; couverture(n, T['titre'], cov, src)
        pdf(src, out / f"{T['nom']}_A5.pdf", 'A5'); pdf(src, out / f"{T['nom']}_A4.pdf", 'A4')
        epub(src, out / f"{T['nom']}_Tome{n}.epub", T['titre'], cov)
        for p in sorted(out.iterdir()): print(n, f'{p.stat().st_size // 1024:6d} Ko', p.name)

if __name__ == '__main__':
    main([int(a) for a in sys.argv[1:]] or [1, 2, 3])
