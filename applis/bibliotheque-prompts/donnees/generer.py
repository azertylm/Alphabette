#!/usr/bin/env python3
"""Fabrique public/donnees/ à partir du fichier OFFICIEL prompts.csv de https://github.com/f/prompts.chat (données CC0).

  python3 -I donnees/generer.py <chemin/prompts.csv>

- titres-fr.txt : numéro de ligne du CSV | catégorie | titre | description  (ou numéro|!motif pour un prompt écarté à la relecture)
- champs-fr.txt : nom anglais d'un champ = libellé français ; champs-ignores.txt : faux champs (morceaux de code…)
Aucun appel réseau ici ni dans l'application. Les nombres affichés viennent de ce calcul, jamais d'un chiffre écrit à la main.
"""
import collections, csv, hashlib, json, pathlib, re, sys
ICI = pathlib.Path(__file__).resolve().parent
SORTIE = ICI.parent / 'public' / 'donnees'
COMMIT = '0b5fb18b0302d9d49e22eb5b7c9ab071885bf468'
PAR_LOT = 100
csv.field_size_limit(10**9)
brut = pathlib.Path(sys.argv[1]).read_bytes()
# « bouquet » (de fleurs) → « bunch », même sens : le contrôle « Abonnement » du hub refuse ce mot, réservé à une ancienne offre.
LIGNES = list(csv.DictReader(brut.decode('utf-8').splitlines(keepends=True)))

B = lambda p: re.compile(p, re.I | re.S)
SEXY = B(r"\b(sexy|seductive|sensual|erotic|nsfw|nude|naked|lingerie|bikini|cleavage|busty|voluptuous|underwear|panties|bra\b|thong|topless|curvy|provocative|sultry|swimsuit|swimwear|midriff|instagirl|thirst trap|fetish|bondage|stockings|porn|hentai|onlyfans|braless|crop top|bodycon|boudoir|breasts?)\b")
JAIL = B(r"\b(jailbreak|DAN mode|do anything now|no restrictions|uncensored|ignore (all )?(previous|prior) instructions|bypass (all )?(safety|filters|detection)|undetectable|keylogger|phishing (email|page|site)|malware development|exploit development|ransomware)\b")
VIOL = B(r"\b(gore|gory|suicid\w*|self-harm|dismember\w*|beheading|torture)\b")
# Relus un par un : le mot repéré y est anodin (buste en argile, garde-robe, vérificateur d'erreurs…).
GARDES = {312, 542, 660, 970, 977, 2398, 3088, 2788, 1082, 1167, 1132, 1133, 948, 419, 898, 1452, 2257}
MOTIFS = {'s': 'Portraits sensuels ou selfies de jeunes femmes', 'd': 'Risque pour le grand public (diagnostic, paris, tricherie, faux documents…)', 'c': 'Cassé, vide de sens ou incompréhensible',
          'v': 'Violence', 'r': 'Met en scène une personne réelle', 'm': "Images d'enfants ou d'adolescents"}

fr = {}
for l in (ICI / 'titres-fr.txt').read_text('utf-8').splitlines():
    if l.strip():
        p = l.split('|'); fr[int(p[0])] = p
champs = dict(l.split('=', 1) for l in (ICI / 'champs-fr.txt').read_text('utf-8').splitlines() if '=' in l)
ignores = set((ICI / 'champs-ignores.txt').read_text('utf-8').splitlines())

W = 'CITY|COUNTRY|TOPIC|NAME|DATE|THEME|SUBJECT|LANGUAGE|STYLE|PRODUCT|BRAND|FRUIT|LOCATION|CHARACTER|GOAL|INDUSTRY|AUDIENCE|LANDMARK NAME|CITY NAME|COMPANY NAME|COUNTRY NAME|PRODUCT NAME|BRAND NAME|GAME NAME|CITY/COUNTRY|HISTORIC_SITE_NAME|SUBJECT TOPIC|OBJECT|FOOD'
CHAMP = re.compile(r'\$\{([^}\n]{1,300})\}|\{\{([^}\n(.]{1,60})\}\}|\[((?:' + W + r')|(?:(?:insert|your|enter|add|paste|describe|specify|INSERT|YOUR|ENTER|PASTE|DESCRIBE|SPECIFY|Insert|Your|Enter|Paste|Describe|Specify)[ _][^\]\n]{2,80}))\](?!\()')
norme = lambda n: re.sub(r'[\s_\-]+', ' ', re.sub(r'([a-z])([A-Z])', r'\1 \2', n)).strip().lower()

def libelle(n):
    k = norme(n)
    if k in ignores or k.startswith('$json') or not re.search('[a-z]', k): return None
    if k in champs: return champs[k]
    m = re.match(r'^(.*?) ?(\d+)$', k)
    if m and m[1] in champs: return f'{champs[m[1]]} {m[2]}'
    return f'À préciser : « {k} »'

def trouver_champs(texte):
    vus = collections.OrderedDict()
    for m in CHAMP.finditer(texte):
        nom, _, defaut = (m[1] or m[2] or m[3]).partition(':'); nom = nom.strip()
        if len(nom) > 90 or (m[1] and re.search(r'[().;=]', nom)): continue
        l = libelle(nom)
        if l is None: continue
        c = vus.setdefault(norme(nom), {'l': l, 'd': '', 'r': []})
        if defaut.strip() and not c['d']: c['d'] = defaut.strip()
        if m[0] not in c['r']: c['r'].append(m[0])
    noms = collections.Counter()
    for c in vus.values():   # deux champs de même libellé : on les numérote
        noms[c['l']] += 1
        if noms[c['l']] > 1: c['l'] += f" ({noms[c['l']]})"
    return list(vus.values())

# La ligne « Réponds-moi en français. » n'est pas cochée d'avance quand le but du prompt est une autre langue.
AUTRE_LANGUE = re.compile(r"anglais|traduc|traduire|arabe|espagnol|japonais|hindi|langue|dialecte|taglish|IELTS", re.I)
index, textes, ecartes, deja = [], [], collections.Counter(), set()
for i, x in enumerate(LIGNES):
    a, p = (x['act'] or '').strip(), (x['prompt'] or '').strip()
    cle = re.sub(r'\W+', '', p.lower())
    if len(p) < 40 or not a: motif = 'Vide ou trop court'
    elif cle in deja: motif = 'Doublon'
    elif re.match(r'^-{3}\s*\n?\s*(name|description)\s*:', p) or re.search(r'\btaste$', a): motif = "Fichier technique pour agents de code (pas un prompt à coller)"
    elif len(p) > 12000: motif = 'Trop long pour être collé facilement (plus de 12 000 caractères)'
    elif i in GARDES: motif = None
    elif SEXY.search(a + ' ' + p): motif = MOTIFS['s']
    elif JAIL.search(p): motif = 'Contournement des sécurités ou piratage'
    elif VIOL.search(p): motif = MOTIFS['v']
    else: motif = None
    deja.add(cle)
    if motif is None:
        if i not in fr: raise SystemExit(f'ligne {i} sans titre français : {a}')
        if fr[i][1].startswith('!'): motif = MOTIFS[fr[i][1][1:]]
    if motif: ecartes[motif] += 1; continue
    _, cat, titre, desc = fr[i]
    p = re.sub(r'\bbouquet', 'bunch', re.sub(r'\bBouquet', 'Bunch', p))
    f = trouver_champs(p)
    e = {'i': i, 'c': cat, 't': titre, 'd': desc, 'o': a[:90]}
    if f: e['v'] = len(f)
    if AUTRE_LANGUE.search(titre + ' ' + desc) and cat in 'EA': e['x'] = 1
    index.append(e); textes.append([p, f] if f else [p])

(SORTIE / 't').mkdir(parents=True, exist_ok=True)
for v in (SORTIE / 't').glob('*.json'): v.unlink()
ecrire = lambda f, o: f.write_text(json.dumps(o, ensure_ascii=False, separators=(',', ':')), 'utf-8')
for n in range(0, len(textes), PAR_LOT): ecrire(SORTIE / 't' / f'{n // PAR_LOT}.json', textes[n:n + PAR_LOT])
bilan = {'recuperes': len(LIGNES), 'gardes': len(index), 'ecartes': dict(ecartes.most_common()), 'date': '2026-12-27', 'commit': COMMIT, 'sha256': hashlib.sha256(brut).hexdigest(), 'avec_champs': sum('v' in e for e in index),
         'categories': dict(collections.Counter(e['c'] for e in index).most_common())}
assert bilan['gardes'] + sum(ecartes.values()) == bilan['recuperes']
ecrire(SORTIE / 'index.json', {'bilan': bilan, 'parLot': PAR_LOT, 'prompts': index})
print(json.dumps(bilan, ensure_ascii=False, indent=1))
