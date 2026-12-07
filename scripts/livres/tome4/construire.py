#!/usr/bin/env python3
"""Fabrique les éditions du Tome 4 « Se parler dans le noir » (Cycle du Caillou Bleu, Valentin Richaud).

Entrée  : scripts/livres/tome4/tome4.json (texte nettoyé par nettoyer.py), assets/fond-couverture.jpg
Sortie  : public/le-cycle-du-caillou-bleu/tome-4/
            se_parler_dans_le_noir_tome4.html   (édition HTML autonome, zéro requête externe)
            Se_parler_dans_le_noir_A5.pdf       (148 x 210 mm)
            Se_parler_dans_le_noir_A4.pdf       (210 x 297 mm)
            Se_parler_dans_le_noir_Tome4.epub   (ePub 3)
Couverture : si scripts/livres/tome4/assets/couverture-finale.(jpg|png) existe (illustration aquarelle finale,
            titre et nom d'auteur inclus), elle est utilisée telle quelle ; sinon une couverture sobre est composée.
            qr-tome4.png (QR code PNG net, jamais SVG seul) et couverture-tome4.jpg

Usage : python3 -I scripts/livres/tome4/construire.py
Outils : google-chrome (impression PDF + couverture), pandoc (ePub), segno (QR), pypdf, opencv (contrôle du QR).
Le nom « Valentin Richaud » est toujours sur une seule ligne (espace insécable + white-space:nowrap).
"""
import base64, html, json, pathlib, re, shutil, subprocess, sys, tempfile

ICI = pathlib.Path(__file__).resolve().parent
RACINE = ICI.parents[2]
SORTIE = RACINE / 'public' / 'le-cycle-du-caillou-bleu' / 'tome-4'
POLICE = RACINE / 'public' / 'assets' / 'fonts' / 'source-serif-4-latin-hZJW1gb8tc.woff2'
URL = 'https://alphabette.fr/le-cycle-du-caillou-bleu/tome-4'
FICHIERS = {'html': 'se_parler_dans_le_noir_tome4.html', 'A5': 'Se_parler_dans_le_noir_A5.pdf',
            'A4': 'Se_parler_dans_le_noir_A4.pdf', 'epub': 'Se_parler_dans_le_noir_Tome4.epub'}
COUVERTURE_FINALE = [p for p in (ICI / 'assets' / 'couverture-finale.jpg', ICI / 'assets' / 'couverture-finale.png') if p.exists()]
M = json.load(open(ICI / 'tome4.json', encoding='utf8'))
TITRE = M['titre']
TITRE_SANS_DEBUT = re.sub(r'\s+', ' ', TITRE)
ACCENT = '#2f6f8f'   # l'unique accent du Tome 4 (aussi data-accent des pages du site)

def b64(p): return base64.b64encode(pathlib.Path(p).read_bytes()).decode()
def esc(t): return html.escape(t, quote=True)

def vr(h):
    """« Valentin Richaud » toujours sur une seule ligne, sans césure."""
    return re.sub(r'Valentin[  ]+Richaud', '<span class="vr">Valentin&nbsp;Richaud</span>', h)

# ---------------------------------------------------------------- QR code PNG
def faire_qr(dest):
    import segno, cv2
    q = segno.make(URL, error='m', micro=False)
    q.save(str(dest), kind='png', scale=24, border=4, dark='#000000', light='#ffffff')
    lu = cv2.QRCodeDetector().detectAndDecode(cv2.imread(str(dest)))[0]
    assert lu == URL, f'QR illisible : {lu!r}'
    return dest

# ---------------------------------------------------------------- Chrome
def chrome(*args):
    cmd = ['google-chrome', '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
           '--allow-file-access-from-files', '--virtual-time-budget=20000', *args]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
    if r.returncode not in (0,):
        sys.stderr.write(r.stderr[-1500:])
        raise SystemExit('chrome a échoué')

def couverture_depuis_finale(src, dest):
    from PIL import Image
    im = Image.open(src).convert('RGB')
    im = im.resize((1333, round(im.height * 1333 / im.width)), Image.LANCZOS)
    im.save(dest, 'JPEG', quality=86, optimize=True, progressive=True)
    return dest

def faire_couverture(tmp, dest):
    if COUVERTURE_FINALE:
        return couverture_depuis_finale(COUVERTURE_FINALE[0], dest)
    fond = ICI / 'assets' / 'fond-couverture.jpg'
    page = tmp / 'couv.html'
    page.write_text(f'''<!doctype html><meta charset="utf-8"><style>
@font-face{{font-family:SS4;src:url(file://{POLICE});font-weight:200 900}}
html,body{{margin:0;width:1333px;height:1999px;overflow:hidden}}
body{{background:url(file://{fond}) center/cover;font-family:SS4,Georgia,serif;color:#25323d;text-align:center;position:relative}}
.k{{position:absolute;top:150px;left:0;right:0;font-size:34px;letter-spacing:.32em;text-transform:uppercase;color:{ACCENT}}}
h1{{position:absolute;top:240px;left:110px;right:110px;margin:0;font-size:150px;line-height:1.12;font-weight:600}}
.a{{position:absolute;bottom:170px;left:0;right:0;font-size:58px;letter-spacing:.06em}}
.vr{{white-space:nowrap}}.t{{position:absolute;bottom:260px;left:0;right:0;font-size:30px;letter-spacing:.28em;text-transform:uppercase;color:#8a5d2c}}
</style><div class="k">Le Cycle du Caillou Bleu</div><h1>{esc(TITRE)}</h1>
<div class="t">Tome 4</div><div class="a"><span class="vr">Valentin&nbsp;Richaud</span></div>''', encoding='utf8')
    png = tmp / 'couv.png'
    chrome(f'--screenshot={png}', '--window-size=1333,1999', page.as_uri())
    from PIL import Image
    im = Image.open(png).convert('RGB').crop((0, 0, 1333, 1999))
    im.save(dest, 'JPEG', quality=84, optimize=True, progressive=True)
    return dest

# ---------------------------------------------------------------- corps commun
SECTIONS = M['sections']
def ident(s, n):
    k = s['kind']
    if k == 'chapitre': return f'ch{n}'
    return {'postface': 'postface', 'atelier': 'atelier', 'annexe': 'annexe', 'cloture': 'cloture'}.get(k, f'annexe-ch{n}')

def corps(qr_src, *, h2='h2', pour_epub=False):
    """HTML des sections. qr_src : adresse de l'image PNG du QR."""
    out, nch, nan = [], 0, 0
    for s in SECTIONS:
        k, t, e, h = s['kind'], esc(s['titre']), esc(s['etiquette']), s['html']
        if k == 'chapitre':
            nch += 1
            out.append(f'<section class="chap" id="ch{nch}"><p class="etq">{e}</p><h2>{t}</h2>\n{h}\n</section>')
        elif k == 'postface':
            out.append(f'<section class="post" id="postface"><h2>{t}</h2>\n{h}\n</section>')
        elif k == 'atelier':
            ps = h.split('\n')
            qr = (f'<figure class="qr"><img src="{qr_src}" width="300" height="300" alt="QR code vers {URL}">'
                  f'<figcaption>Scannez pour ouvrir la page du Tome 4</figcaption></figure>')
            out.append(f'<section class="atelier" id="atelier"><h2>{t}</h2>\n{ps[0]}\n{qr}\n' + '\n'.join(ps[1:]) + '\n</section>')
        elif k == 'annexe':
            out.append(f'<section class="annexe" id="annexe"><p class="etq">{e}</p><h2>{t}</h2>\n{h}\n')
        elif k == 'annexe-chapitre':
            nan += 1
            out.append(f'<div class="annexe-ch" id="annexe-ch{nan}"><p class="etq">{e}</p><h3>{t}</h3>\n{h}\n</div>')
        elif k == 'cloture':
            out.append('</section>\n' if (out and not out[-1].endswith('</section>')) else '')
            out.append(f'<section class="cloture" id="cloture"><h2>{t}</h2>\n{h}\n</section>')
    return vr('\n'.join(out))

def sommaire():
    """Entrées (id, étiquette, titre, niveau) dans l'ordre du livre."""
    r, nch, nan = [], 0, 0
    for s in SECTIONS:
        k = s['kind']
        if k == 'chapitre': nch += 1; r.append((f'ch{nch}', s['etiquette'], s['titre'], 1))
        elif k == 'postface': r.append(('postface', 'Postface', s['titre'], 2))
        elif k == 'atelier': r.append(('atelier', 'Atelier lecteur', s['titre'], 2))
        elif k == 'annexe': r.append(('annexe', 'Annexe', s['titre'], 2))
        elif k == 'annexe-chapitre': nan += 1; r.append((f'annexe-ch{nan}', s['etiquette'], s['titre'], 3))
        elif k == 'cloture': r.append(('cloture', 'Clôture', s['titre'], 2))
    return r

def liste_sommaire(pages=None):
    lignes, groupe = [], None
    for ident_, etq, titre, niv in sommaire():
        g = 'Le récit' if niv == 1 else 'Après le récit'
        if g != groupe:
            if groupe: lignes.append('</ul>')
            lignes.append(f'<p class="grp">{g}</p><ul class="som">'); groupe = g
        pg = f'<span class="pg">{pages.get(ident_, "")}</span>' if pages is not None else ''
        lignes.append(f'<li class="n{niv}"><a href="#{ident_}"><span class="et">{esc(etq)}</span> <span class="ti">{esc(titre)}</span>{pg}</a></li>')
    lignes.append('</ul>')
    return '\n'.join(lignes)

COUV_TXT = f'''<p class="kicker">Le Cycle du Caillou Bleu — Tome 4</p>
<h1>{esc(TITRE)}</h1>
<p class="auteur">{vr(M['auteur'])}</p>
<p class="epigraphe">{esc(M['epigraphe'])}</p>
<p class="edition">{esc(M['edition'])}</p>'''

# ---------------------------------------------------------------- édition HTML autonome
CSS_ECRAN = f'''
:root{{--t:1;--fond:#faf6ef;--encre:#24303a;--doux:#5b6770;--trait:#ddd3c3;--accent:{ACCENT};--accent-vif:{ACCENT};--carte:#fffdf8}}
:root[data-ab-theme="nuit"]{{--fond:#10161d;--encre:#e3e8ec;--doux:#9aa7b1;--trait:#26323d;--accent-vif:color-mix(in oklab,var(--accent) 55%,#fff);--carte:#161e27}}
*{{box-sizing:border-box}}
html{{font-size:calc(100% * var(--t));-webkit-text-size-adjust:100%;scroll-behavior:smooth}}
body{{margin:0;background:var(--fond);color:var(--encre);font-family:'Source Serif 4',Georgia,'Times New Roman',serif;font-size:1.125rem;line-height:1.75;overflow-wrap:anywhere}}
.vr{{white-space:nowrap;hyphens:none;overflow-wrap:normal}}
a{{color:var(--accent-vif)}}
.outils{{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:4px;justify-content:center;padding:6px;background:var(--fond);border-bottom:1px solid var(--trait)}}
.outils button,.outils a.btn{{min-width:48px;min-height:48px;padding:0 9px;border:1px solid var(--trait);border-radius:12px;background:var(--carte);color:var(--encre);font:600 .9rem/1 system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}}
.outils button:focus-visible,.outils a.btn:focus-visible,a:focus-visible{{outline:3px solid var(--accent-vif);outline-offset:2px}}
main{{max-width:40rem;margin:0 auto;padding:0 1.1rem 4rem}}
.couv{{margin:1.5rem auto 2rem;max-width:30rem;aspect-ratio:2/3;background:url(data:image/jpeg;base64,__FOND__) center/cover;border-radius:6px;box-shadow:0 8px 30px rgba(0,0,0,.18);color:#25323d;text-align:center;padding:9% 7%;display:flex;flex-direction:column}}
.couv .kicker{{margin:0;font-size:.58rem;letter-spacing:.18em;text-transform:uppercase;color:{ACCENT}}}
.couv h1{{margin:.9rem 0 0;font-size:clamp(1.6rem,7.4vw,2.6rem);line-height:1.12;font-weight:600}}
.couv .auteur{{margin:auto 0 0;font-size:1.2rem;letter-spacing:.05em}}
.couv .epigraphe,.couv .edition{{display:none}}
.entree{{text-align:center;margin:0 0 2.2rem}}
.entree .epigraphe{{font-style:italic;font-size:1.05em;margin:1.2rem auto;max-width:30rem}}
.entree .edition{{color:var(--doux);font-size:.9rem}}
.entree h1,.entree .kicker,.entree .auteur{{display:none}}
nav.toc{{background:var(--carte);border:1px solid var(--trait);border-radius:14px;padding:1rem 1.1rem;margin:0 0 3rem}}
nav.toc h2{{margin:.2rem 0 .6rem}}
.grp{{margin:1rem 0 .2rem;font:600 .8rem system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--doux)}}
ul.som{{list-style:none;margin:0;padding:0}}
ul.som a{{display:block;padding:.55rem .3rem;min-height:48px;text-decoration:none;color:var(--encre);border-bottom:1px solid var(--trait)}}
ul.som .et{{font:600 .78rem system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--accent-vif);display:block}}
ul.som .n3{{margin-left:1rem}}ul.som .n3 a{{font-size:.95em}}
h2{{font-size:1.7rem;line-height:1.25;margin:.2rem 0 1.4rem;font-weight:600}}
h3{{font-size:1.3rem;margin:.2rem 0 1rem}}
.etq{{margin:0;font:600 .8rem system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:var(--accent-vif)}}
section{{margin:0 0 4rem;scroll-margin-top:70px}}
.chap{{padding-top:2rem;border-top:1px solid var(--trait)}}
section p,.annexe-ch p{{margin:0 0 1.15em}}
p.sep{{text-align:center;color:var(--accent-vif);letter-spacing:.2em;margin:2em 0}}
.annexe-ch{{margin:2.2rem 0;scroll-margin-top:70px}}
figure.qr{{text-align:center;margin:1.5rem 0}}
figure.qr img{{width:min(240px,70%);height:auto;image-rendering:pixelated;image-rendering:crisp-edges;background:#fff;padding:10px;border-radius:8px}}
figure.qr figcaption{{font:.85rem system-ui,sans-serif;color:var(--doux);margin-top:.4rem}}
.cloture{{font-size:.98em}}
.pied{{text-align:center;color:var(--doux);font:.85rem system-ui,sans-serif;margin-top:3rem}}
@media print{{:root{{--fond:#fff;--encre:#000;--t:1}}html{{font-size:11pt}}.outils{{display:none}}.couv{{box-shadow:none;break-after:page}}section{{break-inside:auto}}.chap{{break-before:page;border:0}}nav.toc{{break-after:page}}a{{color:inherit}}}}
'''

CSS_COUV_FINALE = '.couv{aspect-ratio:auto;background-size:100% 100%;background-repeat:no-repeat;padding:0;display:block}.couv>*{position:absolute;left:-9999px}.couv::before{content:"";display:block;padding-top:150%}\n'

JS_ECRAN = '''(function(){var r=document.documentElement,K='t4-prefs',E=[.85,1,1.15,1.3,1.5,1.75];
function lire(){try{return JSON.parse(localStorage.getItem(K)||'{}')}catch(e){return{}}}
function ecrire(o){try{localStorage.setItem(K,JSON.stringify(o))}catch(e){}}
var p=lire();if(typeof p.i!=='number'||p.i<0||p.i>=E.length)p.i=1;
if(p.theme!=='nuit'&&p.theme!=='jour')p.theme=(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)?'nuit':'jour';
var bn=document.getElementById('bn');
function appliquer(){r.style.setProperty('--t',E[p.i]);r.setAttribute('data-ab-theme',p.theme);
 bn.textContent=p.theme==='nuit'?'Jour':'Nuit';bn.setAttribute('aria-pressed',p.theme==='nuit');ecrire(p)}
document.getElementById('bm').onclick=function(){p.i=Math.max(0,p.i-1);appliquer()};
document.getElementById('bp').onclick=function(){p.i=Math.min(E.length-1,p.i+1);appliquer()};
bn.onclick=function(){p.theme=p.theme==='nuit'?'jour':'nuit';appliquer()};
document.getElementById('bi').onclick=function(){window.print()};
appliquer()})();'''

def html_autonome(qr_png, cover=None):
    fond = b64(cover if COUVERTURE_FINALE else ICI / 'assets' / 'fond-couverture.jpg')
    police = b64(POLICE)
    qr = 'data:image/png;base64,' + b64(qr_png)
    desc = f"{M['sous_titre']} de {M['auteur']} — édition littéraire complète, {M['edition'].split('·')[-1].strip()}."
    return f'''<!doctype html>
<html lang="fr" data-ab-theme="jour">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(TITRE)} — Le Cycle du Caillou Bleu, Tome 4 — Valentin Richaud</title>
<meta name="author" content="Valentin Richaud">
<meta name="description" content="{esc(desc)}">
<meta name="color-scheme" content="light dark">
<style>@font-face{{font-family:'Source Serif 4';font-weight:200 900;font-style:normal;src:url(data:font/woff2;base64,{police}) format('woff2')}}
{CSS_ECRAN.replace('__FOND__', fond)}{CSS_COUV_FINALE if COUVERTURE_FINALE else ''}</style>
</head>
<body>
<nav class="outils" aria-label="Réglages de lecture">
<button id="bm" type="button" aria-label="Réduire la taille du texte">A−</button>
<button id="bp" type="button" aria-label="Agrandir la taille du texte">A+</button>
<button id="bn" type="button" aria-pressed="false">Nuit</button>
<a class="btn" href="#sommaire">Sommaire</a>
<button id="bi" type="button">Imprimer</button>
</nav>
<main>
<header class="couv" role="img" aria-label="Couverture : {esc(TITRE)}, Valentin Richaud">{COUV_TXT}</header>
<div class="entree">{COUV_TXT}</div>
<nav class="toc" id="sommaire" aria-label="Sommaire"><h2>Sommaire</h2>
{liste_sommaire()}
</nav>
{corps(qr)}
<p class="pied">© {vr(M['auteur'])}, 2026 · Écosystème Alphabette — <a href="https://alphabette.fr">alphabette.fr</a> · <a href="https://alphabette.eu">alphabette.eu</a><br>Édition autonome : aucun cookie, aucun traceur, aucune requête externe.</p>
</main>
<script>{JS_ECRAN}</script>
</body>
</html>
'''

# ---------------------------------------------------------------- PDF
def css_pdf(fmt):
    if fmt == 'A5':
        pg, marges, corpspt, inter = '148mm 210mm', '16mm 14mm 19mm 14mm', '10.4pt', '1.5'
        h2s, titre1, etq = '19pt', '30pt', '7.5pt'
    else:
        pg, marges, corpspt, inter = '210mm 297mm', '24mm 24mm 28mm 24mm', '11.6pt', '1.55'
        h2s, titre1, etq = '24pt', '40pt', '8.5pt'
    return f'''
@font-face{{font-family:SS4;src:url(file://{POLICE});font-weight:200 900;font-style:normal}}
@page{{size:{pg};margin:{marges};@bottom-center{{content:counter(page);font:8.5pt SS4,serif;color:#666}}}}
@page:first{{margin:0;@bottom-center{{content:none}}}}
@page titre{{@bottom-center{{content:none}}}}
*{{box-sizing:border-box}}
html{{font:{corpspt}/{inter} SS4,'Source Serif 4',Georgia,serif;color:#1d2730;-webkit-print-color-adjust:exact;print-color-adjust:exact;hyphens:auto}}
body{{margin:0}}
.vr{{white-space:nowrap;hyphens:none}}
.couv-pdf{{page:first;width:100%;height:100vh;margin:0;break-after:page;overflow:hidden}}
.couv-pdf img{{display:block;width:100%;height:100%;object-fit:cover}}
.titre-pdf{{page:titre;break-after:page;text-align:center;padding-top:34%}}
.titre-pdf p{{text-indent:0;text-align:center}}
.titre-pdf .kicker{{font-size:{etq};letter-spacing:.3em;text-transform:uppercase;color:{ACCENT};margin:0 0 1.2em}}
.titre-pdf h1{{font-size:{titre1};line-height:1.12;margin:0 0 .6em;font-weight:600}}
.titre-pdf .auteur{{font-size:1.25em;letter-spacing:.05em;margin:1.6em 0 2.4em}}
.titre-pdf .epigraphe{{font-style:italic;margin:0 8%}}
.titre-pdf .edition{{margin-top:3em;font-size:.85em;color:#555}}
nav.toc{{break-after:page}}
nav.toc h2{{font-size:{h2s};margin:0 0 .8em}}
.grp{{font:600 {etq} SS4,serif;letter-spacing:.18em;text-transform:uppercase;color:#666;margin:1.4em 0 .3em}}
ul.som{{list-style:none;margin:0;padding:0}}
ul.som li{{margin:0}}
ul.som a{{display:flex;gap:.5em;color:inherit;text-decoration:none;padding:.22em 0}}
ul.som .et{{font-weight:600;color:{ACCENT};min-width:7.5em}}
ul.som .ti{{flex:1}}ul.som .pg{{font-variant-numeric:tabular-nums}}
ul.som .n3{{margin-left:1.2em;font-size:.93em}}
h2{{font-size:{h2s};line-height:1.2;font-weight:600;margin:0 0 1.1em}}
h2,h3,.etq,.titre-pdf h1{{hyphens:none}}
h3{{font-size:1.18em;margin:1.8em 0 .5em;break-after:avoid}}
.etq{{font:600 {etq} SS4,serif;letter-spacing:.22em;text-transform:uppercase;color:{ACCENT};margin:0 0 .5em;break-after:avoid}}
.chap,.post,.atelier,.annexe,.cloture{{break-before:page}}
.chap{{padding-top:18%}}
.post,.atelier,.cloture{{padding-top:8%}}
section p,.annexe-ch p{{margin:0;text-indent:1.3em;text-align:justify;orphans:3;widows:3}}
section h2+p,section .etq+h2+p,.annexe-ch h3+p,p.sep+p{{text-indent:0}}
p.sep{{text-indent:0;text-align:center;color:{ACCENT};margin:1.1em 0;letter-spacing:.2em}}
.atelier p,.cloture p,.post p,.annexe>p{{text-indent:0;margin:0 0 .8em;text-align:left}}
p.lien-direct{{word-break:break-all;font-size:.9em}}
figure.qr{{text-align:center;margin:1.2em 0;break-inside:avoid}}
figure.qr img{{width:34mm;height:34mm;image-rendering:pixelated;image-rendering:crisp-edges}}
figure.qr figcaption{{font-size:.8em;color:#555}}
a{{color:inherit;text-decoration:none}}
.atelier a{{color:{ACCENT};text-decoration:underline}}
.pied{{text-align:center;font-size:.8em;color:#555;margin-top:2em;text-indent:0}}
'''

def html_pdf(fmt, qr_png, cover, pages=None):
    qr = pathlib.Path(qr_png).as_uri()
    return f'''<!doctype html><html lang="fr"><head><meta charset="utf-8">
<title>{esc(TITRE)} — Le Cycle du Caillou Bleu, Tome 4 — Valentin Richaud</title>
<meta name="author" content="Valentin Richaud"><style>{css_pdf(fmt)}</style></head><body>
<div class="couv-pdf"><img src="{pathlib.Path(cover).as_uri()}" alt="Couverture : {esc(TITRE)}, Valentin Richaud"></div>
<section class="titre-pdf">{COUV_TXT}</section>
<nav class="toc" id="sommaire"><h2>Sommaire</h2>
{liste_sommaire(pages if pages is not None else {})}
</nav>
{corps(qr)}
<p class="pied">© {vr(M['auteur'])}, 2026 · alphabette.fr · alphabette.eu</p>
</body></html>'''

def texte_pages(pdf):
    from pypdf import PdfReader
    return [re.sub(r'\s+', ' ', (p.extract_text() or '').replace(' ', ' ')) for p in PdfReader(str(pdf)).pages]

def faire_pdf(fmt, tmp, qr_png, cover, dest):
    def rendre(pages, nom):
        f = tmp / f'{nom}.html'; f.write_text(html_pdf(fmt, qr_png, cover, pages), encoding='utf8')
        p = tmp / f'{nom}.pdf'
        chrome('--no-pdf-header-footer', '--generate-pdf-document-outline', f'--print-to-pdf={p}', f.as_uri())
        return p
    p1 = rendre({}, f'{fmt}-1')
    tx = [re.sub(r'\s+', '', t).lower().replace('’', "'").replace('\u02bc', "'") for t in texte_pages(p1)]
    idx_toc = next(i for i, t in enumerate(tx) if 'sommaire' in t and 'chapitre1' in t and 'chapitre2' in t)
    pages, ptr = {}, idx_toc + 1
    for ident_, etq, titre, niv in sommaire():
        cle_t = re.sub(r'\s+', '', titre).lower().replace('’', "'")
        cle_e = re.sub(r'\s+', '', etq).lower()
        exige_etq = niv in (1, 3) or ident_ == 'annexe'
        for i in range(ptr, len(tx)):
            if cle_t in tx[i] and (not exige_etq or cle_e in tx[i]):
                pages[ident_] = i + 1; ptr = i; break
        else:
            pages[ident_] = ''
    p2 = rendre(pages, f'{fmt}-2')
    # métadonnées
    from pypdf import PdfReader, PdfWriter
    w = PdfWriter(clone_from=str(p2))
    w.add_metadata({'/Title': f"{TITRE} — Le Cycle du Caillou Bleu, Tome 4", '/Author': 'Valentin Richaud',
                    '/Subject': f"{M['sous_titre']} — {M['edition']}", '/Keywords': 'Cycle du Caillou Bleu, Tome 4, Valentin Richaud, Alphabette'})
    w.add_metadata({'/Creator': 'Alphabette — scripts/livres/tome4/construire.py'})
    with open(dest, 'wb') as f: w.write(f)
    return pages

# ---------------------------------------------------------------- ePub 3
CSS_EPUB = f'''
body{{font-family:serif;line-height:1.5;margin:0 4%}}
h1{{font-size:1.6em;margin:1.6em 0 1em;text-align:center;line-height:1.2;page-break-before:always}}
h2{{font-size:1.2em;margin:1.8em 0 .6em;line-height:1.25}}
p{{margin:0;text-indent:1.2em;text-align:justify;orphans:2;widows:2}}
h1+p,h2+p,p.sep+p,p.etq+p{{text-indent:0}}
p.sep{{text-align:center;text-indent:0;margin:1.1em 0}}
p.etq{{text-indent:0;text-align:center;font-size:.75em;letter-spacing:.2em;text-transform:uppercase;margin:2.2em 0 .2em}}
.vr{{white-space:nowrap;hyphens:none;-epub-hyphens:none}}
section.atelier p,section.cloture p,section.post p{{text-indent:0;margin:0 0 .8em;text-align:left}}
figure.qr{{text-align:center;margin:1em 0}}figure.qr img{{width:9em;height:9em;image-rendering:pixelated}}figure.qr figcaption{{font-size:.8em}}
p.lien-direct{{word-break:break-all}}
'''

def faire_epub(tmp, qr_png, cover, dest):
    tr = tmp / 'epub'; tr.mkdir()
    shutil.copy(qr_png, tr / 'qr-tome4.png'); shutil.copy(cover, tr / 'couverture.jpg')
    (tr / 'epub.css').write_text(CSS_EPUB, encoding='utf8')
    # un <h1> par partie ; les chapitres de l'annexe sont des <h2> dans le <h1> « Annexe »
    sec, nch, nan, parts = SECTIONS, 0, 0, []
    for s in sec:
        k, t, e, h = s['kind'], esc(s['titre']), esc(s['etiquette']), s['html']
        if k == 'chapitre':
            nch += 1; parts.append(f'<h1 id="ch{nch}">{e} — {t}</h1>\n<section class="chap">\n{h}\n</section>')
        elif k == 'postface':
            parts.append(f'<h1 id="postface">Postface — {t}</h1>\n<section class="post">\n{h}\n</section>')
        elif k == 'atelier':
            ps = h.split('\n')
            qr = f'<figure class="qr"><img src="qr-tome4.png" alt="QR code vers {URL}"/><figcaption>Scannez pour ouvrir la page du Tome 4</figcaption></figure>'
            parts.append(f'<h1 id="atelier">Atelier lecteur — {t}</h1>\n<section class="atelier">\n{ps[0]}\n{qr}\n' + '\n'.join(ps[1:]) + '\n</section>')
        elif k == 'annexe':
            parts.append(f'<h1 id="annexe">Annexe — {t}</h1>\n<section class="annexe">\n{h}')
        elif k == 'annexe-chapitre':
            nan += 1; parts.append(f'<h2 id="annexe-ch{nan}">{e} — {t}</h2>\n{h}')
        elif k == 'cloture':
            parts.append('</section>')
            parts.append(f'<h1 id="cloture">{t}</h1>\n<section class="cloture">\n{h}\n</section>')
    entree = (f'<h1 id="entree">Le Cycle du Caillou Bleu — Tome 4</h1>\n<p class="sep">✦ &nbsp; ✦ &nbsp; ✦</p>\n'
              f'<p style="text-align:center;text-indent:0;font-style:italic">{esc(M["epigraphe"])}</p>\n'
              f'<p style="text-align:center;text-indent:0;font-size:.85em">{esc(M["edition"])}</p>')
    (tr / 'livre.html').write_text('<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>x</title></head><body>\n' + vr(entree + '\n' + '\n'.join(parts)) + '\n</body></html>', encoding='utf8')
    meta = f'''---
title: "{TITRE.replace('"', '')}"
subtitle: "Le Cycle du Caillou Bleu — Tome 4"
author: "Valentin Richaud"
lang: fr-FR
date: "2026-12-07"
publisher: "Alphabette"
rights: "© Valentin Richaud, 2026"
identifier:
  - scheme: URI
    text: "{URL}"
description: "{M['sous_titre']} — {M['edition']}"
...
'''
    (tr / 'meta.yaml').write_text(meta, encoding='utf8')
    subprocess.run(['pandoc', 'livre.html', '-f', 'html', '-t', 'epub3', '-o', str(dest), '--metadata-file=meta.yaml',
                    '--css=epub.css', '--epub-cover-image=couverture.jpg', '--toc', '--toc-depth=2', '--split-level=1',
                    '--resource-path=.'], cwd=tr, check=True)
    return dest

def taille_lisible(o):
    return f'{o/1024:.0f} Ko' if o < 1024*1024 else f'{o/1024/1024:.1f} Mo'.replace('.', ',')

def maj_fiche():
    f = SORTIE / 'index.html'
    h = f.read_text(encoding='utf8')
    def rempl(m):
        p = SORTIE / m.group(1)
        return f'<span class="taille" data-fichier="{m.group(1)}">{taille_lisible(p.stat().st_size)}</span>'
    h2 = re.sub(r'<span class="taille" data-fichier="([^"]+)">[^<]*</span>', rempl, h)
    if h2 != h: f.write_text(h2, encoding='utf8')

# ---------------------------------------------------------------- main
def main():
    SORTIE.mkdir(parents=True, exist_ok=True)
    for ancien in SORTIE.glob('les-vivants-s-affrontent-ou-pas-tome4*'): ancien.unlink()
    with tempfile.TemporaryDirectory() as t:
        tmp = pathlib.Path(t)
        qr = faire_qr(SORTIE / 'qr-tome4.png')
        cover = faire_couverture(tmp, SORTIE / 'couverture-tome4.jpg')
        (SORTIE / FICHIERS['html']).write_text(html_autonome(qr, cover), encoding='utf8')
        for fmt in ('A5', 'A4'):
            pg = faire_pdf(fmt, tmp, qr, cover, SORTIE / FICHIERS[fmt])
            print(fmt, 'sommaire →', pg)
        faire_epub(tmp, qr, cover, SORTIE / FICHIERS['epub'])
    maj_fiche()
    for p in sorted(SORTIE.iterdir()): print(f'{p.stat().st_size/1024:8.0f} Ko  {p.name}')

if __name__ == '__main__':
    main()
