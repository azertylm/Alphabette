#!/usr/bin/env python3
"""Nettoie l'export HTML Google Docs du Tome 4 en un corps HTML sémantique (corps.html).
Usage : python3 -I nettoyer.py <export.html> <sortie-corps.html>
Le corps contient : <section data-bloc="..."> avec titres, paragraphes, <em>/<strong>. Aucune image, aucun lien Google."""
import re, sys, html
from bs4 import BeautifulSoup, NavigableString

src, out = sys.argv[1], sys.argv[2]
body = BeautifulSoup(open(src, encoding='utf8').read(), 'html.parser').body
kids = [k for k in body.children if getattr(k, 'name', None)]
URL = 'https://alphabette.fr/le-cycle-du-caillou-bleu/tome-4'

def inline(p):
    """Contenu en ligne d'un paragraphe : <em>/<strong> d'après les styles, sans lien Google."""
    r = []
    for sp in p.children:
        if isinstance(sp, NavigableString):
            r.append(html.escape(str(sp), quote=False)); continue
        if sp.name == 'a':
            t = sp.get_text()
            r.append(html.escape(t, quote=False)); continue
        if sp.name == 'br':
            r.append('<br>'); continue
        t = html.escape(sp.get_text(), quote=False)
        if not t: continue
        st = sp.get('style', '').replace(' ', '')
        it = 'font-style:italic' in st
        bo = re.search(r'font-weight:(700|bold)', st) is not None
        if it: t = f'<em>{t}</em>'
        if bo: t = f'<strong>{t}</strong>'
        r.append(t)
    s = ''.join(r)
    s = s.replace('</em><em>', '').replace('</strong><strong>', '')
    s = re.sub(r'\s+([,.])', r'\1', s) if re.search(r'</em>\s+[,.]', s) else s
    return s.strip()

def texte(k): return k.get_text().strip()

blocs = []   # liste de (type, contenu)
i = 0
# couverture : kids[2] auteur+image, h1, sous-titre, épigraphe, édition
h1 = next(k for k in kids if k.name == 'h1')
ih1 = kids.index(h1)
meta = {
    'titre': texte(h1),
    'sous_titre': texte(kids[ih1 + 1]),
    'epigraphe': texte(kids[ih1 + 2]),
    'edition': texte(kids[ih1 + 3]),
    'auteur': 'Valentin Richaud',
}
# début du récit : 1er <p> "Chapitre 1" suivi d'un h2, après les sommaires
debut = next(n for n, k in enumerate(kids) if k.name == 'p' and re.fullmatch(r'Chapitre 1', texte(k)) and kids[n + 1].name == 'h2')
out_html = []
sections = []
cur = None
def ouvrir(kind, titre, etiquette=''):
    global cur
    cur = {'kind': kind, 'titre': titre, 'etiquette': etiquette, 'items': []}
    sections.append(cur)

n = debut
pending_label = ''
while n < len(kids):
    k = kids[n]
    t = texte(k)
    if k.name == 'p' and re.fullmatch(r'(Annexe · )?Chapitre \d', t) and n + 1 < len(kids) and kids[n + 1].name in ('h2', 'h3'):
        pending_label = t
    elif k.name == 'p' and t in ('Annexe', 'Clôture', 'Postface') and kids[n + 1].name == 'h2':
        pending_label = t
    elif k.name in ('h2', 'h3'):
        kind = 'chapitre'
        if pending_label.startswith('Annexe ·'): kind = 'annexe-chapitre'
        elif t == 'Mot de l’auteur': kind = 'postface'
        elif t.startswith('Écrivez votre propre'): kind = 'atelier'
        elif t == 'La version condensée originale': kind = 'annexe'
        elif t == 'Quatrième de couverture': kind = 'cloture'
        ouvrir(kind, t, pending_label); pending_label = ''
    elif k.name == 'p':
        img = k.find('img')
        if img:
            pass  # QR : remplacé par une image PNG nette générée à part
        elif t == '' :
            pass
        elif re.fullmatch(r'(✦\s*\xa0?\s*)+✦?', t) or set(t) <= set('✦ \xa0'):
            cur['items'].append('<p class="sep" aria-hidden="true">✦ &nbsp; ✦ &nbsp; ✦</p>')
        elif t.startswith('Lien direct :'):
            cur['items'].append(f'<p class="lien-direct">Lien direct : <a href="{URL}">{URL}</a></p>')
        else:
            cur['items'].append('<p>' + inline(k) + '</p>')
    n += 1

for s in sections:
    pass
import json
def finir(h):
    return re.sub(r'\*([^*<>]+)\*', r'<em>\1</em>', h)
for s_ in sections: s_['items'] = [finir(x) for x in s_['items']]
meta['sections'] = [{'kind': s['kind'], 'titre': s['titre'], 'etiquette': s['etiquette'], 'html': '\n'.join(s['items'])} for s in sections]
json.dump(meta, open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(len(sections), 'sections')
for s in meta['sections']:
    print(s['kind'].ljust(16), s['etiquette'].ljust(22), s['titre'][:50].ljust(52), len(s['html']))
